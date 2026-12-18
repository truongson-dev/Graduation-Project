<?php

namespace App\Services\Ai\Rag;

use App\Http\Middleware\EnsureAiConfigured;
use Laravel\Ai\Embeddings;
use RuntimeException;

class KnowledgeEmbedder
{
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
     * @return list<array<int, float>>
     */
    public function embed(array $inputs): array
    {
        if ($inputs === []) {
            return [];
        }

        if (! $this->isConfigured()) {
            throw new RagUnavailableException('Embedding provider is not configured.');
        }

        $batchSize = max(1, (int) config('ai.rag.embedding.batch_size', 20));
        $timeout = max(1, (int) config('ai.rag.embedding.timeout', 15));
        $vectors = [];

        foreach (array_chunk($inputs, $batchSize) as $batch) {
            $response = Embeddings::for(array_values($batch))
                ->dimensions($this->dimensions())
                ->timeout($timeout)
                ->generate($this->provider(), $this->model());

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
     * @return array<int, float>
     */
    public function embedOne(string $text): array
    {
        $vectors = $this->embed([$text]);

        return $vectors[0];
    }
}
