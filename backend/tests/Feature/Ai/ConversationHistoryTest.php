<?php

use App\Ai\Agents\SoftSkillCoach;
use App\Models\AiMessageArtifact;
use App\Models\AiMessageSource;
use App\Models\User;
use Laravel\Ai\Contracts\ConversationStore;
use Laravel\Ai\Messages\UserMessage;
use Laravel\Ai\Models\Conversation;

beforeEach(function () {
    config(['ai.providers.gemini.key' => 'test-key']);
});

it('lists only the authenticated user conversations', function () {
    $user = User::factory()->create();
    $other = User::factory()->create();

    $store = app(ConversationStore::class);

    $store->storeConversation(Conversation::participantType($user), Conversation::participantKey($user), 'Của tôi');
    $store->storeConversation(Conversation::participantType($other), Conversation::participantKey($other), 'Của người khác');

    $response = $this->actingAs($user)->getJson('/api/v1/ai/conversations');

    $response->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.title', 'Của tôi')
        ->assertJsonStructure(['data' => [['id', 'title', 'created_at', 'updated_at']], 'meta' => ['next_cursor', 'prev_cursor', 'per_page']]);
});

it('returns the messages of a conversation', function () {
    $user = User::factory()->create();
    $store = app(ConversationStore::class);

    $conversationId = $store->storeConversation(
        Conversation::participantType($user),
        Conversation::participantKey($user),
        'Hội thoại',
    );

    $store->storeUserMessage(
        $conversationId,
        Conversation::participantType($user),
        Conversation::participantKey($user),
        SoftSkillCoach::class,
        new UserMessage('Câu hỏi đầu tiên'),
    );

    $response = $this->actingAs($user)
        ->getJson("/api/v1/ai/conversations/{$conversationId}/messages");

    $response->assertOk()
        ->assertJsonPath('data.0.role', 'user')
        ->assertJsonPath('data.0.content', 'Câu hỏi đầu tiên')
        ->assertJsonPath('data.0.status', 'completed')
        ->assertJsonStructure(['data' => [['id', 'role', 'content', 'status', 'created_at']], 'meta' => ['next_cursor', 'prev_cursor', 'per_page']]);
});

it('rejects a conversation owned by another user', function () {
    $owner = User::factory()->create();
    $intruder = User::factory()->create();

    $conversationId = app(ConversationStore::class)->storeConversation(
        Conversation::participantType($owner),
        Conversation::participantKey($owner),
        'Hội thoại của người khác',
    );

    $this->actingAs($intruder)
        ->getJson("/api/v1/ai/conversations/{$conversationId}/messages")
        ->assertNotFound();
});

it('returns 404 for an unknown conversation', function () {
    $this->actingAs(User::factory()->create())
        ->getJson('/api/v1/ai/conversations/0190e2a4-2222-7000-8000-000000000000/messages')
        ->assertNotFound();
});

it('allows reading conversation history even when AI provider key is not configured', function () {
    config(['ai.providers.gemini.key' => null]);

    $user = User::factory()->create();
    $store = app(ConversationStore::class);

    $conversationId = $store->storeConversation(
        Conversation::participantType($user),
        Conversation::participantKey($user),
        'Lịch sử khi chưa có key',
    );

    $this->actingAs($user)
        ->getJson('/api/v1/ai/conversations')
        ->assertOk()
        ->assertJsonCount(1, 'data');

    $this->actingAs($user)
        ->getJson("/api/v1/ai/conversations/{$conversationId}/messages")
        ->assertOk();
});

it('deletes a conversation with its messages, sources and artifacts for its owner', function () {
    $user = User::factory()->create();
    $store = app(ConversationStore::class);

    $conversationId = $store->storeConversation(
        Conversation::participantType($user),
        Conversation::participantKey($user),
        'Hội thoại cần xóa',
    );

    $messageId = $store->storeUserMessage(
        $conversationId,
        Conversation::participantType($user),
        Conversation::participantKey($user),
        SoftSkillCoach::class,
        new UserMessage('Câu hỏi sẽ bị xóa'),
    );

    AiMessageSource::query()->create([
        'conversation_id' => $conversationId,
        'assistant_message_id' => $messageId,
        'source_type' => 'lesson',
        'source_id' => '1',
        'title' => 'Nguồn sẽ bị xóa',
        'url' => null,
        'snippet' => null,
        'position' => 0,
    ]);

    AiMessageArtifact::query()->create([
        'conversation_id' => $conversationId,
        'assistant_message_id' => $messageId,
        'type' => 'presentation_stats',
        'payload' => ['type' => 'presentation_stats'],
        'position' => 0,
    ]);

    $this->actingAs($user)
        ->deleteJson("/api/v1/ai/conversations/{$conversationId}")
        ->assertNoContent();

    $this->assertDatabaseMissing('agent_conversations', ['id' => $conversationId]);
    $this->assertDatabaseCount('agent_conversation_messages', 0);
    $this->assertDatabaseCount('ai_message_sources', 0);
    $this->assertDatabaseCount('ai_message_artifacts', 0);

    $this->actingAs($user)
        ->getJson("/api/v1/ai/conversations/{$conversationId}/messages")
        ->assertNotFound();
});

it('does not allow deleting another user conversation', function () {
    $owner = User::factory()->create();
    $intruder = User::factory()->create();
    $store = app(ConversationStore::class);

    $conversationId = $store->storeConversation(
        Conversation::participantType($owner),
        Conversation::participantKey($owner),
        'Hội thoại của người khác',
    );

    $store->storeUserMessage(
        $conversationId,
        Conversation::participantType($owner),
        Conversation::participantKey($owner),
        SoftSkillCoach::class,
        new UserMessage('Không được xóa'),
    );

    $this->actingAs($intruder)
        ->deleteJson("/api/v1/ai/conversations/{$conversationId}")
        ->assertNotFound();

    expect(Conversation::query()->whereKey($conversationId)->exists())->toBeTrue();
    $this->assertDatabaseCount('agent_conversation_messages', 1);
});

it('returns 404 when deleting an unknown conversation', function () {
    $this->actingAs(User::factory()->create())
        ->deleteJson('/api/v1/ai/conversations/0190e2a4-3333-7000-8000-000000000000')
        ->assertNotFound();
});

it('orders conversations deterministically by updated_at desc and id desc', function () {
    $user = User::factory()->create();
    $timestamp = now()->startOfSecond();

    Conversation::unguarded(function () use ($user, $timestamp): void {
        Conversation::create([
            'id' => '0190e2a4-0000-7000-8000-000000000001',
            'participant_type' => Conversation::participantType($user),
            'participant_id' => Conversation::participantKey($user),
            'title' => 'First ID',
            'created_at' => $timestamp,
            'updated_at' => $timestamp,
        ]);

        Conversation::create([
            'id' => '0190e2a4-0000-7000-8000-000000000002',
            'participant_type' => Conversation::participantType($user),
            'participant_id' => Conversation::participantKey($user),
            'title' => 'Second ID',
            'created_at' => $timestamp,
            'updated_at' => $timestamp,
        ]);
    });

    $this->actingAs($user)
        ->getJson('/api/v1/ai/conversations')
        ->assertOk()
        ->assertJsonPath('data.0.id', '0190e2a4-0000-7000-8000-000000000002')
        ->assertJsonPath('data.1.id', '0190e2a4-0000-7000-8000-000000000001');
});
