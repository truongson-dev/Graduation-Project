<?php

namespace App\Jobs;

use App\Ai\Agents\PresentationEvaluator;
use App\Ai\Support\PreflightGuard;
use App\Data\Ai\PresentationFeedbackData;
use App\Models\PresentationSession;
use App\Notifications\StudentActivityNotification;
use App\Services\Ai\AiRequestContext;
use App\Services\Ai\AiUsageLogger;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Laravel\Ai\Exceptions\RateLimitedException;
use Laravel\Ai\Files\LocalAudio;
use RuntimeException;
use Throwable;

class EvaluatePresentationJob implements ShouldBeUnique, ShouldQueue
{
    use Queueable;

    /**
     * The number of times the job may be attempted.
     */
    public int $tries = 3;

    /**
     * The number of seconds after which the job's unique lock will be released.
     */
    public int $uniqueFor = 300;

    /**
     * The number of seconds to wait before retrying the job.
     *
     * @var list<int>|int
     */
    public array|int $backoff = [30, 60, 120];

    /**
     * The number of seconds the job can run before timing out.
     */
    public int $timeout = 200;

    /**
     * Create a new job instance.
     */
    public function __construct(
        public PresentationSession $session
    ) {
        $this->onQueue('presentations');
    }

    /**
     * Get the unique ID for the job so concurrent dispatches do not duplicate AI evaluation.
     */
    public function uniqueId(): string
    {
        return (string) $this->session->id;
    }

    /**
     * Execute the job.
     */
    public function handle(?AiRequestContext $requestContext = null, ?AiUsageLogger $usageLogger = null): void
    {
        $session = $this->session->fresh();

        if (! $session || $session->status === 'completed') {
            return;
        }

        $requestContext ??= app(AiRequestContext::class);
        $usageLogger ??= app(AiUsageLogger::class);

        $requestContext->start('presentation_evaluation', (int) $session->user_id);

        $session->update([
            'status' => 'processing',
            'started_processing_at' => now(),
            'error_message' => null,
        ]);

        $agent = new PresentationEvaluator(
            slideContent: (string) ($session->slide_content ?? ''),
            duration: $this->formatDuration((int) $session->duration_seconds),
            eyeContactPercent: (int) $session->eye_contact_percent,
            postureScore: (int) $session->posture_score,
            language: (string) ($session->language ?? 'vi'),
            transcript: $session->transcript,
            wordsPerMinute: $session->words_per_minute,
            fillersCount: $session->fillers_count,
        );

        $attachments = [];
        if ($session->audio_path && Storage::disk('local')->fileExists($session->audio_path)) {
            $fullAudioPath = Storage::disk('local')->path($session->audio_path);
            $rawMime = mime_content_type($fullAudioPath) ?: 'audio/webm';
            $cleanMime = strtok($rawMime, ';') ?: 'audio/webm';
            // Gemini requires audio/* for audio attachments; system mime_content_type can detect webm as video/webm
            if (str_starts_with($cleanMime, 'video/')) {
                $cleanMime = 'audio/'.substr($cleanMime, 6);
            } elseif (! str_starts_with($cleanMime, 'audio/')) {
                $cleanMime = 'audio/webm';
            }
            $attachments[] = new LocalAudio($fullAudioPath, $cleanMime);
        }

        $defaultProvider = (string) config('ai.default', 'gemini');
        $defaultModel = trim((string) config("ai.providers.{$defaultProvider}.models.text.default", ''));
        $usageContext = [
            'presentation_session_id' => (string) $session->id,
            'duration_seconds' => (int) ($session->duration_seconds ?? 0),
        ];
        if (is_string($session->audio_path) && $session->audio_path !== '') {
            $usageContext['audio_seconds'] = (float) ($session->duration_seconds ?? 0);
        }
        $startedAt = microtime(true);

        try {
            $prompt = $this->buildPrompt($agent);
            $response = $agent->prompt($prompt, attachments: $attachments);
            $structured = $response->structured;
            if ($structured === []) {
                throw new RuntimeException('AI returned an empty structured evaluation response.');
            }

            $feedback = PresentationFeedbackData::fromStructured($structured);

            $usageLogger->record(
                component: 'presentation_evaluator',
                provider: $response->meta->provider ?? $defaultProvider,
                model: $response->meta->model ?? ($defaultModel !== '' ? $defaultModel : null),
                usage: $response->usage,
                userId: (int) $session->user_id,
                context: $usageContext,
                feature: 'presentation_evaluation',
                latencyMs: (int) round((microtime(true) - $startedAt) * 1000),
            );

            DB::transaction(function () use ($session, $feedback): void {
                $session->update([
                    'status' => 'completed',
                    'overall_score' => $feedback->overall_score,
                    'words_per_minute' => $feedback->words_per_minute,
                    'fillers_count' => $feedback->fillers_count,
                    'slide_coverage_score' => $feedback->slide_coverage_score,
                    'is_reading_slides' => $feedback->is_reading_slides,
                    'elaboration_quality' => $feedback->elaboration_quality,
                    'voice_feedback' => $feedback->voice_feedback,
                    'body_language_feedback' => $feedback->body_language_feedback,
                    'transcript' => $feedback->transcript ?: $session->transcript,
                    'strengths' => $feedback->strengths,
                    'improvements' => $feedback->improvements,
                    'actionable_tips' => $feedback->actionable_tips,
                    'error_message' => null,
                ]);

                $session->user?->notify(new StudentActivityNotification(
                    'presentation',
                    'Đã có kết quả thuyết trình',
                    'AI đã hoàn thành đánh giá phiên luyện tập của bạn.',
                    "/practice/review/{$session->id}",
                ));
            });
        } catch (Throwable $e) {
            $usageLogger->record(
                component: 'presentation_evaluator',
                provider: $defaultProvider,
                model: $defaultModel !== '' ? $defaultModel : null,
                usage: null,
                userId: (int) $session->user_id,
                context: $usageContext,
                feature: 'presentation_evaluation',
                status: 'error',
                latencyMs: (int) round((microtime(true) - $startedAt) * 1000),
            );

            report($e);
            Log::error("EvaluatePresentationJob failed for session {$session->id}: {$e->getMessage()}");

            if ($e instanceof RateLimitedException) {
                // Release back to queue after 60 seconds
                $this->release(60);

                return;
            }

            throw $e;
        }
    }

