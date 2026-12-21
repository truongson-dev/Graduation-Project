<?php

namespace App\Services\Ai\Rag;

use App\Ai\Support\PromptGuard;
use App\Ai\Support\SecurityLogger;
use App\Models\KnowledgeChunk;
use App\Models\Lesson;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Throwable;

class KnowledgeRetriever
{
    /**
     * Common Vietnamese and English stop words ignored during keyword scoring.
     *
     * @var list<string>
     */
    private const array STOP_WORDS = [
        'la', 'va', 'cua', 'co', 'cho', 'cac', 'nhung', 'mot', 'nhung', 'the', 'nao', 'gi', 'thi', 'toi', 'ban',
        'minh', 'duoc', 'khong', 'hay', 'voi', 'trong', 'khi', 'de', 'den', 'tu', 'tai', 'sao', 'nhu', 'the',
        'a', 'an', 'and', 'or', 'of', 'to', 'in', 'is', 'for', 'on', 'with', 'how', 'what', 'why', 'do', 'i',
    ];

    public function __construct(
        protected KnowledgeEmbedder $embedder,
    ) {}

    /**
     * Retrieve relevant, authorised knowledge chunks for a learner query.
     *
     * @return array{chunks: list<array<string, mixed>>, mode: string, delimiter: string, context: string}
     */
    public function retrieve(string $query, User $user): array
    {
        $delimiter = 'RAG_CTX_'.bin2hex(random_bytes(4));
        $query = PromptGuard::normalize($query);

        if ($query === '' || ! config('ai.rag.enabled', true)) {
            return ['chunks' => [], 'mode' => 'empty', 'delimiter' => $delimiter, 'context' => ''];
        }

        $publishedLessonIds = Lesson::query()
            ->whereHas('section.course', function ($builder): void {
                $builder->published();
            })
            ->pluck('id')
            ->map(static fn (mixed $id): int => (int) $id)
            ->all();

        /** @var Collection<int, KnowledgeChunk> $candidates */
        $candidates = KnowledgeChunk::query()
            ->where('is_active', true)
            ->where(function ($builder) use ($publishedLessonIds): void {
                $builder->where('source_type', 'faq');

                if ($publishedLessonIds !== []) {
                    $builder->orWhere(function ($lessonQuery) use ($publishedLessonIds): void {
                        $lessonQuery->where('source_type', 'lesson')
                            ->whereIn('lesson_id', $publishedLessonIds);
                    });
                }
            })
            ->get();

        if ($candidates->isEmpty()) {
            return ['chunks' => [], 'mode' => 'keyword', 'delimiter' => $delimiter, 'context' => ''];
        }

        $queryTokens = $this->tokenize($query);
        $queryVector = null;
        $mode = 'keyword';

        if ($this->embedder->isConfigured()) {
            try {
                $queryVector = $this->embedder->embedOne($query, 'chat', (int) $user->getKey());
                $mode = 'hybrid';
            } catch (Throwable $exception) {
                Log::warning('RAG query embedding failed; falling back to keyword retrieval.', [
                    'message' => $exception->getMessage(),
                ]);
            }
        }

        $minSimilarity = (float) config('ai.rag.min_similarity', 0.35);
        $keywordThreshold = (float) config('ai.rag.keyword_threshold', 0.3);
        $maxPerSource = max(1, (int) config('ai.rag.max_per_source', 2));

        $scored = [];
        foreach ($candidates as $chunk) {
            if (PromptGuard::containsInjection($chunk->content)) {
                SecurityLogger::warning('retrieved_content_flagged', $user, [
                    'chunk_id' => $chunk->id,
                    'source_type' => $chunk->source_type,
                ]);

                continue;
            }

            $keywordScore = $this->keywordScore($queryTokens, $chunk);
            $similarity = null;

            if (is_array($queryVector) && is_array($chunk->embedding) && $chunk->embedding !== []) {
                $similarity = $this->cosineSimilarity($queryVector, $chunk->embedding);
            }

            if ($similarity !== null) {
                if ($similarity < $minSimilarity && $keywordScore < $keywordThreshold) {
                    continue;
                }
                $score = 0.75 * max(0.0, $similarity) + 0.25 * $keywordScore;
            } else {
                if ($keywordScore < $keywordThreshold) {
                    continue;
                }
                $score = $keywordScore;
            }

            $scored[] = [
                'chunk' => $chunk,
                'score' => $score,
                'keyword_score' => $keywordScore,
                'similarity' => $similarity,
            ];
        }

        usort($scored, static fn (array $a, array $b): int => $b['score'] <=> $a['score']);

        $topK = max(1, (int) config('ai.rag.top_k', 3));
        $maxChars = max(500, (int) config('ai.rag.max_context_chars', 3500));
        $relativeThreshold = max(0.0, min(1.0, (float) config('ai.rag.relative_score_threshold', 0.6)));
        $topScore = (float) ($scored[0]['score'] ?? 0.0);
        $perSource = [];
        $selected = [];
        $totalChars = 0;

        foreach ($scored as $item) {
            if (count($selected) >= $topK) {
                break;
            }

            if ($selected !== [] && $relativeThreshold > 0.0 && (float) $item['score'] < $topScore * $relativeThreshold) {
                break;
            }

            /** @var KnowledgeChunk $chunk */
            $chunk = $item['chunk'];
            $sourceKey = $chunk->source_type.'|'.$chunk->source_id;
            $perSource[$sourceKey] = ($perSource[$sourceKey] ?? 0) + 1;

            if ($perSource[$sourceKey] > $maxPerSource) {
                continue;
            }

            $chunkLength = mb_strlen($chunk->content);
            if ($selected !== [] && $totalChars + $chunkLength > $maxChars) {
                continue;
            }

            $selected[] = $chunk;
            $totalChars += $chunkLength;
        }

        $chunks = [];
        $contextParts = [];

        foreach ($selected as $index => $chunk) {
            $metadata = is_array($chunk->metadata) ? $chunk->metadata : [];
            $url = is_string($metadata['url'] ?? null) ? $metadata['url'] : null;
            $snippet = Str::limit(preg_replace('/\s+/u', ' ', $chunk->content) ?? $chunk->content, 160);

            $chunks[] = [
                'id' => $chunk->id,
                'type' => $chunk->source_type,
                'source_id' => $chunk->source_id,
                'title' => $chunk->title,
                'url' => $url,
                'snippet' => $snippet,
                'metadata' => $metadata,
            ];

            $number = $index + 1;
            $contextParts[] = "[{$number}] Nguồn: {$chunk->title}\n{$chunk->content}";
        }

        $context = '';
        if ($contextParts !== []) {
            $context = "<<<{$delimiter}>>>\n".implode("\n\n---\n\n", $contextParts)."\n<<<END_{$delimiter}>>>";
        }

        return [
            'chunks' => $chunks,
            'mode' => $mode,
            'delimiter' => $delimiter,
            'context' => $context,
        ];
    }

