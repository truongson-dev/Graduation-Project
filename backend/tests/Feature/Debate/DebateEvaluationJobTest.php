<?php

use App\Ai\Agents\DebateJudge;
use App\Enums\AdminAuditAction;
use App\Jobs\EvaluateDebateSessionJob;
use App\Models\AdminAuditLog;
use App\Models\AiUsageLog;
use App\Models\DebateSession;
use App\Models\DebateTurn;
use App\Models\User;
use App\Models\UserGamification;
use App\Services\Debate\DebateEvaluationService;
use App\Support\DebateScript;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Queue;
use Spatie\Permission\Models\Role;

beforeEach(function () {
    config([
        'ai.providers.gemini.key' => 'test-key',
        'ai.debate.enabled' => true,
    ]);

    Role::findOrCreate('admin', 'web');
    Role::findOrCreate('student', 'web');

    $this->user = User::factory()->create();

    $this->makeSession = function (string $status = 'failed', ?User $owner = null): DebateSession {
        $owner ??= $this->user;
        $session = DebateSession::factory()->create([
            'user_id' => $owner->id,
            'status' => $status,
            'current_turn_index' => 6,
            'learner_side' => 'pro',
            'language' => 'vi',
            'topic_text' => 'Học sinh nên được học lập trình từ tiểu học.',
            'topic_source' => 'custom',
            'started_at' => now()->subMinutes(10),
            'last_activity_at' => now()->subMinute(),
            'judging_started_at' => now(),
            'error_message' => $status === 'failed' ? 'Đánh giá thất bại.' : null,
        ]);

        foreach (DebateScript::turns() as $definition) {
            $speaker = DebateScript::speakerFor($definition['index'], 'pro');
            $isLearner = $speaker === 'learner';

            DebateTurn::create([
                'debate_session_id' => $session->id,
                'turn_index' => $definition['index'],
                'phase' => $definition['phase'],
                'side' => $definition['side'],
                'speaker' => $speaker,
                'content' => $isLearner
                    ? trim(str_repeat('Lập luận rõ ràng với ví dụ cụ thể. ', 5))
                    : 'AI opponent turn '.$definition['index'],
                'status' => 'completed',
                'started_at' => now()->subMinutes(9),
                'completed_at' => now()->subMinutes(8),
                'model' => $isLearner ? null : 'test-model',
            ]);
        }

        return $session->load('turns');
    };

    $this->judgeResponse = [
        'summary' => 'Tổng quan phiên tranh biện.',
        'criteria' => [
            'logic_structure' => ['score' => 21, 'comment' => 'Lập luận rõ ràng.'],
            'evidence' => ['score' => 20, 'comment' => 'Dẫn chứng hợp lý.'],
            'rebuttal' => ['score' => 20, 'comment' => 'Phản biện trực diện.'],
            'expression' => ['score' => 20, 'comment' => 'Diễn đạt tốt.'],
        ],
        'strengths' => ['Điểm mạnh 1', 'Điểm mạnh 2'],
        'improvements' => ['Cần cải thiện 1', 'Cần cải thiện 2'],
        'actionable_tips' => ['Gợi ý 1', 'Gợi ý 2'],
        'turn_comments' => [
            ['turn_index' => 1, 'quote' => 'Lập luận rõ ràng', 'highlight' => 'Mở bài tốt.', 'suggestion' => 'Thêm ví dụ.'],
        ],
        'fallacies' => [],
        'rewrite_suggestion' => 'Đoạn viết lại mạnh hơn.',
        'time_management_comment' => 'Quản lý thời gian tốt.',
    ];
});

it('uses the debates queue and unique job configuration', function () {
    $job = new EvaluateDebateSessionJob('session-uuid');

    expect($job)->toBeInstanceOf(ShouldBeUnique::class)
        ->and($job->queue)->toBe('debates')
        ->and($job->uniqueId())->toBe('session-uuid')
        ->and($job->tries)->toBe(3)
        ->and($job->timeout)->toBe(180)
        ->and($job->uniqueFor)->toBe(300);
});

it('marks a judging session failed when evaluation throws and records error usage', function () {
    Notification::fake();

    $session = ($this->makeSession)('judging');
    $job = new EvaluateDebateSessionJob($session->id);

    DebateJudge::fake([fn () => throw new RuntimeException('Judge upstream failed')]);

    expect(fn () => $job->handle(app(DebateEvaluationService::class)))->toThrow(RuntimeException::class);

    $job->failed(new RuntimeException('Judge upstream failed'));

    $session->refresh();

    expect($session->status)->toBe('failed')
        ->and($session->error_message)->not->toBeNull()
        ->and($session->xp_awarded)->toBe(0);

    $usage = AiUsageLog::query()->where('feature', 'debate_judge')->first();

    expect($usage)->not->toBeNull()
        ->and($usage->status)->toBe('error')
        ->and($usage->component)->toBe('debate_judge');

    Notification::assertNothingSent();
});

