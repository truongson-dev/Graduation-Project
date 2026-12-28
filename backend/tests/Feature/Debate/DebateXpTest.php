<?php

use App\Ai\Agents\DebateJudge;
use App\Models\DebateSession;
use App\Models\DebateTurn;
use App\Models\User;
use App\Models\UserDailyStreak;
use App\Models\UserGamification;
use App\Notifications\StudentActivityNotification;
use App\Services\Debate\DebateEvaluationService;
use App\Support\DebateScript;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Notification;

beforeEach(function () {
    config([
        'ai.providers.gemini.key' => 'test-key',
        'ai.debate.enabled' => true,
        'debate.xp.min_valid_turn_chars' => 80,
        'debate.xp.daily_max_sessions' => 2,
        'debate.xp.completion' => 20,
        'debate.xp.bonus' => 10,
        'debate.xp.bonus_threshold' => 80,
    ]);

    $this->user = User::factory()->create();

    $this->longContent = fn (string $suffix = ''): string => trim(
        str_repeat('Lập luận rõ ràng với ví dụ cụ thể trong đời sống. ', 3).$suffix
    );

    $this->makeJudgingSession = function (array $learnerContents, string $side = 'pro', string $language = 'vi', ?User $user = null): DebateSession {
        $owner = $user ?? $this->user;
        $session = DebateSession::factory()->create([
            'user_id' => $owner->id,
            'status' => 'judging',
            'current_turn_index' => 6,
            'learner_side' => $side,
            'language' => $language,
            'topic_text' => $language === 'en'
                ? 'Students should learn programming early in school.'
                : 'Học sinh nên được học lập trình từ tiểu học.',
            'topic_source' => 'custom',
            'started_at' => now()->subMinutes(10),
            'last_activity_at' => now()->subMinute(),
            'judging_started_at' => now(),
        ]);

        $learnerIndexes = DebateScript::learnerTurnIndexes($side);

        foreach (DebateScript::turns() as $definition) {
            $speaker = DebateScript::speakerFor($definition['index'], $side);

            if ($speaker === 'learner' && in_array($definition['index'], $learnerIndexes, true)) {
                $hasContent = array_key_exists($definition['index'], $learnerContents) && $learnerContents[$definition['index']] !== null;

                DebateTurn::create([
                    'debate_session_id' => $session->id,
                    'turn_index' => $definition['index'],
                    'phase' => $definition['phase'],
                    'side' => $definition['side'],
                    'speaker' => 'learner',
                    'content' => $hasContent ? $learnerContents[$definition['index']] : null,
                    'status' => $hasContent ? 'completed' : 'skipped',
                    'started_at' => now()->subMinutes(9),
                    'deadline_at' => now()->subMinutes(6),
                    'completed_at' => $hasContent ? now()->subMinutes(8) : now()->subMinutes(7),
                ]);
            } else {
                DebateTurn::create([
                    'debate_session_id' => $session->id,
                    'turn_index' => $definition['index'],
                    'phase' => $definition['phase'],
                    'side' => $definition['side'],
                    'speaker' => 'ai',
                    'content' => 'AI opponent turn '.$definition['index'],
                    'status' => 'completed',
                    'started_at' => now()->subMinutes(9),
                    'completed_at' => now()->subMinutes(8),
                    'model' => 'test-model',
                ]);
            }
        }

        return $session->load('turns');
    };

    $this->judgeResponse = fn (int $score = 20): array => [
        'summary' => 'Tổng quan phiên tranh biện.',
        'criteria' => [
            'logic_structure' => ['score' => $score, 'comment' => 'Lập luận rõ ràng.'],
            'evidence' => ['score' => $score, 'comment' => 'Dẫn chứng hợp lý.'],
            'rebuttal' => ['score' => $score, 'comment' => 'Phản biện trực diện.'],
            'expression' => ['score' => $score, 'comment' => 'Diễn đạt tốt.'],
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

it('completes all-skipped sessions with a deterministic zero report and no judge call', function () {
    Notification::fake();

    UserGamification::create([
        'user_id' => $this->user->id,
        'total_xp' => 50,
        'xp_multiplier' => 1.0,
        'current_streak' => 0,
        'longest_streak' => 0,
        'lives_count' => 5,
        'tournament_tier' => 'Đồng',
    ]);

    $session = ($this->makeJudgingSession)([]);

    DebateJudge::fake([($this->judgeResponse)()]);

    app(DebateEvaluationService::class)->evaluate($session->id);

    $session->refresh();

    expect($session->status)->toBe('completed')
        ->and($session->overall_score)->toBe(0)
        ->and($session->score_band)->toBe('needs_foundation')
        ->and($session->logic_structure_score)->toBe(0)
        ->and($session->evidence_score)->toBe(0)
        ->and($session->rebuttal_score)->toBe(0)
        ->and($session->expression_score)->toBe(0)
        ->and($session->strengths)->toBe([])
        ->and($session->xp_awarded)->toBe(0)
        ->and($session->xp_awarded_at)->toBeNull()
        ->and($session->judge_model)->toBeNull()
        ->and($session->report_json['overall_score'])->toBe(0)
        ->and($session->report_json['score_band']['key'])->toBe('needs_foundation')
        ->and($session->report_json['criteria']['logic_structure']['score'])->toBe(0)
        ->and($session->report_json['xp']['awarded'])->toBe(0)
        ->and($session->report_json['xp']['reason_code'])->toBe('no_content')
        ->and($session->report_json['xp']['reason'])->not->toBeNull();

    DebateJudge::assertNeverPrompted();

    expect(UserGamification::where('user_id', $this->user->id)->firstOrFail()->total_xp)->toBe(50);

    Notification::assertSentTo($this->user, StudentActivityNotification::class);
});

it('gives zero XP with a clear reason when learner turns are missing or too short', function () {
    $session = ($this->makeJudgingSession)([
        1 => ($this->longContent)(' Mở đầu.'),
        3 => 'Ngắn.',
        5 => null,
    ]);

    DebateJudge::fake([($this->judgeResponse)(23)]);

    app(DebateEvaluationService::class)->evaluate($session->id);

    $session->refresh();

    expect($session->status)->toBe('completed')
        ->and($session->overall_score)->toBe(92)
        ->and($session->score_band)->toBe('excellent')
        ->and($session->xp_awarded)->toBe(0)
        ->and($session->xp_awarded_at)->toBeNull()
        ->and($session->report_json['xp']['awarded'])->toBe(0)
        ->and($session->report_json['xp']['reason_code'])->toBe('invalid_turns')
        ->and($session->report_json['xp']['reason'])->toContain('80');
});

it('awards completion XP plus bonus above the threshold before applying the multiplier', function () {
    UserGamification::create([
        'user_id' => $this->user->id,
        'total_xp' => 100,
        'xp_multiplier' => 2.0,
        'current_streak' => 1,
        'longest_streak' => 1,
        'lives_count' => 5,
        'tournament_tier' => 'Đồng',
    ]);

    $validContents = [
        1 => ($this->longContent)(' Mở đầu.'),
        3 => ($this->longContent)(' Phản biện.'),
        5 => ($this->longContent)(' Kết luận.'),
    ];

    $first = ($this->makeJudgingSession)($validContents);
    DebateJudge::fake([($this->judgeResponse)(19)]); // 76 -> no bonus
    app(DebateEvaluationService::class)->evaluate($first->id);

    $first->refresh();

    expect($first->overall_score)->toBe(76)
        ->and($first->xp_awarded)->toBe(40)
        ->and($first->report_json['xp']['base'])->toBe(20)
        ->and($first->report_json['xp']['awarded'])->toBe(40);

    $second = ($this->makeJudgingSession)($validContents);
    DebateJudge::fake([($this->judgeResponse)(21)]); // 84 -> bonus
    app(DebateEvaluationService::class)->evaluate($second->id);

    $second->refresh();

    expect($second->overall_score)->toBe(84)
        ->and($second->xp_awarded)->toBe(60)
        ->and($second->report_json['xp']['base'])->toBe(30)
        ->and($second->report_json['xp']['awarded'])->toBe(60)
        ->and(UserGamification::where('user_id', $this->user->id)->firstOrFail()->total_xp)->toBe(200);

    $streak = UserDailyStreak::query()
        ->where('user_id', $this->user->id)
        ->whereDate('date', now()->setTimezone((string) config('app.learning_timezone', 'Asia/Ho_Chi_Minh'))->toDateString())
        ->firstOrFail();

    expect($streak->xp_earned)->toBe(100)
        ->and($streak->lessons_completed)->toBe(0);
});

it('caps XP to two awarded sessions per local learning day', function () {
    $this->travelTo(Carbon::parse('2026-12-28 18:00:00')); // 2026-12-29 01:00 Asia/Ho_Chi_Minh

    UserGamification::create([
        'user_id' => $this->user->id,
        'total_xp' => 100,
        'xp_multiplier' => 1.0,
        'current_streak' => 0,
        'longest_streak' => 0,
        'lives_count' => 5,
        'tournament_tier' => 'Đồng',
    ]);

    foreach ([1, 2] as $_) {
        DebateSession::factory()->create([
            'user_id' => $this->user->id,
            'status' => 'completed',
            'xp_awarded' => 30,
            'xp_awarded_at' => Carbon::parse('2026-12-28 17:30:00'), // 2026-12-29 00:30 local
        ]);
    }

    $session = ($this->makeJudgingSession)([
        1 => ($this->longContent)(' Mở đầu.'),
        3 => ($this->longContent)(' Phản biện.'),
        5 => ($this->longContent)(' Kết luận.'),
    ]);

    DebateJudge::fake([($this->judgeResponse)(22)]);

    app(DebateEvaluationService::class)->evaluate($session->id);

    $session->refresh();

    expect($session->status)->toBe('completed')
        ->and($session->overall_score)->toBe(88)
        ->and($session->xp_awarded)->toBe(0)
        ->and($session->xp_awarded_at)->toBeNull()
        ->and($session->report_json['xp']['reason_code'])->toBe('daily_limit')
        ->and($session->report_json['xp']['reason'])->toContain('2')
        ->and(UserGamification::where('user_id', $this->user->id)->firstOrFail()->total_xp)->toBe(100);
});

it('does not count sessions awarded on the previous local day against the daily cap', function () {
    $this->travelTo(Carbon::parse('2026-12-28 18:00:00')); // 2026-12-29 01:00 Asia/Ho_Chi_Minh

    UserGamification::create([
        'user_id' => $this->user->id,
        'total_xp' => 100,
        'xp_multiplier' => 1.0,
        'current_streak' => 0,
        'longest_streak' => 0,
        'lives_count' => 5,
        'tournament_tier' => 'Đồng',
    ]);

    foreach ([1, 2] as $_) {
        DebateSession::factory()->create([
            'user_id' => $this->user->id,
            'status' => 'completed',
            'xp_awarded' => 30,
            'xp_awarded_at' => Carbon::parse('2026-12-28 16:30:00'), // 2026-12-28 23:30 local (previous day)
        ]);
    }

    $session = ($this->makeJudgingSession)([
        1 => ($this->longContent)(' Mở đầu.'),
        3 => ($this->longContent)(' Phản biện.'),
        5 => ($this->longContent)(' Kết luận.'),
    ]);

    DebateJudge::fake([($this->judgeResponse)(21)]);

    app(DebateEvaluationService::class)->evaluate($session->id);

    $session->refresh();

    expect($session->xp_awarded)->toBe(30)
        ->and($session->report_json['xp']['reason_code'])->toBeNull();
});

it('is idempotent when evaluation runs again on a completed session', function () {
    Notification::fake();

    UserGamification::create([
        'user_id' => $this->user->id,
        'total_xp' => 100,
        'xp_multiplier' => 1.0,
        'current_streak' => 0,
        'longest_streak' => 0,
        'lives_count' => 5,
        'tournament_tier' => 'Đồng',
    ]);

    $session = ($this->makeJudgingSession)([
        1 => ($this->longContent)(' Mở đầu.'),
        3 => ($this->longContent)(' Phản biện.'),
        5 => ($this->longContent)(' Kết luận.'),
    ]);

    DebateJudge::fake([($this->judgeResponse)(21)]);

    app(DebateEvaluationService::class)->evaluate($session->id);
    app(DebateEvaluationService::class)->evaluate($session->id);

    DebateJudge::assertPromptedTimes(1);

    expect($session->fresh()->xp_awarded)->toBe(30)
        ->and(UserGamification::where('user_id', $this->user->id)->firstOrFail()->total_xp)->toBe(130)
        ->and(Notification::sent($this->user, StudentActivityNotification::class))->toHaveCount(1)
        ->and($this->user->dailyStreaks()->whereDate('date', now()->setTimezone((string) config('app.learning_timezone', 'Asia/Ho_Chi_Minh'))->toDateString())->firstOrFail()->xp_earned)->toBe(30);
});
