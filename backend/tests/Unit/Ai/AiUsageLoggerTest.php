<?php

use App\Models\AiUsageLog;
use App\Models\User;
use App\Services\Ai\AiRequestContext;
use App\Services\Ai\AiUsageLogger;
use Illuminate\Support\Facades\Log;
use Laravel\Ai\Responses\Data\TextUsage;

it('logs token usage with an estimated cost including cached input tokens', function () {
    Log::spy();
    $user = User::factory()->create();

    app(AiUsageLogger::class)->record(
        component: 'chat_reply',
        provider: 'gemini',
        model: 'gemini-3.5-flash-lite',
        usage: new TextUsage(
            inputTokens: 1000,
            outputTokens: 100,
            cacheReadInputTokens: 200,
            cacheWriteInputTokens: 0,
            reasoningTokens: 0,
        ),
        userId: $user->id,
    );

    Log::shouldHaveReceived('info')
        ->withArgs(static function (string $message, array $context) use ($user): bool {
            return $message === 'ai_usage'
                && $context['component'] === 'chat_reply'
                && $context['model'] === 'gemini-3.5-flash-lite'
                && $context['user_id'] === $user->id
                && $context['input_tokens'] === 1000
                && $context['output_tokens'] === 100
                && $context['cache_read_input_tokens'] === 200
                && $context['estimated_cost_usd'] === 0.000496;
        })
        ->once();

    $log = AiUsageLog::query()->firstOrFail();

    expect($log->feature)->toBe('chat')
        ->and($log->component)->toBe('chat_reply')
        ->and($log->user_id)->toBe($user->id)
        ->and($log->input_tokens)->toBe(1000)
        ->and($log->output_tokens)->toBe(100)
        ->and($log->cache_read_input_tokens)->toBe(200)
        ->and((float) $log->estimated_cost_usd)->toBe(0.000496);
});

it('logs unknown model pricing as null cost instead of failing', function () {
    Log::spy();

    app(AiUsageLogger::class)->record(
        component: 'chat_reply',
        provider: 'openai',
        model: 'unpriced-model',
        usage: new TextUsage(inputTokens: 10, outputTokens: 5),
    );

    Log::shouldHaveReceived('info')
        ->withArgs(static fn (string $message, array $context): bool => $message === 'ai_usage'
            && $context['estimated_cost_usd'] === null)
        ->once();

    $log = AiUsageLog::query()->firstOrFail();

    expect($log->estimated_cost_usd)->toBeNull()
        ->and($log->input_tokens)->toBe(10);
});

it('attaches request trace context and resolves feature from the active trace', function () {
    $user = User::factory()->create();
    $requestId = app(AiRequestContext::class)->start('answer_grading', $user->id);

    app(AiUsageLogger::class)->record(
        component: 'answer_grader',
        provider: 'gemini',
        model: 'gemini-3.1-flash-lite',
        usage: new TextUsage(inputTokens: 100, outputTokens: 20),
        latencyMs: 420,
    );

    $log = AiUsageLog::query()->firstOrFail();

    expect($log->request_id)->toBe($requestId)
        ->and($log->feature)->toBe('answer_grading')
        ->and($log->user_id)->toBe($user->id)
        ->and($log->latency_ms)->toBe(420);
});

it('persists deterministic and cache-hit turns as zero-cost rows', function () {
    $user = User::factory()->create();
    $logger = app(AiUsageLogger::class);

    $logger->recordDeterministic('presentation_stats_template', $user->id, ['conversation_id' => 'conv-1'], feature: 'chat');
    $logger->recordCacheHit('chat_response_cache', $user->id, ['conversation_id' => 'conv-2'], feature: 'chat');

    $rows = AiUsageLog::query()->orderBy('id')->get();

    expect($rows)->toHaveCount(2)
        ->and($rows[0]->provider)->toBe('template')
        ->and($rows[0]->feature)->toBe('chat')
        ->and((float) $rows[0]->estimated_cost_usd)->toBe(0.0)
        ->and($rows[0]->metadata)->toBe(['conversation_id' => 'conv-1'])
        ->and($rows[1]->provider)->toBe('cache')
        ->and($rows[1]->component)->toBe('chat_response_cache')
        ->and((float) $rows[1]->estimated_cost_usd)->toBe(0.0);
});

it('persists error rows even when token usage is unavailable', function () {
    $user = User::factory()->create();

    app(AiUsageLogger::class)->record(
        component: 'preflight',
        provider: 'gemini-decisions',
        model: 'gemini-decision-2',
        usage: null,
        userId: $user->id,
        feature: 'chat',
        status: 'error',
        latencyMs: 1500,
    );

    $log = AiUsageLog::query()->firstOrFail();

    expect($log->status)->toBe('error')
        ->and($log->estimated_cost_usd)->toBeNull()
        ->and($log->input_tokens)->toBe(0)
        ->and($log->latency_ms)->toBe(1500);
});
