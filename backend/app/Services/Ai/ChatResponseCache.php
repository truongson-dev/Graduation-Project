<?php

namespace App\Services\Ai;

use Illuminate\Contracts\Cache\Repository;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Throwable;

class ChatResponseCache
{
    /**
     * Questions that depend on the learner's private data must never use the shared cache.
     */
    private const string PERSONAL_QUERY_PATTERN = '/(của tôi|của mình|cá nhân|tiến độ|tien do|\bxp\b|cấp độ|chuỗi ngày|chuoi ngay|streak|năng lượng|nang luong|tim còn lại|trái tim|\blives\b|bài học gần nhất|bai hoc gan nhat|bài đã học|bai da hoc|đã học|da hoc|kết quả học|ket qua hoc|kết quả của|điểm của|diem cua|lịch sử|lich su|phiên thuyết trình|phien thuyet trinh|thống kê|thong ke|báo cáo|bao cao|tôi đang học|toi dang hoc|mình đang học|minh dang hoc|tài khoản của|tai khoan cua|\b(my|progress|score|scores|history|stats|statistics)\b)/iu';

    /**
     * Determine whether a chat turn is eligible for shared response caching.
     */
    public function isCacheable(string $message, ?string $conversationId, bool $statsRequest = false): bool
    {
        if (! (bool) config('ai.chat.response_cache.enabled', true)) {
            return false;
        }

        if ($conversationId !== null || $statsRequest) {
            return false;
        }

        $normalized = $this->normalize($message);

        if (mb_strlen($normalized) < 2) {
            return false;
        }

        return preg_match(self::PERSONAL_QUERY_PATTERN, $normalized) !== 1;
    }

    /**
     * Normalize a learner question for exact-match cache lookups.
     */
    public function normalize(string $message): string
    {
        $normalized = trim(mb_strtolower($message));
        $normalized = preg_replace('/\s+/u', ' ', $normalized) ?? $normalized;
        $normalized = preg_replace('/[\p{P}\p{S}]+$/u', '', $normalized) ?? $normalized;

        return trim($normalized);
    }

    /**
     * Build a cache key scoped to the question, page context, provider and model.
     */
    public function key(string $message, string $pageContext): string
    {
        $provider = (string) (config('ai.chat.provider') ?: config('ai.default', 'gemini'));
        $model = trim((string) config("ai.providers.{$provider}.models.text.default", ''));
        $version = max(1, (int) config('ai.chat.response_cache.version', 1));

        $payload = json_encode([
            'message' => $this->normalize($message),
            'page_context' => trim($pageContext),
            'provider' => $provider,
            'model' => $model,
        ], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);

        return 'ai_chat_answer:v'.$version.':'.hash('sha256', $payload);
    }

    /**
     * Retrieve a cached assistant answer, or null when unavailable.
     *
     * @return array{answer: string, public_sources: list<array<string, mixed>>, persisted_sources: list<array<string, mixed>>}|null
     */
    public function get(string $message, string $pageContext): ?array
    {
        if (! (bool) config('ai.chat.response_cache.enabled', true)) {
            return null;
        }

        try {
            $cached = $this->store()->get($this->key($message, $pageContext));
        } catch (Throwable $exception) {
            Log::warning('Chat response cache read failed.', ['message' => $exception->getMessage()]);

            return null;
        }

        if (! is_array($cached) || ! is_string($cached['answer'] ?? null) || $cached['answer'] === '') {
            return null;
        }

        return [
            'answer' => $cached['answer'],
            'public_sources' => $this->normalizeSources($cached['public_sources'] ?? []),
            'persisted_sources' => $this->normalizeSources($cached['persisted_sources'] ?? []),
        ];
    }

    /**
     * Store a completed assistant answer for repeated questions.
     *
     * @param  array{answer: string, public_sources?: list<array<string, mixed>>, persisted_sources?: list<array<string, mixed>>}  $payload
     */
    public function put(string $message, string $pageContext, array $payload): void
    {
        if (! (bool) config('ai.chat.response_cache.enabled', true)) {
            return;
        }

        $answer = $payload['answer'] ?? null;

        if (! is_string($answer) || trim($answer) === '') {
            return;
        }

        $ttl = max(1, (int) config('ai.chat.response_cache.ttl', 60 * 60 * 24 * 7));

        try {
            $this->store()->put($this->key($message, $pageContext), [
                'answer' => $answer,
                'public_sources' => $this->normalizeSources($payload['public_sources'] ?? []),
                'persisted_sources' => $this->normalizeSources($payload['persisted_sources'] ?? []),
            ], $ttl);
        } catch (Throwable $exception) {
            Log::warning('Chat response cache write failed.', ['message' => $exception->getMessage()]);
        }
    }

    private function store(): Repository
    {
        return Cache::store(config('ai.chat.response_cache.store'));
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function normalizeSources(mixed $sources): array
    {
        if (! is_array($sources)) {
            return [];
        }

        return array_values(array_filter($sources, static fn (mixed $source): bool => is_array($source)));
    }
}
