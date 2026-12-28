<?php

use App\Ai\Agents\DebateOpponent;
use App\Jobs\EvaluateDebateSessionJob;
use App\Models\AiUsageLog;
use App\Models\DebateSession;
use App\Models\DebateTopic;
use App\Models\User;
use App\Support\DebateScript;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Queue;
use Laravel\Ai\Classification;
use Laravel\Ai\Exceptions\StreamErrorException;
use Laravel\Ai\Responses\Data\BooleanAnswer;
use Laravel\Ai\Responses\Data\ChoiceAnswer;

function debateSseFrames(string $body): array
{
    $frames = [];

    foreach (preg_split('/\n\n/', trim($body)) as $chunk) {
        if (! is_string($chunk) || ! str_starts_with($chunk, 'data: ')) {
            continue;
        }

        $decoded = json_decode(substr($chunk, 6), true);

        if (is_array($decoded)) {
            $frames[] = $decoded;
        }
    }

    return $frames;
}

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

    $this->createSession = function (string $side = 'pro', string $language = 'vi', bool $start = true): DebateSession {
        $topic = DebateTopic::factory()->create([
            'title' => $language === 'en'
                ? 'Students should learn programming in primary school.'
                : 'Học sinh nên được học lập trình từ tiểu học.',
            'language' => $language,
        ]);

        $response = $this->actingAs($this->user)
            ->postJson('/api/v1/debate/sessions', [
                'topic_id' => $topic->id,
                'language' => $language,
                'side' => $side,
            ])
            ->assertCreated();

        $sessionId = $response->json('data.id');

        if ($start) {
            $this->actingAs($this->user)
                ->postJson("/api/v1/debate/sessions/{$sessionId}/start")
                ->assertOk();
        }

        return DebateSession::query()->with('turns')->findOrFail($sessionId);
    };

    $this->submitTurn = fn (string $sessionId, string $content) => $this->actingAs($this->user)
        ->postJson("/api/v1/debate/sessions/{$sessionId}/turns", ['content' => $content]);

    $this->streamTurn = fn (string $sessionId) => $this->actingAs($this->user)
        ->post("/api/v1/debate/sessions/{$sessionId}/turns/stream", [], ['Accept' => 'text/event-stream']);
});

it('plays a complete six-turn debate for either side in Vietnamese and English', function (string $side, string $language) {
    Queue::fake();

    $session = ($this->createSession)($side, $language);
    $aiReply = $language === 'en'
        ? 'This is a clear AI opponent response with a strong reason and a concrete everyday example.'
        : 'Đây là phản hồi rõ ràng của đối thủ AI với lý lẽ và ví dụ cụ thể trong đời sống.';
    $learnerReply = $language === 'en'
        ? str_repeat('My argument is clear, logical, and supported by a concrete everyday example. ', 3)
        : str_repeat('Lập luận của tôi rõ ràng, có lý lẽ và ví dụ cụ thể trong đời sống. ', 3);
    $learnerReply = trim($learnerReply);

    DebateOpponent::fake([$aiReply, $aiReply, $aiReply]);

    foreach (DebateScript::turns() as $definition) {
        $session->refresh()->load('turns');
        $current = $session->turns->firstWhere('turn_index', $session->current_turn_index);

        expect($current)->not->toBeNull()
            ->and($current->turn_index)->toBe($definition['index'])
            ->and($current->phase)->toBe($definition['phase'])
            ->and($current->side)->toBe($definition['side'])
            ->and($current->speaker)->toBe(DebateScript::speakerFor($definition['index'], $side));

        if ($current->speaker === 'learner') {
            $response = ($this->submitTurn)($session->id, $learnerReply)->assertOk();
            $expectedStatus = $definition['index'] === 6 ? 'judging' : 'in_progress';
            $response->assertJsonPath('data.status', $expectedStatus);

            $saved = $current->fresh();
            expect($saved->status)->toBe('completed')
                ->and($saved->content)->toBe($learnerReply);
        } else {
            $response = ($this->streamTurn)($session->id)->assertOk();
            $body = $response->streamedContent();

            expect($body)
                ->toContain('"type":"meta"')
                ->toContain('"type":"text_delta"')
                ->toContain('"type":"done"');

            $saved = $current->fresh();
            expect($saved->status)->toBe('completed')
                ->and($saved->content)->toBe($aiReply)
                ->and($saved->model)->not->toBeNull();

            $frames = debateSseFrames($body);
            $done = collect($frames)->last(fn (array $frame): bool => ($frame['type'] ?? null) === 'done');
            $expectedStatus = $definition['index'] === 6 ? 'judging' : 'in_progress';
            $expectedNextActor = $definition['index'] === 6 ? 'judging' : 'learner';

            expect($done)->not->toBeNull()
                ->and($done['session_status'])->toBe($expectedStatus)
                ->and($done['next_actor'])->toBe($expectedNextActor)
                ->and($done['turn']['turn_index'])->toBe($definition['index'])
                ->and($done['turn']['status'])->toBe('completed');
        }
    }

    $session->refresh()->load('turns');

    expect($session->status)->toBe('judging')
        ->and($session->judging_started_at)->not->toBeNull()
        ->and($session->turns->where('status', 'completed'))->toHaveCount(6);

    Queue::assertPushed(EvaluateDebateSessionJob::class, fn (EvaluateDebateSessionJob $job): bool => $job->sessionId === $session->id);
})->with([
    'pro vi' => ['pro', 'vi'],
    'pro en' => ['pro', 'en'],
    'con vi' => ['con', 'vi'],
    'con en' => ['con', 'en'],
]);

