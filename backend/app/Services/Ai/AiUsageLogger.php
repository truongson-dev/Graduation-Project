<?php

namespace App\Services\Ai;

use App\Models\AiUsageLog;
use Illuminate\Support\Facades\Log;
use Laravel\Ai\Responses\Data\TextUsage;
use Laravel\Ai\Responses\Data\Usage;
use Throwable;

class AiUsageLogger
{
    public function __construct(
        protected AiRequestContext $requestContext,
    ) {}

    /**
     * Log token usage and estimate the USD cost of an AI provider call.
     *
     * @param  array<string, mixed>  $context
     */
    public function record(
        string $component,
        string $provider,
        ?string $model,
        TextUsage|Usage|null $usage,
        ?int $userId = null,
        array $context = [],
        ?string $feature = null,
        string $status = 'success',
        ?int $latencyMs = null,
    ): void {
        $cacheReadInputTokens = $usage instanceof TextUsage ? ($usage->cacheReadInputTokens ?? 0) : 0;
        $cacheWriteInputTokens = $usage instanceof TextUsage ? ($usage->cacheWriteInputTokens ?? 0) : 0;
        $reasoningTokens = $usage instanceof TextUsage ? ($usage->reasoningTokens ?? 0) : 0;

        $inputTokens = $usage !== null ? $usage->inputTokens : 0;
        $outputTokens = $usage !== null ? $usage->outputTokens : 0;

        $cost = $usage !== null
            ? $this->estimateCost(
                provider: $provider,
                model: $model,
                inputTokens: $inputTokens,
                outputTokens: $outputTokens,
                cacheReadInputTokens: $cacheReadInputTokens,
                cacheWriteInputTokens: $cacheWriteInputTokens,
                audioSeconds: $this->audioSecondsFrom($context),
            )
            : null;

        $metadata = $context;
        $requestId = $metadata['request_id'] ?? $this->requestContext->requestId();
        unset($metadata['request_id']);

        $resolvedUserId = $userId ?? $this->requestContext->userId();
        $resolvedFeature = $this->resolveFeature($feature, $component);

        Log::info('ai_usage', [
            'request_id' => $requestId,
            'feature' => $resolvedFeature,
            'component' => $component,
            'provider' => $provider,
            'model' => $model,
            'status' => $status,
            'user_id' => $resolvedUserId,
            'input_tokens' => $inputTokens,
            'output_tokens' => $outputTokens,
            'cache_read_input_tokens' => $cacheReadInputTokens,
            'cache_write_input_tokens' => $cacheWriteInputTokens,
            'reasoning_tokens' => $reasoningTokens,
            'estimated_cost_usd' => $cost,
            'latency_ms' => $latencyMs,
            ...$metadata,
        ]);

        $this->persistRow([
            'request_id' => $requestId,
            'feature' => $resolvedFeature,
            'component' => $component,
            'provider' => $provider,
            'model' => $model,
            'status' => $status,
            'user_id' => $resolvedUserId,
            'input_tokens' => $inputTokens,
            'output_tokens' => $outputTokens,
            'cache_read_input_tokens' => $cacheReadInputTokens,
            'cache_write_input_tokens' => $cacheWriteInputTokens,
            'reasoning_tokens' => $reasoningTokens,
            'estimated_cost_usd' => $cost,
            'latency_ms' => $latencyMs,
            'metadata' => $metadata === [] ? null : $metadata,
        ]);
    }

    /**
     * Log a deterministic turn that did not call a language model.
     *
     * @param  array<string, mixed>  $context
     */
    public function recordDeterministic(
        string $component,
        ?int $userId = null,
        array $context = [],
        ?string $feature = null,
        ?int $latencyMs = null,
    ): void {
        $this->recordZeroCost($component, 'template', $userId, $context, $feature, $latencyMs);
    }

    /**
     * Log a cached response served without calling a provider.
     *
     * @param  array<string, mixed>  $context
     */
    public function recordCacheHit(
        string $component,
        ?int $userId = null,
        array $context = [],
        ?string $feature = null,
        ?int $latencyMs = null,
    ): void {
        $this->recordZeroCost($component, 'cache', $userId, $context, $feature, $latencyMs);
    }

