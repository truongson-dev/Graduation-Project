<?php

use App\Models\DebateSession;
use App\Models\DebateTopic;
use App\Models\DebateTurn;
use App\Models\User;
use App\Support\DebateScript;
use Illuminate\Support\Carbon;
use Laravel\Ai\Classification;
use Laravel\Ai\Responses\Data\BooleanAnswer;
use Laravel\Ai\Responses\Data\ChoiceAnswer;

beforeEach(function () {
    config([
        'ai.providers.gemini.key' => 'test-key',
        'ai.providers.gemini-decisions.key' => null,
        'ai.preflight.enabled' => true,
        'ai.debate.enabled' => true,
        'ai.debate.fallback_model' => 'gemini-3.5-flash-lite',
    ]);

    Classification::fake(fn () => [
        'is_debatable' => new BooleanAnswer(0.97),
        'is_safe' => new BooleanAnswer(0.97),
        'language' => new ChoiceAnswer('vi', ['vi' => 0.98, 'en' => 0.01, 'other' => 0.01], 0.98),
        'is_prompt_injection' => new BooleanAnswer(0.02),
        'is_spam_or_nonsense' => new BooleanAnswer(0.02),
        'is_severe_abuse' => new BooleanAnswer(0.02),
        'is_mild_incivility' => new BooleanAnswer(0.02),
    ]);

    $this->user = User::factory()->create();

    $this->makeTopic = fn (array $overrides = []): DebateTopic => DebateTopic::factory()->create(array_merge([
        'title' => 'Học sinh nên được phép sử dụng AI trong lớp học.',
        'language' => 'vi',
        'category' => 'education',
        'difficulty' => 'medium',
        'is_active' => true,
    ], $overrides));
});

it('requires authentication for debate session endpoints', function () {
    $this->getJson('/api/v1/debate/sessions')->assertUnauthorized();
    $this->postJson('/api/v1/debate/sessions', [])->assertUnauthorized();
    $this->getJson('/api/v1/debate/sessions/00000000-0000-0000-0000-000000000000')->assertUnauthorized();
});

it('validates the session creation payload', function () {
    $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['topic_id', 'language', 'side']);

    $topic = ($this->makeTopic)();

    $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $topic->id,
            'topic_text' => 'Học sinh nên được nghỉ học vào thứ Bảy.',
            'language' => 'vi',
            'side' => 'pro',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['topic_id']);

    $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $topic->id,
            'language' => 'fr',
            'side' => 'neutral',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['language', 'side']);

    $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_text' => 'Ngắn',
            'language' => 'vi',
            'side' => 'pro',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['topic_text']);
});

it('creates a session from the topic bank with six turns in the script order', function (string $side, array $expectedSpeakers) {
    $this->travelTo(Carbon::parse('2026-12-28 09:00:00'));

    $topic = ($this->makeTopic)([
        'title' => 'Học sinh nên được phép sử dụng AI trong lớp học.',
        'language' => 'vi',
    ]);

    $response = $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $topic->id,
            'language' => 'vi',
            'side' => $side,
        ])
        ->assertCreated()
        ->assertJsonPath('data.status', 'preparing')
        ->assertJsonPath('data.current_turn_index', 0)
        ->assertJsonPath('data.topic_id', $topic->id)
        ->assertJsonPath('data.topic_text', $topic->title)
        ->assertJsonPath('data.topic_source', 'bank')
        ->assertJsonPath('data.language', 'vi')
        ->assertJsonPath('data.learner_side', $side)
        ->assertJsonPath('data.input_mode', 'text')
        ->assertJsonCount(6, 'data.turns');

    $session = DebateSession::query()->with('turns')->findOrFail($response->json('data.id'));

    expect($session->prep_ends_at?->equalTo(now()->addSeconds(60)))->toBeTrue()
        ->and($session->started_at)->toBeNull()
        ->and($session->last_activity_at?->equalTo(now()))->toBeTrue();

    $turns = $session->turns->sortBy('turn_index')->values();

    foreach (DebateScript::turns() as $index => $definition) {
        $turn = $turns[$index];

        expect($turn->turn_index)->toBe($definition['index'])
            ->and($turn->phase)->toBe($definition['phase'])
            ->and($turn->side)->toBe($definition['side'])
            ->and($turn->speaker)->toBe($expectedSpeakers[$index])
            ->and($turn->status)->toBe('pending')
            ->and($turn->content)->toBeNull()
            ->and($turn->started_at)->toBeNull()
            ->and($turn->deadline_at)->toBeNull();
    }
})->with([
    'pro' => ['pro', ['learner', 'ai', 'learner', 'ai', 'learner', 'ai']],
    'con' => ['con', ['ai', 'learner', 'ai', 'learner', 'ai', 'learner']],
]);