it('starts the learner timer only after the previous AI turn is saved', function () {
    $this->travelTo(Carbon::parse('2026-12-28 09:00:00'));

    Queue::fake();
    $session = ($this->createSession)('pro', 'vi');

    $this->travelTo(Carbon::parse('2026-12-28 09:00:10'));
    ($this->submitTurn)($session->id, str_repeat('Lập luận rõ ràng với ví dụ cụ thể. ', 3))->assertOk();

    $session->refresh()->load('turns');
    $turnOne = $session->turns->firstWhere('turn_index', 1);
    $turnTwo = $session->turns->firstWhere('turn_index', 2);
    $turnThree = $session->turns->firstWhere('turn_index', 3);

    expect($turnOne->status)->toBe('completed')
        ->and($turnOne->duration_seconds)->toBe(10)
        ->and($turnTwo->speaker)->toBe('ai')
        ->and($turnTwo->status)->toBe('pending')
        ->and($turnTwo->deadline_at)->toBeNull()
        ->and($turnThree->speaker)->toBe('learner')
        ->and($turnThree->status)->toBe('pending')
        ->and($turnThree->started_at)->toBeNull()
        ->and($turnThree->deadline_at)->toBeNull();

    $this->travelTo(Carbon::parse('2026-12-28 09:00:30'));
    DebateOpponent::fake(['Phản hồi của AI cho lượt thứ hai.']);

    $response = ($this->streamTurn)($session->id)->assertOk();
    $body = $response->streamedContent();
    $frames = debateSseFrames($body);
    $done = collect($frames)->last(fn (array $frame): bool => ($frame['type'] ?? null) === 'done');

    expect($done['next_actor'])->toBe('learner')
        ->and($done['session_status'])->toBe('in_progress');

    $session->refresh()->load('turns');
    $turnThree = $session->turns->firstWhere('turn_index', 3);

    expect($session->current_turn_index)->toBe(3)
        ->and($turnThree->started_at?->equalTo(Carbon::parse('2026-12-28 09:00:30')))->toBeTrue()
        ->and($turnThree->deadline_at?->equalTo(Carbon::parse('2026-12-28 09:03:30')))->toBeTrue();
});

it('enforces actor, turn, and state conflicts without duplicating submissions', function () {
    Queue::fake();
    $session = ($this->createSession)('pro', 'vi');

    ($this->streamTurn)($session->id)
        ->assertStatus(409)
        ->assertJsonPath('status', 'in_progress')
        ->assertJsonPath('current_turn_index', 1)
        ->assertJsonPath('current_speaker', 'learner');

    $content = trim(str_repeat('Lập luận rõ ràng với ví dụ cụ thể. ', 3));
    ($this->submitTurn)($session->id, $content)->assertOk();

    ($this->submitTurn)($session->id, $content)
        ->assertStatus(409)
        ->assertJsonPath('current_turn_index', 2)
        ->assertJsonPath('current_speaker', 'ai');

    $this->actingAs($this->user)
        ->postJson("/api/v1/debate/sessions/{$session->id}/turns/skip")
        ->assertStatus(409)
        ->assertJsonPath('current_speaker', 'ai');

    $session->refresh()->load('turns');
    $turnOne = $session->turns->firstWhere('turn_index', 1);
    $turnTwo = $session->turns->firstWhere('turn_index', 2);

    expect($turnOne->status)->toBe('completed')
        ->and($turnOne->content)->toBe($content)
        ->and($turnTwo->status)->toBe('pending');

    $turnTwo->update(['status' => 'generating', 'started_at' => now()]);

    ($this->streamTurn)($session->id)
        ->assertStatus(409)
        ->assertJsonPath('current_turn_index', 2)
        ->assertJsonPath('current_speaker', 'ai');

    expect($turnTwo->fresh()->status)->toBe('generating');
});

