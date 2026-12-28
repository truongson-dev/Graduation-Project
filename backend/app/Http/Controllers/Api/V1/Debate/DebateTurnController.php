<?php

namespace App\Http\Controllers\Api\V1\Debate;

use App\Ai\Support\OutputGuard;
use App\Http\Controllers\Controller;
use App\Http\Requests\Debate\SubmitDebateTurnRequest;
use App\Http\Resources\DebateSessionResource;
use App\Http\Resources\DebateTurnResource;
use App\Jobs\EvaluateDebateSessionJob;
use App\Models\DebateSession;
use App\Models\DebateTurn;
use App\Models\User;
use App\Services\Ai\AiRequestContext;
use App\Services\Ai\AiUsageLogger;
use App\Services\Debate\DebateTurnService;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Laravel\Ai\Exceptions\FailoverableException;
use Laravel\Ai\Exceptions\RateLimitedException;
use Laravel\Ai\Exceptions\StreamErrorException;
use RuntimeException;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class DebateTurnController extends Controller
{
    /**
     * Submit the learner's active debate turn.
     */
    public function submit(
        SubmitDebateTurnRequest $request,
        string $id,
        DebateTurnService $service,
    ): JsonResponse {
        /** @var User $user */
        $user = $request->user();
        $session = $service->submitLearnerTurn($user, $id, (string) $request->validated('content'));

        return response()->json([
            'data' => DebateSessionResource::make($session)->resolve($request),
            'message' => 'Đã ghi nhận lượt của bạn.',
        ]);
    }

    /**
     * Skip the learner's active debate turn.
     */
    public function skip(Request $request, string $id, DebateTurnService $service): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $session = $service->skipLearnerTurn($user, $id);

        return response()->json([
            'data' => DebateSessionResource::make($session)->resolve($request),
            'message' => 'Đã bỏ qua lượt của bạn.',
        ]);
    }

    /**
     * Stream the current AI opponent turn over server-sent events.
     */
    public function stream(
        Request $request,
        string $id,
        DebateTurnService $service,
        AiRequestContext $requestContext,
        AiUsageLogger $usageLogger,
    ): StreamedResponse {
        if (! config('ai.debate.enabled', true)) {
            abort(503, 'Phản biện với AI đang tạm thời tắt. Vui lòng thử lại sau.');
        }

        /** @var User $user */
        $user = $request->user();
        $prepared = $service->prepareAiStream($user, $id);
        $sessionId = $prepared['session_id'];
        $turnIndex = $prepared['turn_index'];

        $provider = (string) (config('ai.debate.provider') ?: config('ai.default', 'gemini'));
        $configuredModel = trim((string) config('ai.debate.model', ''));
        $defaultModel = $configuredModel !== ''
            ? $configuredModel
            : trim((string) config("ai.providers.{$provider}.models.text.default", ''));
        $fallbackModel = $this->fallbackModelFor($provider);
        $canUseFallback = $fallbackModel !== '' && $fallbackModel !== $defaultModel;

        return $this->streamSse(function () use (
            $request,
            $user,
            $service,
            $requestContext,
            $usageLogger,
            $sessionId,
            $turnIndex,
            $provider,
            $defaultModel,
            $fallbackModel,
            $canUseFallback,
        ): void {
            $requestContext->start('debate_opponent', (int) $user->getKey());

            $this->emit([
                'type' => 'meta',
                'session_id' => $sessionId,
                'turn_index' => $turnIndex,
            ]);

            $session = DebateSession::query()->with(['turns', 'topic'])->findOrFail($sessionId);
            $turn = $session->turns->firstWhere('turn_index', $turnIndex);

            if ($turn === null) {
                $this->emit([
                    'type' => 'error',
                    'code' => 'ai_failed',
                    'message' => 'Không tìm thấy lượt AI cần tạo phản hồi.',
                    'retryable' => true,
                ]);

                return;
            }

            $attemptModel = null;
            $usingFallback = false;

            while (true) {
                $textDeltaSeen = false;
                $assistantText = '';
                $attemptStartedAt = microtime(true);

                try {
                    $agent = $service->makeOpponent($session, $turn);
                    $prompt = $service->buildOpponentPrompt($session, $turn);
                    $stream = $agent->stream($prompt, provider: $provider, model: $attemptModel);

                    foreach ($stream as $event) {
                        if (connection_aborted()) {
                            break;
                        }

                        $payload = $event->toArray();

                        if (($payload['type'] ?? null) === 'text_delta'
                            && is_string($payload['delta'] ?? null)
                            && $payload['delta'] !== '') {
                            $textDeltaSeen = true;
                        }

                        $filteredPayload = OutputGuard::filterEventPayload($payload);

                        if (($filteredPayload['type'] ?? null) === 'text_delta'
                            && is_string($filteredPayload['delta'] ?? null)
                            && $filteredPayload['delta'] !== '') {
                            $assistantText .= $filteredPayload['delta'];
                            $this->emit(['type' => 'text_delta', 'delta' => $filteredPayload['delta']]);
                        }
                    }

                    $latencyMs = (int) round((microtime(true) - $attemptStartedAt) * 1000);

                    if (connection_aborted()) {
                        $usageLogger->record(
                            component: 'debate_opponent',
                            provider: $provider,
                            model: $attemptModel ?? ($defaultModel !== '' ? $defaultModel : null),
                            usage: $stream->usage,
                            userId: (int) $user->getKey(),
                            context: [
                                'debate_session_id' => $sessionId,
                                'turn_index' => $turnIndex,
                                'fallback' => $usingFallback,
                            ],
                            feature: 'debate_opponent',
                            status: 'aborted',
                            latencyMs: $latencyMs,
                        );

                        $service->failStream(
                            $sessionId,
                            $turnIndex,
                            'Kết nối bị ngắt khi AI đang trả lời. Vui lòng thử lại.',
                            $latencyMs
                        );

                        return;
                    }

                    $assistantText = trim($assistantText);

                    if ($assistantText === '') {
                        throw new RuntimeException('AI returned an empty debate opponent response.');
                    }

                    $finalModel = $attemptModel ?? ($defaultModel !== '' ? $defaultModel : null);

                    $usageLogger->record(
                        component: 'debate_opponent',
                        provider: $provider,
                        model: $finalModel,
                        usage: $stream->usage,
                        userId: (int) $user->getKey(),
                        context: [
                            'debate_session_id' => $sessionId,
                            'turn_index' => $turnIndex,
                            'fallback' => $usingFallback,
                        ],
                        feature: 'debate_opponent',
                        latencyMs: $latencyMs,
                    );

                    $completion = $service->completeStream($sessionId, $turnIndex, $assistantText, $finalModel, $latencyMs);
                    /** @var DebateSession $completedSession */
                    $completedSession = $completion['session'];
                    /** @var DebateTurn $completedTurn */
                    $completedTurn = $completion['turn'];
                    $becameJudging = (bool) $completion['became_judging'];
                    $nextActor = $becameJudging
                        ? 'judging'
                        : $completedSession->turns
                            ->firstWhere('turn_index', $completedSession->current_turn_index)?->speaker;

                    $this->emit([
                        'type' => 'done',
                        'turn' => (new DebateTurnResource($completedTurn))->resolve($request),
                        'next_actor' => $nextActor,
                        'session_status' => $completedSession->status,
                    ]);

                    if ($becameJudging) {
                        try {
                            EvaluateDebateSessionJob::dispatch($sessionId);
                        } catch (Throwable $dispatchException) {
                            report($dispatchException);
                        }
                    }

                    return;
                } catch (Throwable $exception) {
                    $errorLatencyMs = (int) round((microtime(true) - $attemptStartedAt) * 1000);

                    $usageLogger->record(
                        component: 'debate_opponent',
                        provider: $provider,
                        model: $attemptModel ?? ($defaultModel !== '' ? $defaultModel : null),
                        usage: null,
                        userId: (int) $user->getKey(),
                        context: [
                            'debate_session_id' => $sessionId,
                            'turn_index' => $turnIndex,
                            'fallback' => $usingFallback,
                        ],
                        feature: 'debate_opponent',
                        status: 'error',
                        latencyMs: $errorLatencyMs,
                    );

                    $retryable = ($exception instanceof StreamErrorException || $exception instanceof FailoverableException)
                        && ! $textDeltaSeen
                        && $canUseFallback
                        && ! $usingFallback;

                    if ($retryable) {
                        Log::warning('Debate opponent stream failed before producing text; retrying with fallback model.', [
                            'session_id' => $sessionId,
                            'turn_index' => $turnIndex,
                            'fallback_model' => $fallbackModel,
                            'error' => $exception->getMessage(),
                        ]);

                        $usingFallback = true;
                        $attemptModel = $fallbackModel;

                        continue;
                    }

                    report($exception);

                    $isRateLimited = $exception instanceof RateLimitedException;
                    $errorMessage = $isRateLimited
                        ? 'AI đối thủ đang bận. Vui lòng thử lại sau ít phút.'
                        : 'AI đối thủ tạm thời không phản hồi. Vui lòng thử lại.';

                    $service->failStream($sessionId, $turnIndex, $errorMessage, $errorLatencyMs);

                    $this->emit([
                        'type' => 'error',
                        'code' => $isRateLimited ? 'ai_rate_limited' : 'ai_failed',
                        'message' => $errorMessage,
                        'retryable' => true,
                    ]);

                    return;
                }
            }
        });
    }

    /**
     * Resolve the fallback model for the active debate provider.
     */
    private function fallbackModelFor(string $provider): string
    {
        $configured = config("ai.debate.fallbacks.{$provider}");

        if (is_string($configured) && trim($configured) !== '') {
            return trim($configured);
        }

        if ($provider === 'gemini') {
            return trim((string) config('ai.debate.fallback_model', ''));
        }

        return '';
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
                    // Flush active output buffers so SSE frames stream immediately.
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
