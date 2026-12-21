<?php

namespace App\Http\Controllers\Api\V1\Ai;

use App\Ai\Support\PreflightGuard;
use App\Http\Controllers\Controller;
use App\Http\Requests\Ai\EvaluatePresentationRequest;
use App\Jobs\EvaluatePresentationJob;
use App\Models\PresentationSession;
use App\Models\User;
use App\Services\Ai\AiRequestContext;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Throwable;

class PresentationEvaluationController extends Controller
{
    /**
     * Allowed audio extensions resolved from validated MIME types.
     *
     * @var list<string>
     */
    private const array ALLOWED_AUDIO_EXTENSIONS = ['webm', 'wav', 'mp3', 'ogg', 'm4a', 'weba', 'mp4'];

    private const int MAX_DURATION_SECONDS = 10800;

    /**
     * Accept a presentation submission, store private audio, create session, and dispatch background job.
     */
    public function __invoke(
        EvaluatePresentationRequest $request,
        PreflightGuard $preflight,
        AiRequestContext $requestContext,
    ): JsonResponse {
        $validated = $request->validated();
        $user = $request->user();

        $requestContext->start('presentation_evaluation', $user instanceof User ? (int) $user->getKey() : null);

        $slideContent = is_string($validated['slide_content'] ?? null) ? $validated['slide_content'] : null;
        $transcript = is_string($validated['transcript'] ?? null) ? $validated['transcript'] : null;

        if ($rejection = $preflight->checkPresentationText($slideContent, $transcript)) {
            return response()->json([
                'message' => $rejection,
            ], 422);
        }

        // Calculate duration in seconds from duration string (e.g. "05:30" -> 330), clamped to 3 hours.
        $durationSeconds = min(
            self::MAX_DURATION_SECONDS,
            max(0, $this->parseDurationToSeconds((string) $validated['duration']))
        );

        $audioPath = null;
        if ($request->hasFile('audio') && $request->file('audio')->isValid()) {
            $audioFile = $request->file('audio');
            $extension = $audioFile->extension() ?: '';
            if (! in_array($extension, self::ALLOWED_AUDIO_EXTENSIONS, true)) {
                throw ValidationException::withMessages([
                    'audio' => ['Định dạng tệp âm thanh không hợp lệ.'],
                ]);
            }

            $fileName = Str::uuid().'.'.$extension;
            $storedPath = $audioFile->storeAs('presentations/audio', $fileName, 'local');
            if ($storedPath === false) {
                throw new HttpException(500, 'Không thể lưu tệp âm thanh.');
            }

            $audioPath = $storedPath;
        }

        try {
            $session = PresentationSession::create([
                'id' => (string) Str::uuid(),
                'user_id' => $user->id,
                'status' => 'processing',
                'title' => $validated['title'] ?? 'Bài thuyết trình không tiêu đề',
                'slide_content' => $validated['slide_content'] ?? '',
                'duration_seconds' => $durationSeconds,
                'audio_path' => $audioPath,
                'eye_contact_percent' => (int) $validated['eye_contact_percent'],
                'posture_score' => (int) $validated['posture_score'],
                'language' => (string) ($validated['language'] ?? 'vi'),
                'transcript' => $validated['transcript'] ?? null,
                'words_per_minute' => isset($validated['words_per_minute']) ? (int) $validated['words_per_minute'] : null,
                'fillers_count' => isset($validated['fillers_count']) ? (int) $validated['fillers_count'] : null,
                'started_processing_at' => now(),
            ]);

            EvaluatePresentationJob::dispatch($session);
        } catch (Throwable $e) {
            if ($audioPath !== null) {
                Storage::disk('local')->delete($audioPath);
            }

            throw $e;
        }

        return response()->json([
            'message' => 'Bài thuyết trình đã được tiếp nhận và đang được AI phân tích ngầm.',
            'data' => [
                'id' => $session->id,
                'status' => $session->status,
                'created_at' => $session->created_at?->toIso8601String(),
            ],
        ], 202);
    }

    /**
     * Parse duration label (MM:SS or HH:MM:SS) to total seconds.
     */
    private function parseDurationToSeconds(string $duration): int
    {
        $parts = array_map('intval', explode(':', trim($duration)));

        if (count($parts) === 3) {
            return ($parts[0] * 3600) + ($parts[1] * 60) + $parts[2];
        }

        if (count($parts) === 2) {
            return ($parts[0] * 60) + $parts[1];
        }

        return max(0, intval($duration));
    }
}