it('rejects inactive, deleted, or wrong-language bank topics', function () {
    $inactive = ($this->makeTopic)(['is_active' => false]);

    $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $inactive->id,
            'language' => 'vi',
            'side' => 'pro',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['topic_id']);

    $deleted = ($this->makeTopic)();
    $deleted->delete();

    $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $deleted->id,
            'language' => 'vi',
            'side' => 'pro',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['topic_id']);

    $viTopic = ($this->makeTopic)();

    $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $viTopic->id,
            'language' => 'en',
            'side' => 'pro',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['topic_id']);
});

it('creates a session from a moderated custom topic without adding it to the bank', function () {
    $response = $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_text' => '  Học sinh nên được nghỉ học vào thứ Bảy.  ',
            'language' => 'vi',
            'side' => 'pro',
        ])
        ->assertCreated()
        ->assertJsonPath('data.topic_source', 'custom')
        ->assertJsonPath('data.topic_id', null)
        ->assertJsonPath('data.topic_text', 'Học sinh nên được nghỉ học vào thứ Bảy.')
        ->assertJsonCount(6, 'data.turns');

    expect(DebateTopic::query()->count())->toBe(0);

    Classification::assertClassified(fn ($prompt): bool => $prompt->contains('Học sinh nên được nghỉ học vào thứ Bảy.'));

    $this->assertDatabaseHas('debate_sessions', [
        'id' => $response->json('data.id'),
        'topic_source' => 'custom',
        'topic_id' => null,
    ]);
});

it('returns 503 fail-closed when custom topic moderation is unavailable', function () {
    config(['ai.preflight.enabled' => false]);

    $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_text' => 'Học sinh nên được nghỉ học vào thứ Bảy.',
            'language' => 'vi',
            'side' => 'pro',
        ])
        ->assertStatus(503)
        ->assertJsonPath('message', 'Tạm thời chưa thể kiểm duyệt chủ đề tự nhập, vui lòng chọn chủ đề có sẵn.');

    $this->assertDatabaseCount('debate_sessions', 0);
});

it('requires an AI provider to be configured for custom topics but not bank topics', function () {
    config(['ai.providers.gemini.key' => null]);

    $topic = ($this->makeTopic)();

    $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $topic->id,
            'language' => 'vi',
            'side' => 'pro',
        ])
        ->assertCreated();

    $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_text' => 'Học sinh nên được nghỉ học vào thứ Bảy.',
            'language' => 'vi',
            'side' => 'pro',
        ])
        ->assertStatus(503)
        ->assertJsonPath('message', 'Trợ lý AI chưa được cấu hình. Vui lòng liên hệ quản trị viên.');
});

it('allows only one open session per learner', function () {
    $topic = ($this->makeTopic)();

    $first = $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $topic->id,
            'language' => 'vi',
            'side' => 'pro',
        ])
        ->assertCreated();

    $sessionId = $first->json('data.id');

    $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $topic->id,
            'language' => 'vi',
            'side' => 'pro',
        ])
        ->assertStatus(409)
        ->assertJsonPath('active_session_id', $sessionId)
        ->assertJsonPath('status', 'preparing');

    expect(DebateSession::query()->where('user_id', $this->user->id)->count())->toBe(1);

    $this->actingAs($this->user)
        ->postJson("/api/v1/debate/sessions/{$sessionId}/cancel")
        ->assertOk()
        ->assertJsonPath('data.status', 'cancelled');

    $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $topic->id,
            'language' => 'vi',
            'side' => 'con',
        ])
        ->assertCreated();
});

