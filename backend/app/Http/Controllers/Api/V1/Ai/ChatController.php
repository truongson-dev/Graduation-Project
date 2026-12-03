<?php

namespace App\Http\Controllers\Api\V1\Ai;

use App\Ai\Agents\SoftSkillCoach;
use App\Ai\Support\PreflightGuard;
use App\Http\Controllers\Controller;
use App\Http\Requests\Ai\ChatRequest;
use App\Models\User;
use Closure;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Str;
use Laravel\Ai\Contracts\ConversationStore;
use Laravel\Ai\Exceptions\RateLimitedException;
use Laravel\Ai\Models\Conversation;
use Symfony\Component\HttpFoundation\StreamedResponse;
use Throwable;

class ChatController extends Controller
{
    /**
     * Stream a coach reply for the authenticated user.
     *
     * The reply uses server-sent events: one JSON object per data frame, starting with a
     * "meta" frame carrying the conversation ID and ending with a "done" frame. Provider
     * failures after the stream has started are reported as an "error" frame.
     */
    public function __invoke(ChatRequest $request, ConversationStore $store, PreflightGuard $preflight): StreamedResponse
    {
        $user = $request->user();

        abort_unless($user instanceof User, 401);

        $validated = $request->validated();
        $message = (string) $validated['message'];
        $conversationId = is_string($validated['conversation_id'] ?? null)
            ? $validated['conversation_id']
            : null;

        if ($conversationId !== null) {
            $conversation = Conversation::query()->findOrFail($conversationId);

            abort_unless(Gate::allows('view', $conversation), 404, 'Không tìm thấy hội thoại.');
        }

        if ($refusal = $preflight->checkChat($message)) {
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

        if ($conversationId === null) {
            $conversationId = $store->storeConversation(
                Conversation::participantType($user),
                Conversation::participantKey($user),
                Str::limit($message, 60),
            );
        }

        return $this->streamSse(function () use ($user, $conversationId, $message): void {
            $this->emit(['type' => 'meta', 'conversation_id' => $conversationId]);

            try {
                $stream = (new SoftSkillCoach)
                    ->continue($conversationId, as: $user)
                    ->stream($message);

                foreach ($stream as $event) {
                    if (connection_aborted()) {
                        break;
                    }

                    $this->emit($event->toArray());
                }

                if (! connection_aborted()) {
                    $this->emit([
                        'type' => 'done',
                        'conversation_id' => $stream->conversationId ?? $conversationId,
                        'assistant_message_id' => $stream->assistantMessageId,
                    ]);
                }
            } catch (Throwable $exception) {
                report($exception);

                $this->emit([
                    'type' => 'error',
                    'code' => $exception instanceof RateLimitedException ? 'ai_rate_limited' : 'ai_failed',
                    'message' => $exception instanceof RateLimitedException
                        ? 'Trợ lý AI đang bận. Vui lòng thử lại sau ít phút.'
                        : 'Trợ lý AI tạm thời không phản hồi. Vui lòng thử lại.',
                ]);
            }
        });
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