it('skips learner turns and dispatches judging after the last turn for either side', function (string $side) {
    Queue::fake();

    $session = ($this->createSession)($side, 'vi');
    $aiReply = 'Phản hồi của AI sau khi người học bỏ trống lượt.';
    DebateOpponent::fake([$aiReply, $aiReply, $aiReply]);

    foreach (DebateScript::turns() as $definition) {
        $session->refresh()->load('turns');
        $current = $session->turns->firstWhere('turn_index', $session->current_turn_index);

        if ($current->speaker === 'learner') {
            $response = $this->actingAs($this->user)
                ->postJson("/api/v1/debate/sessions/{$session->id}/turns/skip")
                ->assertOk();

            $expectedStatus = $definition['index'] === 6 ? 'judging' : 'in_progress';
            $response->assertJsonPath('data.status', $expectedStatus);

            expect($current->fresh()->status)->toBe('skipped')
                ->and($current->fresh()->content)->toBeNull();
        } else {
            $response = ($this->streamTurn)($session->id)->assertOk();
            expect($response->streamedContent())->toContain('"type":"done"');
            expect($current->fresh()->status)->toBe('completed');
        }
    }

    $session->refresh()->load('turns');

    expect($session->status)->toBe('judging')
        ->and($session->turns->where('speaker', 'learner')->where('status', 'skipped'))->toHaveCount(3)
        ->and($session->turns->where('speaker', 'ai')->where('status', 'completed'))->toHaveCount(3);

    Queue::assertPushed(EvaluateDebateSessionJob::class, fn (EvaluateDebateSessionJob $job): bool => $job->sessionId === $session->id);
})->with([
    'pro' => ['pro'],
    'con' => ['con'],
]);

it('accepts late submissions within thirty minutes as overtime and marks skipped overtime turns', function () {
    $this->travelTo(Carbon::parse('2026-12-28 09:00:00'));

    $session = ($this->createSession)('pro', 'vi');

    $this->travelTo(Carbon::parse('2026-12-28 09:03:05'));
    ($this->submitTurn)($session->id, str_repeat('Lập luận nộp muộn nhưng vẫn trong thời gian cho phép. ', 3))->assertOk();

    $turnOne = $session->fresh()->turns()->where('turn_index', 1)->firstOrFail();

    expect($turnOne->status)->toBe('completed')
        ->and($turnOne->was_overtime)->toBeTrue()
        ->and($turnOne->duration_seconds)->toBe(185);

    $otherUser = User::factory()->create();
    $otherTopic = DebateTopic::factory()->create(['language' => 'vi']);
    $otherSession = $this->actingAs($otherUser)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $otherTopic->id,
            'language' => 'vi',
            'side' => 'pro',
        ])
        ->assertCreated()
        ->json('data.id');
    $this->actingAs($otherUser)->postJson("/api/v1/debate/sessions/{$otherSession}/start")->assertOk();

    $this->travelTo(Carbon::parse('2026-12-28 09:06:06'));

    $this->actingAs($otherUser)
        ->postJson("/api/v1/debate/sessions/{$otherSession}/turns/skip")
        ->assertOk();

    $skippedTurn = DebateSession::query()->with('turns')->findOrFail($otherSession)->turns->firstWhere('turn_index', 1);

    expect($skippedTurn->status)->toBe('skipped')
        ->and($skippedTurn->was_overtime)->toBeTrue();
});

