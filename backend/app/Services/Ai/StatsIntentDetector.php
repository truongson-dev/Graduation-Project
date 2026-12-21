<?php

namespace App\Services\Ai;

use App\Models\User;
use Illuminate\Support\Facades\Log;
use Laravel\Ai\Classification;
use Laravel\Ai\Classification\Boolean;
use Laravel\Ai\Classification\Choice;
use Laravel\Ai\Responses\Data\BooleanAnswer;
use Laravel\Ai\Responses\Data\ChoiceAnswer;
use Throwable;

class StatsIntentDetector
{
    public function __construct(
        protected AiUsageLogger $usageLogger,
    ) {}

    /**
     * Quickly detect whether a message may be asking for personal presentation statistics.
     */
    public function looksLikeStatsRequest(string $message): bool
    {
        return preg_match(
            '/(thống kê|thong ke|biểu đồ|bieu do|số liệu|so lieu|báo cáo|bao cao|chart|graph|radar|kết quả thuyết trình|ket qua thuyet trinh|lịch sử thuyết trình|lich su thuyet trinh|(các|những)?\s*phiên thuyết trình.{0,30}(gần nhất|điểm))/iu',
            $message,
        ) === 1;
    }

    /**
     * Determine whether a statistics request also asks for deeper analysis or advice.
     */
    public function wantsAnalysis(string $message): bool
    {
        return preg_match(
            '/(phân tích|phan tich|nhận xét|nhan xet|đánh giá|danh gia|vì sao|vi sao|tại sao|tai sao|gợi ý|goi y|cải thiện|cai thien|khắc phục|khac phuc|xu hướng|xu huong)/iu',
            $message,
        ) === 1;
    }

    /**
     * Resolve the requested statistics intent, falling back to deterministic heuristics.
     *
     * @return array{metric: string, chart_type: string, limit: int}|null
     */
    public function detect(string $message): ?array
    {
        if (! $this->looksLikeStatsRequest($message)) {
            return null;
        }

        $heuristic = $this->heuristic($message);
        $provider = (string) config('ai.preflight.provider', 'gemini-decisions');
        $apiKey = config("ai.providers.{$provider}.key") ?: config('ai.providers.gemini.key');

        if (! Classification::isFaked() && blank($apiKey)) {
            return $heuristic;
        }

        $startedAt = microtime(true);

        try {
            $response = Classification::of($message)
                ->questions([
                    'wants_presentation_stats' => new Boolean(
                        'Does the user ask for statistics, numbers, a chart, graph, radar, or report about their own presentation practice sessions or scores?'
                    ),
                    'chart_type' => new Choice('Which chart type best fits the request?', [
                        'line' => 'Trend over recent sessions',
                        'bar' => 'Compare sessions or criteria as bars',
                        'radar' => 'Radar chart of competency criteria',
                        'table' => 'Table of session numbers',
                    ]),
                    'metric' => new Choice('Which metric does the user want?', [
                        'overall_score' => 'Overall presentation score',
                        'wpm' => 'Speaking pace (words per minute)',
                        'fillers' => 'Filler words count',
                        'eye_contact' => 'Eye contact percentage',
                        'posture' => 'Posture score',
                        'slide_coverage' => 'Slide coverage score',
                        'radar' => 'All competency criteria radar',
                    ]),
                    'limit' => new Choice('How many recent sessions should be included?', [
                        'last_5' => 'Last 5 sessions',
                        'last_10' => 'Last 10 sessions',
                        'last_20' => 'Last 20 sessions',
                        'all' => 'All available recent sessions',
                    ]),
                ])
                ->timeout((int) config('ai.preflight.timeout', 3))
                ->classify($provider);
        } catch (Throwable $exception) {
            $user = auth()->user();

            $this->usageLogger->record(
                component: 'stats_intent',
                provider: $provider,
                model: config("ai.providers.{$provider}.models.classification.default"),
                usage: null,
                userId: $user instanceof User ? (int) $user->getKey() : null,
                feature: 'chat',
                status: 'error',
                latencyMs: (int) round((microtime(true) - $startedAt) * 1000),
            );

            Log::warning('Stats intent classification skipped: '.$exception->getMessage());

            return $heuristic;
        }

        $user = auth()->user();

        $this->usageLogger->record(
            component: 'stats_intent',
            provider: $response->meta->provider ?? $provider,
            model: $response->meta->model ?? config("ai.providers.{$provider}.models.classification.default"),
            usage: $response->usage,
            userId: $user instanceof User ? (int) $user->getKey() : null,
            feature: 'chat',
            latencyMs: (int) round((microtime(true) - $startedAt) * 1000),
        );

        $wants = $response->answers['wants_presentation_stats'] ?? null;

        if ($wants instanceof BooleanAnswer) {
            if (! $wants->isTrue(0.5)) {
                return null;
            }
        } elseif (! $response->answers) {
            return $heuristic;
        } elseif (! array_key_exists('wants_presentation_stats', $response->answers)) {
            // Classification fakes in existing tests answer only preflight questions.
            $wants = null;
        }

        $chartType = $this->choice($response->answers['chart_type'] ?? null, ['line', 'bar', 'radar', 'table']);
        $metric = $this->choice($response->answers['metric'] ?? null, [
            'overall_score', 'wpm', 'fillers', 'eye_contact', 'posture', 'slide_coverage', 'radar',
        ]);
        $limitChoice = $this->choice($response->answers['limit'] ?? null, ['last_5', 'last_10', 'last_20', 'all']);

        $maxSessions = max(1, (int) config('ai.rag.stats_max_sessions', 30));
        $limit = match ($limitChoice) {
            'last_5' => 5,
            'last_10' => 10,
            'last_20' => 20,
            'all' => $maxSessions,
            default => min($heuristic['limit'], $maxSessions),
        };

        $resolvedMetric = $metric ?? $heuristic['metric'];
        $resolvedChart = $chartType ?? $heuristic['chart_type'];

        if ($resolvedMetric === 'radar' || $resolvedChart === 'radar') {
            $resolvedMetric = 'radar';
            $resolvedChart = 'radar';
        }

        return [
            'metric' => $resolvedMetric,
            'chart_type' => $resolvedChart,
            'limit' => max(1, min($limit, $maxSessions)),
        ];
    }