    /**
     * Public source payload sent to the browser (never includes scores or embeddings).
     *
     * @param  list<array<string, mixed>>  $chunks
     * @return list<array{id: int, type: string, title: string, url: string|null, snippet: string|null}>
     */
    public function toPublicSources(array $chunks): array
    {
        return array_map(static fn (array $chunk): array => [
            'id' => (int) $chunk['id'],
            'type' => (string) $chunk['type'],
            'title' => (string) $chunk['title'],
            'url' => is_string($chunk['url'] ?? null) ? $chunk['url'] : null,
            'snippet' => is_string($chunk['snippet'] ?? null) ? $chunk['snippet'] : null,
        ], $chunks);
    }

    /**
     * @return list<string>
     */
    private function tokenize(string $text): array
    {
        $normalized = mb_strtolower(Str::ascii($text));
        $tokens = preg_split('/[^a-z0-9]+/u', $normalized) ?: [];

        $filtered = array_values(array_filter(
            $tokens,
            static fn (string $token): bool => mb_strlen($token) >= 2 && ! in_array($token, self::STOP_WORDS, true),
        ));

        return array_values(array_unique($filtered));
    }

    /**
     * @param  list<string>  $queryTokens
     */
    private function keywordScore(array $queryTokens, KnowledgeChunk $chunk): float
    {
        if ($queryTokens === []) {
            return 0.0;
        }

        $haystack = mb_strtolower(Str::ascii($chunk->title."\n".$chunk->content));
        $matched = 0;

        foreach ($queryTokens as $token) {
            if (str_contains($haystack, $token)) {
                $matched++;
            }
        }

        return $matched / count($queryTokens);
    }

    /**
     * @param  array<int, float>  $a
     * @param  array<int, float>  $b
     */
    private function cosineSimilarity(array $a, array $b): float
    {
        $length = min(count($a), count($b));
        if ($length === 0) {
            return 0.0;
        }

        $dot = 0.0;
        $normA = 0.0;
        $normB = 0.0;

        for ($i = 0; $i < $length; $i++) {
            $valueA = (float) $a[$i];
            $valueB = (float) $b[$i];
            $dot += $valueA * $valueB;
            $normA += $valueA * $valueA;
            $normB += $valueB * $valueB;
        }

        if ($normA <= 0.0 || $normB <= 0.0) {
            return 0.0;
        }

        return $dot / (sqrt($normA) * sqrt($normB));
    }
}