    /**
     * Log an AI call that incurred no provider cost.
     *
     * @param  array<string, mixed>  $context
     */
    public function recordZeroCost(
        string $component,
        string $provider,
        ?int $userId = null,
        array $context = [],
        ?string $feature = null,
        ?int $latencyMs = null,
    ): void {
        $metadata = $context;
        $requestId = $metadata['request_id'] ?? $this->requestContext->requestId();
        unset($metadata['request_id']);

        $resolvedUserId = $userId ?? $this->requestContext->userId();
        $resolvedFeature = $this->resolveFeature($feature, $component);

        Log::info('ai_usage', [
            'request_id' => $requestId,
            'feature' => $resolvedFeature,
            'component' => $component,
            'provider' => $provider,
            'model' => null,
            'status' => 'success',
            'user_id' => $resolvedUserId,
            'input_tokens' => 0,
            'output_tokens' => 0,
            'cache_read_input_tokens' => 0,
            'cache_write_input_tokens' => 0,
            'reasoning_tokens' => 0,
            'estimated_cost_usd' => 0.0,
            'latency_ms' => $latencyMs,
            ...$metadata,
        ]);

        $this->persistRow([
            'request_id' => $requestId,
            'feature' => $resolvedFeature,
            'component' => $component,
            'provider' => $provider,
            'model' => null,
            'status' => 'success',
            'user_id' => $resolvedUserId,
            'input_tokens' => 0,
            'output_tokens' => 0,
            'cache_read_input_tokens' => 0,
            'cache_write_input_tokens' => 0,
            'reasoning_tokens' => 0,
            'estimated_cost_usd' => 0.0,
            'latency_ms' => $latencyMs,
            'metadata' => $metadata === [] ? null : $metadata,
        ]);
    }

    private function estimateCost(
        string $provider,
        ?string $model,
        int $inputTokens,
        int $outputTokens,
        int $cacheReadInputTokens,
        int $cacheWriteInputTokens,
        ?float $audioSeconds = null,
    ): ?float {
        $pricing = $this->pricingFor($provider, $model);

        if ($pricing === null) {
            return null;
        }

        $inputRate = (float) ($pricing['input'] ?? 0.0);
        $outputRate = (float) ($pricing['output'] ?? 0.0);
        $cacheReadRate = (float) ($pricing['cache_read'] ?? $inputRate);
        $cacheWriteRate = (float) ($pricing['cache_write'] ?? $inputRate);
        $regularInputTokens = max(0, $inputTokens - $cacheReadInputTokens - $cacheWriteInputTokens);

        if ($audioSeconds !== null && $audioSeconds > 0 && isset($pricing['audio_input'])) {
            $audioRate = (float) $pricing['audio_input'];
            $tokensPerSecond = max(1, (int) config('ai.usage.audio_tokens_per_second', 32));
            $audioTokens = min($regularInputTokens, (int) round($audioSeconds * $tokensPerSecond));
            $textTokens = $regularInputTokens - $audioTokens;

            $cost = (
                $textTokens * $inputRate
                + $audioTokens * $audioRate
                + $cacheReadInputTokens * $cacheReadRate
                + $cacheWriteInputTokens * $cacheWriteRate
                + $outputTokens * $outputRate
            ) / 1_000_000;

            return round($cost, 8);
        }

        $cost = (
            $regularInputTokens * $inputRate
            + $cacheReadInputTokens * $cacheReadRate
            + $cacheWriteInputTokens * $cacheWriteRate
            + $outputTokens * $outputRate
        ) / 1_000_000;

        return round($cost, 8);
    }

    /**
     * @return array<string, float>|null
     */
    private function pricingFor(string $provider, ?string $model): ?array
    {
        if ($model === null || $model === '') {
            return null;
        }

        /** @var array<string, array<string, array<string, float>>> $pricing */
        $pricing = (array) config('ai.usage.pricing', []);
        $providers = [$provider];

        if (str_starts_with($provider, 'gemini')) {
            $providers[] = 'gemini';
        }

        foreach ($providers as $candidate) {
            $entry = $pricing[$candidate][$model] ?? null;

            if (is_array($entry)) {
                return $entry;
            }
        }

        return null;
    }

    /**
     * @param  array<string, mixed>  $context
     */
    private function audioSecondsFrom(array $context): ?float
    {
        $value = $context['audio_seconds'] ?? null;

        return is_numeric($value) && (float) $value > 0 ? (float) $value : null;
    }

    private function resolveFeature(?string $feature, string $component): string
    {
        if (is_string($feature) && trim($feature) !== '') {
            return trim($feature);
        }

        $fromContext = $this->requestContext->feature();
        if (is_string($fromContext) && trim($fromContext) !== '') {
            return trim($fromContext);
        }

        return match ($component) {
            'answer_grader' => 'answer_grading',
            'presentation_evaluator' => 'presentation_evaluation',
            'knowledge_embedding' => 'knowledge_indexing',
            default => 'chat',
        };
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function persistRow(array $attributes): void
    {
        if (isset($attributes['latency_ms'])) {
            $attributes['latency_ms'] = max(0, (int) $attributes['latency_ms']);
        }

        try {
            AiUsageLog::query()->create($attributes);
        } catch (Throwable $exception) {
            Log::warning('Failed to persist AI usage log.', [
                'message' => $exception->getMessage(),
                'component' => $attributes['component'] ?? null,
            ]);
        }
    }
}
