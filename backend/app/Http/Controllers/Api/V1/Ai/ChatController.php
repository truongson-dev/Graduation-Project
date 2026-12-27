<?php

namespace App\Http\Controllers\Api\V1\Ai;

use App\Ai\Agents\SoftSkillCoach;
use App\Ai\Support\OutputGuard;
use App\Ai\Support\PreflightGuard;
use App\Ai\Support\SecurityLogger;
use App\Http\Controllers\Controller;
use App\Http\Requests\Ai\ChatRequest;
use App\Models\AiMessageArtifact;
use App\Models\AiMessageSource;
use App\Models\User;
use App\Services\Ai\AiRequestContext;
use App\Services\Ai\AiUsageLogger;
use App\Services\Ai\ChatResponseCache;
use App\Services\Ai\ConversationTurnRecorder;
use App\Services\Ai\LearnerContextBuilder;
use App\Services\Ai\PresentationStatsService;
use App\Services\Ai\Rag\KnowledgeRetriever;
use App\Services\Ai\StatsIntentDetector;
use Closure;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Laravel\Ai\Exceptions\FailoverableException;
use Laravel\Ai\Exceptions\RateLimitedException;
use Laravel\Ai\Exceptions\StreamErrorException;
use Laravel\Ai\Models\Conversation;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class ChatController extends Controller
{
    /**
     * Stream a coach reply for the authenticated user.
     *
     * The reply uses server-sent events: one JSON object per data frame, starting with a
     * "meta" frame carrying the conversation ID and ending with a "done" frame. Optional
     * "sources" and "artifact" frames carry verified citations and deterministic UI blocks.
     */
    public function __invoke(
        ChatRequest $request,
        PreflightGuard $preflight,
        KnowledgeRetriever $retriever,
        StatsIntentDetector $statsDetector,
        PresentationStatsService $statsService,
        LearnerContextBuilder $contextBuilder,
        ConversationTurnRecorder $turnRecorder,
        AiUsageLogger $usageLogger,
        AiRequestContext $requestContext,
        ChatResponseCache $responseCache,
    ): StreamedResponse {
        if (! config('ai.chat.enabled', true)) {
            abort(503, 'Trợ lý AI đang tạm thời tắt. Vui lòng thử lại sau.');
        }

        $user = $request->user();

        abort_unless($user instanceof User, 401);

        $requestContext->start('chat', (int) $user->getKey());

        $validated = $request->validated();
        $message = (string) $validated['message'];
        $conversationId = is_string($validated['conversation_id'] ?? null)
            ? $validated['conversation_id']
            : null;

        if ($conversationId !== null) {
            $conversation = Conversation::query()->findOrFail($conversationId);

            abort_unless(Gate::allows('view', $conversation), 404, 'Không tìm thấy hội thoại.');
        }

        if (($localRefusal = $preflight->checkChatLocally($message)) !== null) {
            return $this->streamRefusal($conversationId, $localRefusal);
        }

        $pageContext = $this->buildPageContext($validated['context'] ?? null);
        $debate = ($validated['context']['mode'] ?? null) === 'debate'
            ? [
                'topic' => $validated['context']['debate_topic'],
                'stance' => $validated['context']['debate_stance'],
            ]
            : null;
        $statsRequest = $debate === null && $statsDetector->looksLikeStatsRequest($message);
        $preflightChecked = false;

        if ($statsRequest) {
            if ($refusal = $preflight->checkChat($message)) {
                return $this->streamRefusal($conversationId, $refusal);
            }

            $preflightChecked = true;
            $statsIntent = $statsDetector->detect($message);

            if ($statsIntent !== null) {
                $stats = $statsService->build($user, $statsIntent);
                $artifact = $stats['artifact'];

                if (config('ai.chat.stats_template_enabled', true) && ! $statsDetector->wantsAnalysis($message)) {
                    $narrative = $statsService->narrative($artifact);

                    return $this->streamSse(function () use ($user, $conversationId, $message, $artifact, $narrative, $turnRecorder, $usageLogger): void {
                        try {
                            $record = $turnRecorder->recordTemplateTurn(
                                user: $user,
                                conversationId: $conversationId,
                                userMessage: $message,
                                assistantMessage: $narrative,
                            );

                            $this->persistMessageMetadata(
                                $record['conversation_id'],
                                $record['assistant_message_id'],
                                [],
                                [['type' => (string) $artifact['type'], 'payload' => $artifact]],
                            );

                            $usageLogger->recordDeterministic('presentation_stats_template', (int) $user->getKey(), [
                                'conversation_id' => $record['conversation_id'],
                            ], feature: 'chat');

                            $this->emit(['type' => 'meta', 'conversation_id' => $record['conversation_id']]);
                            $this->emit(['type' => 'artifact', 'artifact' => $artifact]);
                            $this->emit(['type' => 'text_delta', 'delta' => $narrative]);
                            $this->emit([
                                'type' => 'done',
                                'conversation_id' => $record['conversation_id'],
                                'assistant_message_id' => $record['assistant_message_id'],
                            ]);
                        } catch (Throwable $exception) {
                            report($exception);
                            $this->emit(['type' => 'meta', 'conversation_id' => $conversationId]);
                            $this->emit([
                                'type' => 'error',
                                'code' => 'ai_failed',
                                'message' => 'Trợ lý AI tạm thời không phản hồi. Vui lòng thử lại.',
                                'conversation_id' => $conversationId,
                                'discarded_conversation' => false,
                            ]);
                        }
                    });
                }

                $userContext = $contextBuilder->build($user);

                return $this->streamSse(function () use ($user, $conversationId, $message, $pageContext, $userContext, $stats, $artifact, $usageLogger): void {
                    $agentFactory = static fn (): SoftSkillCoach => new SoftSkillCoach(
                        userContext: $userContext,
                        pageContext: $pageContext,
                        statsContext: $stats['context'],
                    );

                    $this->runAssistantStream(
                        user: $user,
                        conversationId: $conversationId,
                        message: $message,
                        agentFactory: $agentFactory,
                        preStreamFrames: [
                            ['type' => 'artifact', 'artifact' => $artifact],
                        ],
                        sources: [],
                        artifacts: [
                            ['type' => (string) $artifact['type'], 'payload' => $artifact],
                        ],
                        usageLogger: $usageLogger,
                        responseCache: null,
                        cacheMessage: null,
                        cachePageContext: null,
                        cachePublicSources: [],
                        cachePersistedSources: [],
                    );
                });
            }
        }

        $cacheable = $debate === null && $responseCache->isCacheable($message, $conversationId, $statsRequest);

        if ($cacheable) {
            $cached = $responseCache->get($message, $pageContext);

            if ($cached !== null) {
                return $this->streamSse(function () use ($user, $conversationId, $message, $cached, $turnRecorder, $usageLogger): void {
                    try {
                        $startedAt = microtime(true);
                        $record = $turnRecorder->recordCachedTurn(
                            user: $user,
                            conversationId: $conversationId,
                            userMessage: $message,
                            assistantMessage: $cached['answer'],
                        );

                        $this->persistMessageMetadata(
                            $record['conversation_id'],
                            $record['assistant_message_id'],
                            $cached['persisted_sources'],
                            [],
                        );

                        $usageLogger->recordCacheHit('chat_response_cache', (int) $user->getKey(), [
                            'conversation_id' => $record['conversation_id'],
                        ], feature: 'chat', latencyMs: (int) round((microtime(true) - $startedAt) * 1000));

                        $this->emit(['type' => 'meta', 'conversation_id' => $record['conversation_id']]);

                        if ($cached['public_sources'] !== []) {
                            $this->emit(['type' => 'sources', 'sources' => $cached['public_sources']]);
                        }

                        $this->emit(['type' => 'text_delta', 'delta' => $cached['answer']]);
                        $this->emit([
                            'type' => 'done',
                            'conversation_id' => $record['conversation_id'],
                            'assistant_message_id' => $record['assistant_message_id'],
                        ]);
                    } catch (Throwable $exception) {
                        report($exception);
                        $this->emit(['type' => 'meta', 'conversation_id' => $conversationId]);
                        $this->emit([
                            'type' => 'error',
                            'code' => 'ai_failed',
                            'message' => 'Trợ lý AI tạm thời không phản hồi. Vui lòng thử lại.',
                            'conversation_id' => $conversationId,
                            'discarded_conversation' => false,
                        ]);
                    }
                });
            }
        }

        if (! $preflightChecked) {
            if ($refusal = $preflight->checkChat($message)) {
                return $this->streamRefusal($conversationId, $refusal);
            }
        }

        $retrieval = ['chunks' => [], 'mode' => 'keyword', 'delimiter' => '', 'context' => ''];

        if ($debate === null && config('ai.rag.enabled', true)) {
            try {
                $retrieval = $retriever->retrieve($message, $user);
            } catch (Throwable $exception) {
                report($exception);
                SecurityLogger::warning('retrieval_failed', $user);

                return $this->streamSse(function () use ($conversationId): void {
                    $this->emit(['type' => 'meta', 'conversation_id' => $conversationId]);
                    $this->emit([
                        'type' => 'text_delta',
                        'delta' => 'Hệ thống tra cứu học liệu tạm thời không khả dụng. Vui lòng thử lại sau ít phút.',
                    ]);
                    $this->emit([
                        'type' => 'done',
                        'conversation_id' => $conversationId,
                        'assistant_message_id' => null,
                    ]);
                });
            }
        }

        $publicSources = $retriever->toPublicSources($retrieval['chunks']);
        $persistedSources = array_map(static fn (array $chunk): array => [
            'type' => (string) $chunk['type'],
            'source_id' => (string) $chunk['source_id'],
            'title' => (string) $chunk['title'],
            'url' => is_string($chunk['url'] ?? null) ? $chunk['url'] : null,
            'snippet' => is_string($chunk['snippet'] ?? null) ? $chunk['snippet'] : null,
        ], $retrieval['chunks']);

        $userContext = $cacheable || $debate !== null ? '' : $contextBuilder->build($user);
        $preStreamFrames = $publicSources !== []
            ? [['type' => 'sources', 'sources' => $publicSources]]
            : [];

        return $this->streamSse(function () use (
            $user,
            $conversationId,
            $message,
            $pageContext,
            $userContext,
            $retrieval,
            $persistedSources,
            $preStreamFrames,
            $usageLogger,
            $responseCache,
            $cacheable,
            $publicSources,
            $debate,
        ): void {
            $agentFactory = static fn (): SoftSkillCoach => new SoftSkillCoach(
                retrievedContext: $retrieval['context'],
                retrievedDelimiter: $retrieval['delimiter'],
                userContext: $userContext,
                pageContext: $pageContext,
                debate: $debate,
            );

            $this->runAssistantStream(
                user: $user,
                conversationId: $conversationId,
                message: $message,
                agentFactory: $agentFactory,
                preStreamFrames: $preStreamFrames,
                sources: $persistedSources,
                artifacts: [],
                usageLogger: $usageLogger,
                responseCache: $cacheable ? $responseCache : null,
                cacheMessage: $cacheable ? $message : null,
                cachePageContext: $cacheable ? $pageContext : null,
                cachePublicSources: $publicSources,
                cachePersistedSources: $persistedSources,
            );
        });
    }

    /**
     * Stream a safe refusal frame for locally blocked or preflight-rejected prompts.
     */
    private function streamRefusal(?string $conversationId, string $refusal): StreamedResponse
    {
        return $this->streamSse(function () use ($conversationId, $refusal): void {
            $this->emit(['type' => 'meta', 'conversation_id' => $conversationId]);
            $this->emit(['type' => 'text_delta', 'delta' => $refusal]);
            $this->emit([
                'type' => 'done',
                'conversation_id' => $conversationId,
                'assistant_message_id' => null,
            ]);
        });
    }

    /**
     * Build a short, safely bounded page hint from validated request context.
     *
     * @param  array<string, mixed>|null  $context
     */
    private function buildPageContext(?array $context): string
    {
        if ($context === null || $context === []) {
            return '';
        }

        $parts = [];

        if (is_string($context['route'] ?? null) && $context['route'] !== '') {
            $route = preg_match('#^/[A-Za-z0-9\-_/?=&.]*$#', $context['route']) === 1
                ? $context['route']
                : '/';
            $parts[] = 'Đường dẫn trang: '.$route;
        }

        if (isset($context['course_slug']) && is_string($context['course_slug']) && preg_match('/^[A-Za-z0-9_-]+$/', $context['course_slug']) === 1) {
            $parts[] = 'Khóa học đang xem (slug): '.$context['course_slug'];
        }

        if (isset($context['lesson_id']) && is_numeric($context['lesson_id'])) {
            $parts[] = 'Bài học đang mở có mã: '.(int) $context['lesson_id'];
        }

        return implode("\n", $parts);
    }

    /**
     * Stream the assistant turn, retrying once with a fallback model when the provider fails
     * before emitting any text. New conversations are only persisted by the AI SDK once a
     * turn completes (or partially completes), so failed attempts never leave empty history.
     *
     * @param  Closure(): SoftSkillCoach  $agentFactory
     * @param  list<array<string, mixed>>  $preStreamFrames
     * @param  list<array{type: string, source_id: string, title: string, url: string|null, snippet: string|null}>  $sources
     * @param  list<array{type: string, payload: array<string, mixed>}>  $artifacts
     * @param  list<array<string, mixed>>  $cachePublicSources
     * @param  list<array<string, mixed>>  $cachePersistedSources
     */
    private function runAssistantStream(
        User $user,
        ?string $conversationId,
        string $message,
        Closure $agentFactory,
        array $preStreamFrames,
        array $sources,
        array $artifacts,
        AiUsageLogger $usageLogger,
        ?ChatResponseCache $responseCache = null,
        ?string $cacheMessage = null,
        ?string $cachePageContext = null,
        array $cachePublicSources = [],
        array $cachePersistedSources = [],
    ): void {
        $provider = (string) (config('ai.chat.provider') ?: config('ai.default', 'gemini'));
        $defaultModel = trim((string) config("ai.providers.{$provider}.models.text.default", ''));
        $fallbackModel = $this->fallbackModelFor($provider);
        $canUseFallback = $fallbackModel !== '' && $fallbackModel !== $defaultModel;

        $attemptModel = null;
        $usingFallback = false;
        $metaSent = false;
        $lastMetaConversationId = null;
        $preStreamFramesSent = false;
        $attemptConversationId = $conversationId;

        while (true) {
            $textDeltaSeen = false;
            $assistantText = '';
            $attemptStartedAt = microtime(true);

            try {
                $agent = $agentFactory();
                $stream = $conversationId !== null
                    ? $agent->continue($conversationId, as: $user)->stream($message, provider: $provider, model: $attemptModel)
                    : $agent->forUser($user)->stream($message, provider: $provider, model: $attemptModel);

                $attemptConversationId = $stream->conversationId ?? $conversationId;

                if (! $metaSent || ($attemptConversationId !== null && $attemptConversationId !== $lastMetaConversationId)) {
                    $this->emit(['type' => 'meta', 'conversation_id' => $attemptConversationId]);
                    $metaSent = true;
                    $lastMetaConversationId = $attemptConversationId;

                    if (! $preStreamFramesSent) {
                        foreach ($preStreamFrames as $frame) {
                            $this->emit($frame);
                        }
                        $preStreamFramesSent = true;
                    }
                }

                foreach ($stream as $event) {
                    if (connection_aborted()) {
                        break;
                    }

                    $payload = $event->toArray();

                    if (($payload['type'] ?? null) === 'text_delta' && is_string($payload['delta'] ?? null) && $payload['delta'] !== '') {
                        $textDeltaSeen = true;
                    }

                    $filteredPayload = OutputGuard::filterEventPayload($payload);

                    if (($filteredPayload['type'] ?? null) === 'text_delta' && is_string($filteredPayload['delta'] ?? null) && $filteredPayload['delta'] !== '') {
                        $assistantText .= $filteredPayload['delta'];
                    }

                    $this->emit($filteredPayload);
                }

                $assistantMessageId = $stream->assistantMessageId ?? null;
                $finalConversationId = $stream->conversationId ?? $attemptConversationId ?? $conversationId;
                $latencyMs = (int) round((microtime(true) - $attemptStartedAt) * 1000);

                if (connection_aborted()) {
                    $usageLogger->record(
                        component: 'chat_reply',
                        provider: $provider,
                        model: $attemptModel ?? ($defaultModel !== '' ? $defaultModel : null),
                        usage: $stream->usage,
                        userId: (int) $user->getKey(),
                        context: [
                            'conversation_id' => $finalConversationId,
                            'fallback' => $usingFallback,
                        ],
                        feature: 'chat',
                        status: 'aborted',
                        latencyMs: $latencyMs,
                    );

                    $this->discardEmptyConversation($finalConversationId);

                    return;
                }

                $usageLogger->record(
                    component: 'chat_reply',
                    provider: $provider,
                    model: $attemptModel ?? ($defaultModel !== '' ? $defaultModel : null),
                    usage: $stream->usage,
                    userId: (int) $user->getKey(),
                    context: [
                        'conversation_id' => $finalConversationId,
                        'fallback' => $usingFallback,
                    ],
                    feature: 'chat',
                    latencyMs: $latencyMs,
                );

                if (is_string($assistantMessageId) && $assistantMessageId !== '' && is_string($finalConversationId) && $finalConversationId !== '') {
                    $this->persistMessageMetadata($finalConversationId, $assistantMessageId, $sources, $artifacts);
                }

                if ($responseCache !== null && $cacheMessage !== null && $cachePageContext !== null && trim($assistantText) !== '') {
                    $responseCache->put($cacheMessage, $cachePageContext, [
                        'answer' => $assistantText,
                        'public_sources' => $cachePublicSources,
                        'persisted_sources' => $cachePersistedSources,
                    ]);
                }

                $this->emit([
                    'type' => 'done',
                    'conversation_id' => $finalConversationId,
                    'assistant_message_id' => $assistantMessageId,
                ]);

                return;
            } catch (Throwable $exception) {
                $errorLatencyMs = (int) round((microtime(true) - $attemptStartedAt) * 1000);

                $usageLogger->record(
                    component: 'chat_reply',
                    provider: $provider,
                    model: $attemptModel ?? ($defaultModel !== '' ? $defaultModel : null),
                    usage: null,
                    userId: (int) $user->getKey(),
                    context: [
                        'conversation_id' => $attemptConversationId,
                        'fallback' => $usingFallback,
                    ],
                    feature: 'chat',
                    status: 'error',
                    latencyMs: $errorLatencyMs,
                );

                $retryable = ($exception instanceof StreamErrorException || $exception instanceof FailoverableException)
                    && ! $textDeltaSeen
                    && $canUseFallback
                    && ! $usingFallback;

                if ($retryable) {
                    Log::warning('Chat stream failed before producing text; retrying with fallback model.', [
                        'fallback_model' => $fallbackModel,
                        'error' => $exception->getMessage(),
                    ]);

                    $usingFallback = true;
                    $attemptModel = $fallbackModel;

                    // A new attempt for a brand new conversation gets a fresh pending ID; existing conversations keep theirs.
                    if ($conversationId === null) {
                        $attemptConversationId = null;
                    }

                    continue;
                }

                report($exception);

                if (! $metaSent) {
                    $this->emit(['type' => 'meta', 'conversation_id' => $conversationId]);
                    $metaSent = true;
                    $lastMetaConversationId = $conversationId;
                }

                $discarded = $this->discardEmptyConversation($attemptConversationId);
                if (! $discarded && is_string($attemptConversationId) && $attemptConversationId !== '') {
                    $discarded = ! Conversation::query()->whereKey($attemptConversationId)->exists();
                }

                $this->emit([
                    'type' => 'error',
                    'code' => $exception instanceof RateLimitedException ? 'ai_rate_limited' : 'ai_failed',
                    'message' => $exception instanceof RateLimitedException
                        ? 'Trợ lý AI đang bận. Vui lòng thử lại sau ít phút.'
                        : 'Trợ lý AI tạm thời không phản hồi. Vui lòng thử lại.',
                    'conversation_id' => $discarded ? null : $attemptConversationId,
                    'discarded_conversation' => $discarded,
                ]);

                return;
            }
        }
    }

    /**
     * Resolve the fallback model for the active provider (fallbacks must be valid model names for that provider).
     */
    private function fallbackModelFor(string $provider): string
    {
        $configured = config("ai.chat.fallbacks.{$provider}");

        if (is_string($configured) && trim($configured) !== '') {
            return trim($configured);
        }

        if ($provider === 'gemini') {
            return trim((string) config('ai.chat.fallback_model', ''));
        }

        return '';
    }

    /**
     * Delete a conversation that has no stored messages so it does not pollute history.
     */
    private function discardEmptyConversation(?string $conversationId): bool
    {
        if (! is_string($conversationId) || $conversationId === '') {
            return false;
        }

        $conversation = Conversation::query()
            ->whereKey($conversationId)
            ->whereDoesntHave('messages')
            ->first();

        if ($conversation === null) {
            return false;
        }

        $conversation->delete();

        return true;
    }

    /**
     * Persist citations and UI artifacts tied to the stored assistant message.
     *
     * @param  list<array{type: string, source_id: string, title: string, url: string|null, snippet: string|null}>  $sources
     * @param  list<array{type: string, payload: array<string, mixed>}>  $artifacts
     */
    private function persistMessageMetadata(string $conversationId, string $assistantMessageId, array $sources, array $artifacts): void
    {
        foreach ($sources as $position => $source) {
            AiMessageSource::query()->create([
                'conversation_id' => $conversationId,
                'assistant_message_id' => $assistantMessageId,
                'source_type' => $source['type'],
                'source_id' => $source['source_id'],
                'title' => $source['title'],
                'url' => $source['url'],
                'snippet' => $source['snippet'],
                'position' => $position,
            ]);
        }

        foreach ($artifacts as $position => $artifact) {
            AiMessageArtifact::query()->create([
                'conversation_id' => $conversationId,
                'assistant_message_id' => $assistantMessageId,
                'type' => $artifact['type'],
                'payload' => $artifact['payload'],
                'position' => $position,
            ]);
        }
    }

    /**
     * Build a non-buffered SSE response and clear active PHP output buffers before streaming.
     *
     * @param  Closure(): void  $callback
     */
    private function streamSse(Closure $callback): StreamedResponse
    {
        return response()->stream(function () use ($callback): void {
            @set_time_limit(180);

            if (! app()->runningUnitTests()) {
                while (ob_get_level() > 0 && @ob_end_flush()) {
                    // Flush and close all active output buffers so SSE frames stream immediately.
                }
            }

            $callback();
        }, 200, [
            'Content-Type' => 'text/event-stream',
            'Cache-Control' => 'no-cache, no-transform',
            'X-Accel-Buffering' => 'no',
        ]);
    }

    /**
     * Write one server-sent event frame and flush it to the client.
     *
     * @param  array<string, mixed>  $payload
     */
    private function emit(array $payload): void
    {
        echo 'data: '.json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE)."\n\n";

        if (ob_get_level() > 0) {
            @ob_flush();
        }

        flush();
    }
}
