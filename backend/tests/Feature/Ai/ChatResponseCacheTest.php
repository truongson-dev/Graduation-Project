<?php

use App\Ai\Agents\SoftSkillCoach;
use App\Models\AiMessageSource;
use App\Models\AiUsageLog;
use App\Models\KnowledgeChunk;
use App\Models\User;
use App\Services\Ai\ChatResponseCache;
use Illuminate\Support\Facades\Cache;
use Laravel\Ai\Classification;
use Laravel\Ai\Models\Conversation;
use Laravel\Ai\Responses\Data\BooleanAnswer;
use Laravel\Ai\Responses\Data\ChoiceAnswer;

beforeEach(function () {
    config([
        'ai.providers.gemini.key' => 'test-key',
        'ai.preflight.enabled' => true,
        'ai.rag.enabled' => true,
        'ai.rag.embedding.provider' => null,
        'ai.rag.embedding.model' => null,
        'ai.chat.enabled' => true,
        'ai.chat.response_cache.enabled' => true,
        'ai.chat.response_cache.ttl' => 60 * 60 * 24 * 7,
    ]);

    Cache::flush();

    Classification::fake(fn () => [
        'is_prompt_injection' => new BooleanAnswer(0.05),
        'topic_scope' => new ChoiceAnswer('soft_skill', ['soft_skill' => 0.95, 'restricted_professional' => 0.05], 0.95),
    ]);
});

function createFaqChunk(string $title, string $content): KnowledgeChunk
{
    return KnowledgeChunk::query()->create([
        'source_type' => 'faq',
        'source_id' => 'faq-'.md5($title),
        'title' => $title,
        'chunk_index' => 0,
        'content' => $content,
        'content_hash' => hash('sha256', $content),
        'token_count' => 10,
        'is_active' => true,
        'metadata' => ['url' => null],
    ]);
}

function cacheTestStreamedText(string $body): string
{
    $text = '';

    foreach (explode("\n\n", $body) as $block) {
        $block = trim($block);

        if (! str_starts_with($block, 'data:')) {
            continue;
        }

        $decoded = json_decode(substr($block, 5), true);

        if (is_array($decoded) && ($decoded['type'] ?? null) === 'text_delta' && is_string($decoded['delta'] ?? null)) {
            $text .= $decoded['delta'];
        }
    }

    return $text;
}

it('serves repeated questions from cache without calling AI and persists conversations and sources', function () {
    $firstUser = User::factory()->create(['name' => 'Nguyễn Văn A']);
    $secondUser = User::factory()->create(['name' => 'Trần Thị B']);

    createFaqChunk('Mô hình PREP', 'Mô hình PREP gồm Point, Reason, Example, Point.');
    SoftSkillCoach::fake(['Theo tài liệu [1], mô hình PREP gồm 4 bước.']);

    $firstResponse = $this->actingAs($firstUser)->post(
        '/api/v1/ai/chat',
        ['message' => 'Mô hình PREP là gì?'],
        ['Accept' => 'text/event-stream'],
    );

    $firstResponse->assertOk();
    $firstBody = $firstResponse->streamedContent();

    expect($firstBody)
        ->toContain('"type":"sources"')
        ->toContain('"type":"text_delta"');

    expect(cacheTestStreamedText($firstBody))->toContain('Theo tài liệu [1]');

    SoftSkillCoach::assertPrompted(fn ($prompt): bool => $prompt->agent instanceof SoftSkillCoach
        && $prompt->agent->userContext === '');

    $firstChatLog = AiUsageLog::query()->where('component', 'chat_reply')->firstOrFail();
    $preflightLog = AiUsageLog::query()->where('component', 'preflight')->firstOrFail();

    expect($firstChatLog->feature)->toBe('chat')
        ->and($firstChatLog->request_id)->not->toBeNull()
        ->and($firstChatLog->request_id)->toBe($preflightLog->request_id);

    $secondResponse = $this->actingAs($secondUser)->post(
        '/api/v1/ai/chat',
        ['message' => 'mô hình   prep là gì'],
        ['Accept' => 'text/event-stream'],
    );

    $secondResponse->assertOk();
    $secondBody = $secondResponse->streamedContent();

    expect($secondBody)
        ->toContain('"type":"sources"')
        ->toContain('"type":"done"')
        ->not->toContain('Nguyễn Văn A');

    expect(cacheTestStreamedText($secondBody))->toBe('Theo tài liệu [1], mô hình PREP gồm 4 bước.');

    SoftSkillCoach::assertPromptedTimes(1);
    expect(AiUsageLog::query()->where('component', 'preflight')->count())->toBe(1)
        ->and(AiUsageLog::query()->where('component', 'chat_response_cache')->count())->toBe(1)
        ->and(AiUsageLog::query()->where('component', 'chat_response_cache')->firstOrFail()->provider)->toBe('cache')
        ->and((float) AiUsageLog::query()->where('component', 'chat_response_cache')->firstOrFail()->estimated_cost_usd)->toBe(0.0)
        ->and(Conversation::query()->count())->toBe(2)
        ->and(AiMessageSource::query()->count())->toBe(2);

    $this->assertDatabaseCount('agent_conversation_messages', 4);
});

