<?php

namespace App\Services\Ai\Rag;

use App\Http\Middleware\EnsureAiConfigured;
use App\Services\Ai\AiUsageLogger;
use Laravel\Ai\Embeddings;
use RuntimeException;
use Throwable;

class KnowledgeEmbedder
{
    public function __construct(
        protected AiUsageLogger $usageLogger,
    ) {}

    /**
     * Resolve the configured embedding provider.
     */
    public function provider(): string
    {
        $provider = config('ai.rag.embedding.provider');

        if (is_string($provider) && trim($provider) !== '') {
            return trim($provider);
        }

        return (string) config('ai.default_for_embeddings', 'openai');
    }

    /**
     * Resolve the configured embedding model.
     */
    public function model(): ?string
    {
        $model = config('ai.rag.embedding.model');

        return is_string($model) && trim($model) !== '' ? trim($model) : null;
    }

    /**
     * Resolve the embedding vector dimensions.
     */
    public function dimensions(): int
    {
        return max(1, (int) config('ai.rag.embedding.dimensions', 1536));
    }

    /**
     * Determine whether embeddings can be generated with the current configuration.
     */
    public function isConfigured(): bool
    {
        if (Embeddings::isFaked()) {
            return true;
        }

        return EnsureAiConfigured::isProviderConfigured($this->provider());
    }

    /**
     * Identifier stored alongside each chunk so a model change can trigger re-indexing.
     */
    public function signature(): string
    {
        return $this->provider().':'.($this->model() ?? 'default');
    }

    /**
     * Embed a batch of texts using the Laravel AI SDK.
     *
     * @param  list<string>  $inputs
     * @param  array<string, mixed>  $context
     * @return list<array<int, float>>
     */
    public function embed(
        array $inputs,
        string $feature = 'knowledge_indexing',
        ?int $userId = null,
        array $context = [],
    ): array {
        if ($inputs === []) {
            return [];
        }

        if (! $this->isConfigured()) {
            throw new RagUnavailableException('Embedding provider is not configured.');
        }

        $batchSize = max(1, (int) config('ai.rag.embedding.batch_size', 20));
        $timeout = max(1, (int) config('ai.rag.embedding.timeout', 15));
        $component = $feature === 'chat' ? 'rag_query_embedding' : 'knowledge_embedding';
        $vectors = [];

        foreach (array_chunk($inputs, $batchSize) as $batch) {
            $startedAt = microtime(true);

            try {
                $response = Embeddings::for(array_values($batch))
                    ->dimensions($this->dimensions())
                    ->timeout($timeout)
                    ->generate($this->provider(), $this->model());
            } catch (Throwable $exception) {
                $this->usageLogger->record(
                    component: $component,
                    provider: $this->provider(),
                    model: $this->model(),
                    usage: null,
                    userId: $userId,
                    context: [...$context, 'batch_size' => count($batch)],
                    feature: $feature,
                    status: 'error',
                    latencyMs: (int) round((microtime(true) - $startedAt) * 1000),
                );

                throw $exception;
            }

            $this->usageLogger->record(
                component: $component,
                provider: $response->meta->provider ?? $this->provider(),
                model: $response->meta->model ?? $this->model(),
                usage: $response->usage,
                userId: $userId,
                context: [...$context, 'batch_size' => count($batch)],
                feature: $feature,
                latencyMs: (int) round((microtime(true) - $startedAt) * 1000),
            );

            foreach ($response->embeddings as $embedding) {
                $vectors[] = array_map(static fn (mixed $value): float => (float) $value, $embedding);
            }
        }

        if (count($vectors) !== count($inputs)) {
            throw new RuntimeException('Embedding provider returned an unexpected number of vectors.');
        }

        return $vectors;
    }

    /**
     * @param  array<string, mixed>  $context
     * @return array<int, float>
     */
    public function embedOne(
        string $text,
        string $feature = 'chat',
        ?int $userId = null,
        array $context = [],
    ): array {
        $vectors = $this->embed([$text], $feature, $userId, $context);

        return $vectors[0];
    }
}