    /**
     * @return array{metric: string, chart_type: string, limit: int}
     */
    private function heuristic(string $message): array
    {
        $normalized = mb_strtolower($message);
        $maxSessions = max(1, (int) config('ai.rag.stats_max_sessions', 30));

        $metric = 'overall_score';
        if (str_contains($normalized, 'radar') || str_contains($normalized, 'năng lực') || str_contains($normalized, 'tiêu chí')) {
            $metric = 'radar';
        } elseif (str_contains($normalized, 'tốc độ') || str_contains($normalized, 'wpm') || str_contains($normalized, 'từ/phút')) {
            $metric = 'wpm';
        } elseif (str_contains($normalized, 'từ đệm') || str_contains($normalized, 'filler')) {
            $metric = 'fillers';
        } elseif (str_contains($normalized, 'giao tiếp mắt') || str_contains($normalized, 'ánh mắt') || str_contains($normalized, 'eye')) {
            $metric = 'eye_contact';
        } elseif (str_contains($normalized, 'tư thế') || str_contains($normalized, 'posture')) {
            $metric = 'posture';
        } elseif (str_contains($normalized, 'slide') || str_contains($normalized, 'độ phủ')) {
            $metric = 'slide_coverage';
        }

        $chartType = match (true) {
            $metric === 'radar' => 'radar',
            str_contains($normalized, 'bảng') || str_contains($normalized, 'table') => 'table',
            str_contains($normalized, 'cột') || str_contains($normalized, 'bar') => 'bar',
            default => 'line',
        };

        $limit = 10;
        if (preg_match('/(\d+)\s*(phiên|lần|bài)/iu', $normalized, $matches) === 1) {
            $limit = max(1, min((int) $matches[1], $maxSessions));
        } elseif (str_contains($normalized, 'tất cả') || str_contains($normalized, 'all')) {
            $limit = $maxSessions;
        }

        return ['metric' => $metric, 'chart_type' => $chartType, 'limit' => $limit];
    }

    /**
     * @param  list<string>  $allowed
     */
    private function choice(mixed $answer, array $allowed): ?string
    {
        if (! $answer instanceof ChoiceAnswer) {
            return null;
        }

        return in_array($answer->choice, $allowed, true) ? $answer->choice : null;
    }
}