it('lets the owner retry a failed session and dispatches the evaluation job', function () {
    Queue::fake();

    $session = ($this->makeSession)('failed');

    $this->actingAs($this->user)
        ->postJson("/api/v1/debate/sessions/{$session->id}/retry")
        ->assertStatus(202)
        ->assertJsonPath('data.status', 'judging')
        ->assertJsonPath('data.error_message', null);

    $session->refresh();

    expect($session->status)->toBe('judging')
        ->and($session->judging_started_at)->not->toBeNull()
        ->and($session->error_message)->toBeNull();

    Queue::assertPushed(EvaluateDebateSessionJob::class, fn (EvaluateDebateSessionJob $job): bool => $job->sessionId === $session->id);
});

it('rejects retrying finished sessions, foreign sessions, and guest requests', function () {
    Queue::fake();

    $completed = ($this->makeSession)('completed');

    $this->actingAs($this->user)
        ->postJson("/api/v1/debate/sessions/{$completed->id}/retry")
        ->assertStatus(409)
        ->assertJsonPath('status', 'completed');

    $foreignOwner = User::factory()->create();
    $foreign = ($this->makeSession)('failed', $foreignOwner);

    $this->actingAs($this->user)
        ->postJson("/api/v1/debate/sessions/{$foreign->id}/retry")
        ->assertNotFound();

    Queue::assertNothingPushed();

    $this->app['auth']->forgetGuards();

    $this->postJson("/api/v1/debate/sessions/{$completed->id}/retry")->assertUnauthorized();
});

it('returns 503 when retrying with AI unconfigured', function () {
    Queue::fake();
    config(['ai.providers.gemini.key' => null]);

    $session = ($this->makeSession)('failed');

    $this->actingAs($this->user)
        ->postJson("/api/v1/debate/sessions/{$session->id}/retry")
        ->assertStatus(503);
});

it('lets an admin retry a failed session, dispatches the job, and writes an audit log', function () {
    Queue::fake();

    $admin = User::factory()->create();
    $admin->assignRole('admin');

    $session = ($this->makeSession)('failed');

    $this->actingAs($admin)
        ->postJson("/api/v1/admin/debate/sessions/{$session->id}/retry")
        ->assertStatus(202)
        ->assertJsonPath('data.status', 'judging');

    $session->refresh();

    expect($session->status)->toBe('judging')
        ->and($session->judging_started_at)->not->toBeNull()
        ->and($session->error_message)->toBeNull();

    Queue::assertPushed(EvaluateDebateSessionJob::class, fn (EvaluateDebateSessionJob $job): bool => $job->sessionId === $session->id);

    $audit = AdminAuditLog::query()->where('action', AdminAuditAction::DebateSessionRetried)->first();

    expect($audit)->not->toBeNull()
        ->and($audit->admin_id)->toBe($admin->id)
        ->and($audit->subject_type)->toBe('debate_session')
        ->and($audit->subject_id)->toBeNull()
        ->and($audit->metadata['session_id'])->toBe($session->id)
        ->and($audit->metadata['user_id'])->toBe($this->user->id)
        ->and($audit->metadata['previous_status'])->toBe('failed');
});

it('forbids non-admin users from retrying sessions through the admin endpoint', function () {
    Queue::fake();

    $session = ($this->makeSession)('failed');

    $this->actingAs($this->user)
        ->postJson("/api/v1/admin/debate/sessions/{$session->id}/retry")
        ->assertForbidden();

    $this->assertDatabaseCount('admin_audit_logs', 0);
    Queue::assertNothingPushed();
});

it('completes evaluation after retry and awards XP only once', function () {
    Notification::fake();
    Queue::fake();

    UserGamification::create([
        'user_id' => $this->user->id,
        'total_xp' => 0,
        'xp_multiplier' => 1.0,
        'current_streak' => 0,
        'longest_streak' => 0,
        'lives_count' => 5,
        'tournament_tier' => 'Đồng',
    ]);

    $session = ($this->makeSession)('failed');

    $this->actingAs($this->user)
        ->postJson("/api/v1/debate/sessions/{$session->id}/retry")
        ->assertStatus(202);

    DebateJudge::fake([$this->judgeResponse]);

    app(DebateEvaluationService::class)->evaluate($session->id);
    app(DebateEvaluationService::class)->evaluate($session->id);

    DebateJudge::assertPromptedTimes(1);

    $session->refresh();

    expect($session->status)->toBe('completed')
        ->and($session->overall_score)->toBe(81)
        ->and($session->xp_awarded)->toBe(30)
        ->and(UserGamification::where('user_id', $this->user->id)->firstOrFail()->total_xp)->toBe(30);
});