    /**
     * Handle a job failure.
     */
    public function failed(?Throwable $exception): void
    {
        $this->session->fresh()?->update([
            'status' => 'failed',
            'error_message' => 'Đánh giá thuyết trình thất bại sau nhiều lần thử. Vui lòng thử lại sau.',
        ]);
    }

    /**
     * Format duration seconds to MM:SS label.
     */
    private function formatDuration(int $totalSeconds): string
    {
        $minutes = str_pad((string) floor($totalSeconds / 60), 2, '0', STR_PAD_LEFT);
        $seconds = str_pad((string) ($totalSeconds % 60), 2, '0', STR_PAD_LEFT);

        return "{$minutes}:{$seconds}";
    }

    /**
     * Build the prompt for the presentation evaluator agent.
     */
    private function buildPrompt(PresentationEvaluator $agent): string
    {
        $langLabel = $agent->language === 'en' ? 'Tiếng Anh (English)' : 'Tiếng Việt';
        $safeSlideContent = PreflightGuard::sanitizeDelimiters($agent->slideContent);
        $promptParts = [
            "THÔNG SỐ PHIÊN THUYẾT TRÌNH:\n- Ngôn ngữ trình bày: {$langLabel}\n- Thời lượng: {$agent->duration}\n- Tỉ lệ giao tiếp mắt: {$agent->eyeContactPercent}%\n- Điểm tư thế: {$agent->postureScore}/100",
            "NỘI DUNG TRÊN CÁC TRANG SLIDE:\n<<<\n{$safeSlideContent}\n>>>",
            "LƯU Ý QUAN TRỌNG VỀ ÂM THANH:\nHãy lắng nghe tệp âm thanh đính kèm để trích xuất lời nói thực tế của sinh viên. Nếu tệp âm thanh hoàn toàn im lặng, chỉ có tiếng sôi rè/tạp âm nền hoặc không có tiếng người nói, TUYỆT ĐỐI KHÔNG ĐƯỢC tự bịa đặt lời nói dựa trên slide. Hãy tuân thủ nghiêm ngặt quy tắc zero-speech: trả về transcript rỗng, words_per_minute = 0, slide_coverage_score = 0, và thông báo không phát hiện giọng nói trong voice_feedback.",
        ];

        if ($agent->wordsPerMinute !== null && $agent->wordsPerMinute > 0) {
            $promptParts[0] .= "\n- Tốc độ nói ước tính (client): {$agent->wordsPerMinute} từ/phút";
        }

        if ($agent->fillersCount !== null && $agent->fillersCount > 0) {
            $promptParts[0] .= "\n- Số từ đệm ước tính (client): {$agent->fillersCount}";
        }

        if (! empty($agent->transcript)) {
            $safeTranscript = PreflightGuard::sanitizeDelimiters($agent->transcript);
            $promptParts[] = "TRANSCRIPT THAM KHẢO TỪ CLIENT:\n<<<\n{$safeTranscript}\n>>>";
        }

        return implode("\n\n", $promptParts);
    }
}