it('auto-cancels a stale open session before creating a new one', function () {
    $stale = DebateSession::factory()->create([
        'user_id' => $this->user->id,
        'status' => 'in_progress',
        'current_turn_index' => 1,
        'last_activity_at' => now()->subMinutes(31),
    ]);

    $topic = ($this->makeTopic)();

    $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $topic->id,
            'language' => 'vi',
            'side' => 'pro',
        ])
        ->assertCreated();

    expect($stale->fresh()->status)->toBe('cancelled')
        ->and($stale->fresh()->error_message)->not->toBeNull();
});

it('enforces the daily session creation limit', function () {
    DebateSession::factory()->count(15)->create([
        'user_id' => $this->user->id,
        'status' => 'completed',
    ]);

    $topic = ($this->makeTopic)();

    $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $topic->id,
            'language' => 'vi',
            'side' => 'pro',
        ])
        ->assertStatus(429);

    expect(DebateSession::query()->where('user_id', $this->user->id)->count())->toBe(15);
});

it('starts a session once, activates the first turn timer only for a learner turn, and is idempotent', function () {
    $this->travelTo(Carbon::parse('2026-12-28 09:00:00'));

    $proTopic = ($this->makeTopic)();

    $proResponse = $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $proTopic->id,
            'language' => 'vi',
            'side' => 'pro',
        ])
        ->assertCreated();

    $proId = $proResponse->json('data.id');

    $this->travelTo(Carbon::parse('2026-12-28 09:00:20'));

    $this->actingAs($this->user)
        ->postJson("/api/v1/debate/sessions/{$proId}/start")
        ->assertOk()
        ->assertJsonPath('data.status', 'in_progress')
        ->assertJsonPath('data.current_turn_index', 1);

    $proSession = DebateSession::query()->with('turns')->findOrFail($proId);
    $turnOne = $proSession->turns->firstWhere('turn_index', 1);

    expect($proSession->started_at?->equalTo(Carbon::parse('2026-12-28 09:00:20')))->toBeTrue()
        ->and($turnOne->started_at?->equalTo(Carbon::parse('2026-12-28 09:00:20')))->toBeTrue()
        ->and($turnOne->deadline_at?->equalTo(Carbon::parse('2026-12-28 09:03:20')))->toBeTrue()
        ->and($turnOne->speaker)->toBe('learner');

    $this->travelTo(Carbon::parse('2026-12-28 09:00:30'));

    $this->actingAs($this->user)
        ->postJson("/api/v1/debate/sessions/{$proId}/start")
        ->assertOk();

    expect($turnOne->fresh()->deadline_at?->equalTo(Carbon::parse('2026-12-28 09:03:20')))->toBeTrue();

    $conUser = User::factory()->create();
    $conTopic = ($this->makeTopic)();

    $conResponse = $this->actingAs($conUser)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $conTopic->id,
            'language' => 'vi',
            'side' => 'con',
        ])
        ->assertCreated();

    $conId = $conResponse->json('data.id');

    $this->actingAs($conUser)
        ->postJson("/api/v1/debate/sessions/{$conId}/start")
        ->assertOk()
        ->assertJsonPath('data.status', 'in_progress')
        ->assertJsonPath('data.current_turn_index', 1);

    $conTurnOne = DebateSession::query()->with('turns')->findOrFail($conId)->turns->firstWhere('turn_index', 1);

    expect($conTurnOne->speaker)->toBe('ai')
        ->and($conTurnOne->started_at)->toBeNull()
        ->and($conTurnOne->deadline_at)->toBeNull();
});

