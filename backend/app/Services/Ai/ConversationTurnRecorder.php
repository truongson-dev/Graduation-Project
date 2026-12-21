<?php

namespace App\Services\Ai;

use App\Ai\Agents\SoftSkillCoach;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Ai\Contracts\ConversationStore;
use Laravel\Ai\Enums\MessageStatus;
use Laravel\Ai\Messages\UserMessage;
use Laravel\Ai\Models\Conversation;

class ConversationTurnRecorder
{
    public function __construct(
        protected ConversationStore $store,
    ) {}

    /**
     * Persist a complete user/assistant turn generated without a language model call.
     *
     * The stored message shape mirrors the Laravel AI database conversation store so
     * later turns can continue the conversation and history endpoints can read it.
     *
     * @return array{conversation_id: string, user_message_id: string, assistant_message_id: string}
     */
    public function recordTemplateTurn(
        User $user,
        ?string $conversationId,
        string $userMessage,
        string $assistantMessage,
    ): array {
        return $this->recordStoredTurn(
            user: $user,
            conversationId: $conversationId,
            userMessage: $userMessage,
            assistantMessage: $assistantMessage,
            provider: 'template',
            model: 'presentation-stats',
        );
    }

    /**
     * Persist a complete turn whose assistant answer came from the response cache.
     *
     * @return array{conversation_id: string, user_message_id: string, assistant_message_id: string}
     */
    public function recordCachedTurn(
        User $user,
        ?string $conversationId,
        string $userMessage,
        string $assistantMessage,
    ): array {
        return $this->recordStoredTurn(
            user: $user,
            conversationId: $conversationId,
            userMessage: $userMessage,
            assistantMessage: $assistantMessage,
            provider: 'cache',
            model: 'response-cache',
        );
    }

    /**
     * @return array{conversation_id: string, user_message_id: string, assistant_message_id: string}
     */
    private function recordStoredTurn(
        User $user,
        ?string $conversationId,
        string $userMessage,
        string $assistantMessage,
        string $provider,
        string $model,
    ): array {
        $participantType = Conversation::participantType($user);
        $participantId = Conversation::participantKey($user);

        return DB::transaction(function () use ($conversationId, $userMessage, $assistantMessage, $participantType, $participantId, $provider, $model): array {
            if ($conversationId === null) {
                $conversationId = $this->store->storeConversation(
                    $participantType,
                    $participantId,
                    Str::limit($userMessage, 50, preserveWords: true),
                );
            }

            $userMessageId = $this->store->storeUserMessage(
                $conversationId,
                $participantType,
                $participantId,
                SoftSkillCoach::class,
                new UserMessage($userMessage),
            );

            $assistantMessageId = (string) Str::uuid7();
            $now = now();
            $steps = [[
                'content' => $assistantMessage,
                'tool_calls' => [],
                'reasoning' => '',
                'replay_blocks' => [],
                'provider_tool_calls' => [],
            ]];
            $usage = [
                'input_tokens' => 0,
                'output_tokens' => 0,
                'cache_read_input_tokens' => 0,
                'cache_write_input_tokens' => null,
                'reasoning_tokens' => 0,
            ];

            DB::table(config('ai.conversations.tables.messages', 'agent_conversation_messages'))->insert([
                'id' => $assistantMessageId,
                'conversation_id' => $conversationId,
                'participant_type' => $participantType,
                'participant_id' => $participantId,
                'agent' => SoftSkillCoach::class,
                'role' => 'assistant',
                'content' => $assistantMessage,
                'attachments' => '[]',
                'steps' => json_encode($steps, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
                'usage' => json_encode($usage, JSON_THROW_ON_ERROR),
                'meta' => json_encode([
                    'provider' => $provider,
                    'model' => $model,
                    'citations' => [],
                ], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
                'status' => MessageStatus::Completed->value,
                'created_at' => $now,
                'updated_at' => $now,
            ]);

            DB::table(config('ai.conversations.tables.conversations', 'agent_conversations'))
                ->where('id', $conversationId)
                ->update(['updated_at' => $now]);

            return [
                'conversation_id' => $conversationId,
                'user_message_id' => $userMessageId,
                'assistant_message_id' => $assistantMessageId,
            ];
        });
    }
}