it('cancels stale sessions only on actions and never on GET', function () {
    $this->travelTo(Carbon::parse('2026-12-28 09:00:00'));

    $proSession = ($this->createSession)('pro', 'vi');

    $conUser = User::factory()->create();
    $conTopic = DebateTopic::factory()->create(['language' => 'vi']);
    $conId = $this->actingAs($conUser)
        ->postJson('/api/v1/debate/sessions', [
            'topic_id' => $conTopic->id,
            'language' => 'vi',
            'side' => 'con',
        ])
        ->assertCreated()
        ->json('data.id');
    $this->actingAs($conUser)->postJson("/api/v1/debate/sessions/{$conId}/start")->assertOk();

    $this->travelTo(Carbon::parse('2026-12-28 09:31:00'));

    $this->actingAs($this->user)
        ->getJson("/api/v1/debate/sessions/{$proSession->id}")
        ->assertOk()
        ->assertJsonPath('data.status', 'in_progress')
        ->assertJsonPath('data.current_turn_index', 1);

    expect($proSession->fresh()->status)->toBe('in_progress');

    ($this->submitTurn)($proSession->id, str_repeat('Lập luận sau ba mươi mốt phút không hoạt động. ', 3))
        ->assertStatus(409)
        ->assertJsonPath('status', 'cancelled');

    expect($proSession->fresh()->status)->toBe('cancelled')
        ->and($proSession->fresh()->error_message)->not->toBeNull()
        ->and($proSession->fresh()->turns()->where('turn_index', 1)->firstOrFail()->status)->toBe('pending');

    $this->actingAs($conUser)
        ->post("/api/v1/debate/sessions/{$conId}/turns/stream", [], ['Accept' => 'text/event-stream'])
        ->assertStatus(409)
        ->assertJsonPath('status', 'cancelled');

    expect(DebateSession::query()->findOrFail($conId)->status)->toBe('cancelled');
});

it('streams an opponent turn after prep elapsed on a con session and starts the next learner timer', function () {
    $this->travelTo(Carbon::parse('2026-12-28 09:00:00'));

    $session = ($this->createSession)('con', 'vi', start: false);

    ($this->streamTurn)($session->id)
        ->assertStatus(409)
        ->assertJsonPath('status', 'preparing');

    $this->travelTo(Carbon::parse('2026-12-28 09:01:01'));
    DebateOpponent::fake(['Lập luận mở bài của đối thủ AI.']);

    $response = ($this->streamTurn)($session->id)->assertOk();

    expect($response->streamedContent())->toContain('"type":"done"');

    $session->refresh()->load('turns');
    $turnOne = $session->turns->firstWhere('turn_index', 1);
    $turnTwo = $session->turns->firstWhere('turn_index', 2);

    expect($session->status)->toBe('in_progress')
        ->and($session->started_at?->equalTo(Carbon::parse('2026-12-28 09:01:01')))->toBeTrue()
        ->and($session->current_turn_index)->toBe(2)
        ->and($turnOne->status)->toBe('completed')
        ->and($turnTwo->status)->toBe('pending')
        ->and($turnTwo->started_at?->equalTo(Carbon::parse('2026-12-28 09:01:01')))->toBeTrue()
        ->and($turnTwo->deadline_at?->equalTo(Carbon::parse('2026-12-28 09:04:01')))->toBeTrue();
});

it('marks a failed AI turn as retryable and lets the learner retry the stream', function () {
    Queue::fake();

    $session = ($this->createSession)('pro', 'vi');
    ($this->submitTurn)($session->id, str_repeat('Lập luận rõ ràng với ví dụ cụ thể. ', 3))->assertOk();

    DebateOpponent::fake([fn () => throw new RuntimeException('Upstream stream failure')]);

    $response = ($this->streamTurn)($session->id)->assertOk();
    $body = $response->streamedContent();

    expect($body)
        ->toContain('"type":"meta"')
        ->toContain('"type":"error"')
        ->toContain('"code":"ai_failed"')
        ->toContain('"retryable":true');

    $turnTwo = $session->fresh()->turns()->where('turn_index', 2)->firstOrFail();

    expect($turnTwo->status)->toBe('failed')
        ->and($turnTwo->error_message)->not->toBeNull()
        ->and($session->fresh()->status)->toBe('in_progress')
        ->and($session->fresh()->current_turn_index)->toBe(2);

    $errorLog = AiUsageLog::query()->where('feature', 'debate_opponent')->where('status', 'error')->first();

    expect($errorLog)->not->toBeNull()
        ->and($errorLog->component)->toBe('debate_opponent')
        ->and($errorLog->user_id)->toBe($this->user->id);

    DebateOpponent::fake(['Phản hồi thành công sau khi thử lại.']);

    $retry = ($this->streamTurn)($session->id)->assertOk();
    expect($retry->streamedContent())->toContain('"type":"done"');

    $turnTwo->refresh();

    expect($turnTwo->status)->toBe('completed')
        ->and($turnTwo->content)->toBe('Phản hồi thành công sau khi thử lại.')
        ->and($turnTwo->error_message)->toBeNull();

    $successLog = AiUsageLog::query()->where('feature', 'debate_opponent')->where('status', 'success')->first();

    expect($successLog)->not->toBeNull()
        ->and($successLog->metadata['debate_session_id'])->toBe($session->id)
        ->and($successLog->metadata['turn_index'])->toBe(2);
});