it('does not mutate state on GET after prep ends but auto-starts on the next action', function () {
    $this->travelTo(Carbon::parse('2026-12-28 09:00:00'));

    $topic = ($this->makeTopic)();

    $response = $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $topic->id,
            'language' => 'vi',
            'side' => 'pro',
        ])
        ->assertCreated();

    $sessionId = $response->json('data.id');

    $this->travelTo(Carbon::parse('2026-12-28 09:01:05'));

    $this->actingAs($this->user)
        ->getJson("/api/v1/debate/sessions/{$sessionId}")
        ->assertOk()
        ->assertJsonPath('data.status', 'preparing')
        ->assertJsonPath('data.current_turn_index', 0);

    expect(DebateSession::query()->findOrFail($sessionId)->status)->toBe('preparing');

    $this->actingAs($this->user)
        ->postJson("/api/v1/debate/sessions/{$sessionId}/turns", [
            'content' => str_repeat('Lập luận của tôi rõ ràng và có ví dụ cụ thể. ', 3),
        ])
        ->assertOk()
        ->assertJsonPath('data.status', 'in_progress')
        ->assertJsonPath('data.current_turn_index', 2);

    $session = DebateSession::query()->with('turns')->findOrFail($sessionId);
    $turnOne = $session->turns->firstWhere('turn_index', 1);

    expect($session->started_at?->equalTo(Carbon::parse('2026-12-28 09:01:05')))->toBeTrue()
        ->and($turnOne->status)->toBe('completed');
});

it('rejects submitting a learner turn while prep is still running', function () {
    $this->travelTo(Carbon::parse('2026-12-28 09:00:00'));

    $topic = ($this->makeTopic)();

    $sessionId = $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $topic->id,
            'language' => 'vi',
            'side' => 'pro',
        ])
        ->assertCreated()
        ->json('data.id');

    $this->actingAs($this->user)
        ->postJson("/api/v1/debate/sessions/{$sessionId}/turns", [
            'content' => str_repeat('Lập luận của tôi rõ ràng và có ví dụ cụ thể. ', 3),
        ])
        ->assertStatus(409)
        ->assertJsonPath('status', 'preparing');
});

it('cancels open sessions and rejects cancelling finished ones', function () {
    $topic = ($this->makeTopic)();

    $sessionId = $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $topic->id,
            'language' => 'vi',
            'side' => 'pro',
        ])
        ->assertCreated()
        ->json('data.id');

    $this->actingAs($this->user)
        ->postJson("/api/v1/debate/sessions/{$sessionId}/cancel")
        ->assertOk()
        ->assertJsonPath('data.status', 'cancelled');

    expect(DebateSession::query()->findOrFail($sessionId)->status)->toBe('cancelled');

    $completed = DebateSession::factory()->create([
        'user_id' => $this->user->id,
        'status' => 'completed',
    ]);

    $this->actingAs($this->user)
        ->postJson("/api/v1/debate/sessions/{$completed->id}/cancel")
        ->assertStatus(409)
        ->assertJsonPath('status', 'completed');

    expect($completed->fresh()->status)->toBe('completed');
});

it('deletes only terminal sessions and cascades turns', function () {
    $this->travelTo(Carbon::parse('2026-12-28 09:00:00'));

    $open = DebateSession::factory()->create([
        'user_id' => $this->user->id,
        'status' => 'preparing',
        'last_activity_at' => now(),
    ]);

    $this->actingAs($this->user)
        ->deleteJson("/api/v1/debate/sessions/{$open->id}")
        ->assertStatus(409)
        ->assertJsonPath('status', 'preparing');

    $this->assertDatabaseHas('debate_sessions', ['id' => $open->id]);

    $this->actingAs($this->user)
        ->postJson("/api/v1/debate/sessions/{$open->id}/cancel")
        ->assertOk();

    $topic = ($this->makeTopic)();

    $sessionId = $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $topic->id,
            'language' => 'vi',
            'side' => 'pro',
        ])
        ->assertCreated()
        ->json('data.id');

    $this->actingAs($this->user)->postJson("/api/v1/debate/sessions/{$sessionId}/cancel")->assertOk();

    $this->actingAs($this->user)
        ->deleteJson("/api/v1/debate/sessions/{$sessionId}")
        ->assertOk()
        ->assertJsonPath('message', 'Đã xóa phiên tranh biện.');

    $this->assertDatabaseMissing('debate_sessions', ['id' => $sessionId]);
    $this->assertDatabaseCount('debate_turns', 0);

    $completed = DebateSession::factory()->create([
        'user_id' => $this->user->id,
        'status' => 'completed',
    ]);

    $this->actingAs($this->user)
        ->deleteJson("/api/v1/debate/sessions/{$completed->id}")
        ->assertOk();
});