it('bypasses cache for personalized questions and keeps learner context', function () {
    $user = User::factory()->create(['name' => 'Phạm Minh C']);
    SoftSkillCoach::fake(['Phản hồi một', 'Phản hồi hai']);

    foreach (range(1, 2) as $ignored) {
        $response = $this->actingAs($user)->post(
            '/api/v1/ai/chat',
            ['message' => 'Tiến độ học tập của tôi thế nào?'],
            ['Accept' => 'text/event-stream'],
        );

        $response->assertOk();
        expect(cacheTestStreamedText($response->streamedContent()))->not->toBe('');
    }

    SoftSkillCoach::assertPromptedTimes(2);
    SoftSkillCoach::assertPrompted(fn ($prompt): bool => $prompt->agent instanceof SoftSkillCoach
        && str_contains($prompt->agent->userContext, 'Phạm Minh C'));

    expect(AiUsageLog::query()->where('component', 'chat_response_cache')->count())->toBe(0)
        ->and(Conversation::query()->count())->toBe(2);
});

it('does not use the shared cache for follow-up messages in an existing conversation', function () {
    $user = User::factory()->create();
    SoftSkillCoach::fake(['Đáp án đầu tiên', 'Đáp án thứ hai']);

    $first = $this->actingAs($user)->post(
        '/api/v1/ai/chat',
        ['message' => 'Mô hình PREP là gì?'],
        ['Accept' => 'text/event-stream'],
    );
    $first->assertOk();

    preg_match('/"type":"meta","conversation_id":"([^"]+)"/', $first->streamedContent(), $matches);
    $conversationId = $matches[1] ?? null;
    expect($conversationId)->toBeString()->not->toBeEmpty();

    $second = $this->actingAs($user)->post(
        '/api/v1/ai/chat',
        ['message' => 'Mô hình PREP là gì?', 'conversation_id' => $conversationId],
        ['Accept' => 'text/event-stream'],
    );
    $second->assertOk();

    expect(cacheTestStreamedText($second->streamedContent()))
        ->toContain('Đáp án thứ hai')
        ->not->toContain('Đáp án đầu tiên');

    SoftSkillCoach::assertPromptedTimes(2);
    expect(AiUsageLog::query()->where('component', 'chat_response_cache')->count())->toBe(0);
});

it('can disable response caching through configuration', function () {
    config(['ai.chat.response_cache.enabled' => false]);

    $user = User::factory()->create();
    SoftSkillCoach::fake(['Phản hồi một', 'Phản hồi hai']);

    foreach (range(1, 2) as $ignored) {
        $response = $this->actingAs($user)->post(
            '/api/v1/ai/chat',
            ['message' => 'Mô hình PREP là gì?'],
            ['Accept' => 'text/event-stream'],
        );

        $response->assertOk();
        expect(cacheTestStreamedText($response->streamedContent()))->not->toBe('');
    }

    SoftSkillCoach::assertPromptedTimes(2);
    expect(AiUsageLog::query()->where('component', 'chat_response_cache')->count())->toBe(0);
});

it('normalizes repeated questions and scopes cache keys by page context and model', function () {
    $cache = app(ChatResponseCache::class);

    expect($cache->normalize('  Mô hình   PREP là gì??  '))->toBe('mô hình prep là gì')
        ->and($cache->key('Mô hình PREP là gì?', '/courses/a'))->toBe($cache->key('mô hình   prep là gì', '/courses/a'))
        ->and($cache->key('Mô hình PREP là gì?', '/courses/a'))->not->toBe($cache->key('Mô hình PREP là gì?', '/courses/b'))
        ->and($cache->isCacheable('Mô hình PREP là gì?', null))->toBeTrue()
        ->and($cache->isCacheable('Mô hình PREP là gì?', 'conv-1'))->toBeFalse()
        ->and($cache->isCacheable('Tiến độ học tập của tôi', null))->toBeFalse()
        ->and($cache->isCacheable('Mô hình PREP là gì?', null, true))->toBeFalse();
});
