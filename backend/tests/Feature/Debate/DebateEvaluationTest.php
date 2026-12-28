<?php

use App\Ai\Agents\DebateJudge;
use App\Models\AiUsageLog;
use App\Models\DebateSession;
use App\Models\DebateTurn;
use App\Models\User;
use App\Models\UserGamification;
use App\Notifications\StudentActivityNotification;
use App\Services\Debate\DebateEvaluationService;
use App\Support\DebateScript;
use Illuminate\JsonSchema\JsonSchemaTypeFactory;
use Illuminate\Support\Facades\Notification;
use Laravel\Ai\Attributes\CacheInstructions;

beforeEach(function () {
    config([
        'ai.providers.gemini.key' => 'test-key',
        'ai.debate.enabled' => true,
        'ai.debate.rubric_version' => 'debate-rubric-v1',
        'ai.debate.prompt_version' => 'debate-v1',
    ]);

    $this->user = User::factory()->create();

    $this->longContent = fn (string $suffix = ''): string => trim(
        str_repeat('Lập luận rõ ràng với ví dụ cụ thể trong đời sống. ', 3).$suffix
    );

    $this->makeJudgingSession = function (array $learnerContents, string $side = 'pro', string $language = 'vi'): DebateSession {
        $session = DebateSession::factory()->create([
            'user_id' => $this->user->id,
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
                    'duration_seconds' => $hasContent ? 60 : null,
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

    $this->judgeResponse = fn (array $overrides = []): array => array_replace([
        'summary' => 'Tổng quan phiên tranh biện.',
        'criteria' => [
            'logic_structure' => ['score' => 20, 'comment' => 'Lập luận rõ ràng.'],
            'evidence' => ['score' => 18, 'comment' => 'Dẫn chứng hợp lý.'],
            'rebuttal' => ['score' => 21, 'comment' => 'Phản biện trực diện.'],
            'expression' => ['score' => 22, 'comment' => 'Diễn đạt tốt.'],
        ],
        'strengths' => ['Điểm mạnh 1', 'Điểm mạnh 2'],
        'improvements' => ['Cần cải thiện 1', 'Cần cải thiện 2'],
        'actionable_tips' => ['Gợi ý 1', 'Gợi ý 2'],
        'turn_comments' => [
            [
                'turn_index' => 1,
                'quote' => 'Lập luận rõ ràng',
                'highlight' => 'Mở bài tốt.',
                'suggestion' => 'Thêm ví dụ.',
            ],
        ],
        'fallacies' => [],
        'rewrite_suggestion' => 'Đoạn viết lại mạnh hơn.',
        'time_management_comment' => 'Quản lý thời gian tốt.',
    ], $overrides);
});

it('builds a cached judge agent with the rubric, output schema, and timeout', function () {
    $agent = new DebateJudge(
        topicText: 'Học sinh nên được học lập trình từ tiểu học.',
        language: 'vi',
        learnerSide: 'pro',
        difficulty: 'medium',
        transcript: 'Bản ghi',
    );

    expect((string) $agent->instructions())
        ->toContain('Lập luận & cấu trúc')
        ->toContain('Dẫn chứng & độ tin cậy')
        ->toContain('Phản biện & hồi đáp')
        ->toContain('Diễn đạt & thái độ')
        ->toContain('0-6')
        ->toContain('7-13')
        ->toContain('14-19')
        ->toContain('20-25')
        ->toContain('không fact-check')
        ->toContain('turn_index')
        ->toContain('quote')
        ->toContain('không tuyên bố thắng/thua');

    $reflection = new ReflectionClass($agent);

    expect($reflection->getAttributes(CacheInstructions::class))->not->toBeEmpty()
        ->and($agent->timeout())->toBe(180);

    $schema = $agent->schema(new JsonSchemaTypeFactory);

    expect($schema)->toHaveKeys([
        'summary',
        'criteria',
        'strengths',
        'improvements',
        'actionable_tips',
        'turn_comments',
        'fallacies',
        'rewrite_suggestion',
        'time_management_comment',
    ])->and($schema['criteria']->toArray()['properties'] ?? [])->toHaveKeys([
        'logic_structure',
        'evidence',
        'rebuttal',
        'expression',
    ]);
});

it('evaluates a session, stores the full report, awards XP, logs usage, and notifies the learner', function () {
    Notification::fake();

    UserGamification::create([
        'user_id' => $this->user->id,
        'total_xp' => 100,
        'xp_multiplier' => 1.0,
        'current_streak' => 2,
        'longest_streak' => 4,
        'lives_count' => 5,
        'tournament_tier' => 'Đồng',
    ]);

    $session = ($this->makeJudgingSession)([
        1 => ($this->longContent)(' Mở đầu.'),
        3 => ($this->longContent)(' Phản biện.'),
        5 => ($this->longContent)(' Kết luận.'),
    ]);

    DebateJudge::fake([($this->judgeResponse)()]);

    app(DebateEvaluationService::class)->evaluate($session->id);

    $session->refresh();

    expect($session->status)->toBe('completed')
        ->and($session->completed_at)->not->toBeNull()
        ->and($session->overall_score)->toBe(81)
        ->and($session->score_band)->toBe('strong')
        ->and($session->logic_structure_score)->toBe(20)
        ->and($session->evidence_score)->toBe(18)
        ->and($session->rebuttal_score)->toBe(21)
        ->and($session->expression_score)->toBe(22)
        ->and($session->strengths)->toBe(['Điểm mạnh 1', 'Điểm mạnh 2'])
        ->and($session->improvements)->toBe(['Cần cải thiện 1', 'Cần cải thiện 2'])
        ->and($session->actionable_tips)->toBe(['Gợi ý 1', 'Gợi ý 2'])
        ->and($session->xp_awarded)->toBe(30)
        ->and($session->xp_awarded_at)->not->toBeNull()
        ->and($session->rubric_version)->toBe('debate-rubric-v1')
        ->and($session->prompt_version)->toBe('debate-v1')
        ->and($session->judge_model)->not->toBeNull()
        ->and($session->error_message)->toBeNull();

    $report = $session->report_json;

    expect($report['overall_score'])->toBe(81)
        ->and($report['score_band']['key'])->toBe('strong')
        ->and($report['score_band']['label'])->toBe('Tốt')
        ->and($report['criteria']['logic_structure']['score'])->toBe(20)
        ->and($report['criteria']['logic_structure']['comment'])->toBe('Lập luận rõ ràng.')
        ->and($report['strengths'])->toBe(['Điểm mạnh 1', 'Điểm mạnh 2'])
        ->and($report['turn_comments'])->toHaveCount(1)
        ->and($report['rewrite_suggestion'])->toBe('Đoạn viết lại mạnh hơn.')
        ->and($report['time_management_comment'])->toBe('Quản lý thời gian tốt.')
        ->and($report['rubric_version'])->toBe('debate-rubric-v1')
        ->and($report['prompt_version'])->toBe('debate-v1')
        ->and($report['judge_model'])->toBe($session->judge_model)
        ->and($report['rubric_note'])->toContain('không fact-check')
        ->and($report['invalid_quotes_dropped'])->toBe(0)
        ->and($report['xp']['awarded'])->toBe(30)
        ->and($report['xp']['base'])->toBe(30)
        ->and($report['xp']['reason_code'])->toBeNull();

    expect($session->user->gamification()->firstOrFail()->total_xp)->toBe(130);

    $streak = $session->user->dailyStreaks()->whereDate('date', now()->setTimezone((string) config('app.learning_timezone', 'Asia/Ho_Chi_Minh'))->toDateString())->first();

    expect($streak)->not->toBeNull()
        ->and($streak->xp_earned)->toBe(30)
        ->and($streak->lessons_completed)->toBe(0);

    DebateJudge::assertPrompted(function ($prompt) use ($session) {
        $text = $prompt->prompt;

        return str_contains($text, $session->topic_text)
            && str_contains($text, 'Lập luận rõ ràng với ví dụ cụ thể')
            && str_contains($text, '<<<TURN_1_LEARNER>>>')
            && str_contains($text, 'Phe của người học: Pro');
    });

    $usage = AiUsageLog::query()->where('feature', 'debate_judge')->first();

    expect($usage)->not->toBeNull()
        ->and($usage->component)->toBe('debate_judge')
        ->and($usage->status)->toBe('success')
        ->and($usage->user_id)->toBe($this->user->id)
        ->and($usage->metadata['debate_session_id'])->toBe($session->id);

    Notification::assertSentTo($this->user, StudentActivityNotification::class, function (StudentActivityNotification $notification) use ($session): bool {
        $data = $notification->toDatabase($this->user);

        return $data['kind'] === 'debate'
            && $data['link'] === "/practice/debate/{$session->id}/review";
    });
});

it('drops report quotes that do not match the corresponding learner turn', function () {
    $session = ($this->makeJudgingSession)([
        1 => ($this->longContent)(' Mở đầu riêng.'),
        3 => null,
        5 => ($this->longContent)(' Kết luận riêng.'),
    ]);

    $response = ($this->judgeResponse)([
        'turn_comments' => [
            ['turn_index' => 1, 'quote' => 'lập luận rõ ràng', 'highlight' => 'Hợp lệ.', 'suggestion' => 'Giữ phong độ.'],
            ['turn_index' => 1, 'quote' => 'câu này không hề xuất hiện trong bài', 'highlight' => 'Không hợp lệ.', 'suggestion' => 'Bỏ.'],
            ['turn_index' => 2, 'quote' => 'AI opponent turn 2', 'highlight' => 'Lượt AI.', 'suggestion' => 'Bỏ.'],
            ['turn_index' => 3, 'quote' => 'bỏ trống', 'highlight' => 'Lượt bỏ trống.', 'suggestion' => 'Bỏ.'],
            ['turn_index' => 5, 'quote' => 'ví dụ cụ thể', 'highlight' => 'Hợp lệ 2.', 'suggestion' => 'Tốt.'],
        ],
        'fallacies' => [
            ['turn_index' => 5, 'type' => 'khái quát hóa', 'quote' => 'Lập luận rõ ràng', 'explanation' => 'Hợp lệ.', 'fix' => 'Sửa.'],
            ['turn_index' => 5, 'type' => 'ngụy biện', 'quote' => 'đoạn không tồn tại', 'explanation' => 'Không hợp lệ.', 'fix' => 'Bỏ.'],
        ],
    ]);

    DebateJudge::fake([$response]);

    app(DebateEvaluationService::class)->evaluate($session->id);

    $report = $session->fresh()->report_json;

    expect($report['invalid_quotes_dropped'])->toBe(4)
        ->and($report['turn_comments'])->toHaveCount(2)
        ->and(array_column($report['turn_comments'], 'turn_index'))->toBe([1, 5])
        ->and($report['fallacies'])->toHaveCount(1)
        ->and($report['fallacies'][0]['quote'])->toBe('Lập luận rõ ràng');
});

it('sends the judge transcript with delimiters and marks skipped learner turns', function () {
    $session = ($this->makeJudgingSession)([
        1 => ($this->longContent)(' Nội dung lượt một.'),
        3 => null,
        5 => ($this->longContent)(' Nội dung lượt năm.'),
    ]);

    DebateJudge::fake([($this->judgeResponse)()]);

    app(DebateEvaluationService::class)->evaluate($session->id);

    DebateJudge::assertPrompted(function ($prompt): bool {
        $text = $prompt->prompt;

        return str_contains($text, '<<<TURN_1_LEARNER>>>')
            && str_contains($text, 'Nội dung lượt một.')
            && str_contains($text, 'BỎ TRỐNG')
            && str_contains($text, '<<<TURN_5_LEARNER>>>')
            && str_contains($text, 'Nội dung lượt năm.');
    });
});