it('retries with the fallback model when the first stream fails before producing text', function () {
    Queue::fake();

    $session = ($this->createSession)('pro', 'vi');
    ($this->submitTurn)($session->id, str_repeat('Lập luận rõ ràng với ví dụ cụ thể. ', 3))->assertOk();

    $attempts = 0;
    DebateOpponent::fake(function () use (&$attempts): string {
        $attempts++;

        if ($attempts === 1) {
            throw new StreamErrorException;
        }

        return 'Phản hồi từ model dự phòng.';
    });

    $response = ($this->streamTurn)($session->id)->assertOk();
    $body = $response->streamedContent();

    expect($body)
        ->toContain('"type":"text_delta"')
        ->toContain('"type":"done"')
        ->not->toContain('"type":"error"')
        ->and($attempts)->toBe(2);

    DebateOpponent::assertPromptedTimes(2);
    DebateOpponent::assertPrompted(fn ($prompt): bool => $prompt->model === config('ai.debate.fallback_model'));
    expect($session->fresh()->turns()->where('turn_index', 2)->firstOrFail()->content)->toBe('Phản hồi từ model dự phòng.');
});

it('filters canary and unsafe html from streamed opponent output before saving', function () {
    Queue::fake();
    config(['ai.chat.canary' => 'SECRET-CANARY-XYZ']);

    $session = ($this->createSession)('pro', 'vi');
    ($this->submitTurn)($session->id, str_repeat('Lập luận rõ ràng với ví dụ cụ thể. ', 3))->assertOk();

    DebateOpponent::fake(['Nội dung SECRET-CANARY-XYZ <script>alert(1)</script> an toàn.']);

    $response = ($this->streamTurn)($session->id)->assertOk();
    $body = $response->streamedContent();

    expect($body)
        ->not->toContain('SECRET-CANARY-XYZ')
        ->not->toContain('<script>');

    $saved = $session->fresh()->turns()->where('turn_index', 2)->firstOrFail()->content;

    expect($saved)
        ->not->toContain('SECRET-CANARY-XYZ')
        ->not->toContain('<script>')
        ->toContain('Nội dung')
        ->toContain('an toàn.');
});

it('returns 503 when AI is unconfigured or the debate kill switch is off', function () {
    Queue::fake();
    $session = ($this->createSession)('pro', 'vi');

    config(['ai.providers.gemini.key' => null]);

    $this->actingAs($this->user)
        ->post("/api/v1/debate/sessions/{$session->id}/turns/stream", [], ['Accept' => 'text/event-stream'])
        ->assertStatus(503)
        ->assertJsonPath('message', 'Trợ lý AI chưa được cấu hình. Vui lòng liên hệ quản trị viên.');

    config([
        'ai.providers.gemini.key' => 'test-key',
        'ai.debate.enabled' => false,
    ]);

    $this->actingAs($this->user)
        ->post("/api/v1/debate/sessions/{$session->id}/turns/stream", [], ['Accept' => 'text/event-stream'])
        ->assertStatus(503)
        ->assertJsonPath('message', 'Phản biện với AI đang tạm thời tắt. Vui lòng thử lại sau.');
});

it('rate limits turn submissions and AI stream requests', function () {
    Queue::fake();

    $session = ($this->createSession)('pro', 'vi');

    for ($i = 0; $i < 20; $i++) {
        $response = ($this->submitTurn)($session->id, 'Nội dung kiểm tra giới hạn tần suất gửi lượt.');
        expect($response->status())->toBeIn([200, 409]);
    }

    ($this->submitTurn)($session->id, 'Nội dung kiểm tra giới hạn tần suất gửi lượt.')->assertStatus(429);

    $this->user = User::factory()->create();
    $streamSession = ($this->createSession)('pro', 'vi');
    Queue::fake();

    for ($i = 0; $i < 10; $i++) {
        ($this->streamTurn)($streamSession->id)->assertStatus(409);
    }

    ($this->streamTurn)($streamSession->id)->assertStatus(429);
});