it('scopes every session endpoint to the owner', function () {
    $owner = User::factory()->create();
    $session = DebateSession::factory()->create([
        'user_id' => $owner->id,
        'status' => 'in_progress',
        'current_turn_index' => 1,
        'learner_side' => 'pro',
        'started_at' => now(),
        'last_activity_at' => now(),
    ]);

    DebateTurn::create([
        'debate_session_id' => $session->id,
        'turn_index' => 1,
        'phase' => 'opening',
        'side' => 'pro',
        'speaker' => 'learner',
        'status' => 'pending',
    ]);

    $intruder = $this->user;

    $this->actingAs($intruder)->getJson("/api/v1/debate/sessions/{$session->id}")->assertNotFound();
    $this->actingAs($intruder)->postJson("/api/v1/debate/sessions/{$session->id}/start")->assertNotFound();
    $this->actingAs($intruder)->postJson("/api/v1/debate/sessions/{$session->id}/cancel")->assertNotFound();
    $this->actingAs($intruder)->postJson("/api/v1/debate/sessions/{$session->id}/turns", ['content' => 'Nội dung thử nghiệm dài hơn tám mươi ký tự để kiểm tra quyền truy cập phiên tranh biện của người khác.'])->assertNotFound();
    $this->actingAs($intruder)->postJson("/api/v1/debate/sessions/{$session->id}/turns/skip")->assertNotFound();
    $this->actingAs($intruder)->post("/api/v1/debate/sessions/{$session->id}/turns/stream", [], ['Accept' => 'text/event-stream'])->assertNotFound();
    $this->actingAs($intruder)->deleteJson("/api/v1/debate/sessions/{$session->id}")->assertNotFound();
});

it('lists only the learner sessions with status and language filters', function () {
    $completedEn = DebateSession::factory()->create([
        'user_id' => $this->user->id,
        'status' => 'completed',
        'language' => 'en',
    ]);

    $completedVi = DebateSession::factory()->create([
        'user_id' => $this->user->id,
        'status' => 'completed',
        'language' => 'vi',
    ]);

    $cancelledVi = DebateSession::factory()->create([
        'user_id' => $this->user->id,
        'status' => 'cancelled',
        'language' => 'vi',
    ]);

    DebateSession::factory()->create([
        'user_id' => User::factory()->create()->id,
        'status' => 'completed',
        'language' => 'vi',
    ]);

    $this->actingAs($this->user)
        ->getJson('/api/v1/debate/sessions')
        ->assertOk()
        ->assertJsonPath('meta.total', 3)
        ->assertJsonCount(3, 'data');

    $this->actingAs($this->user)
        ->getJson('/api/v1/debate/sessions?status=completed&language=en')
        ->assertOk()
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.id', $completedEn->id);

    $this->actingAs($this->user)
        ->getJson('/api/v1/debate/sessions?status=cancelled')
        ->assertOk()
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.id', $cancelledVi->id);

    $this->actingAs($this->user)
        ->getJson('/api/v1/debate/sessions?per_page=2')
        ->assertOk()
        ->assertJsonCount(2, 'data')
        ->assertJsonPath('meta.total', 3)
        ->assertJsonPath('meta.last_page', 2);

    expect($completedVi->id)->not->toBe($cancelledVi->id);
});

it('rate limits session creation per user', function () {
    $payload = [
        'language' => 'vi',
        'side' => 'pro',
    ];

    for ($i = 0; $i < 5; $i++) {
        $this->actingAs($this->user)
            ->postJson('/api/v1/debate/sessions', $payload)
            ->assertUnprocessable();
    }

    $this->actingAs($this->user)
        ->postJson('/api/v1/debate/sessions', $payload)
        ->assertStatus(429);
});
