<?php

use App\Ai\Agents\DebateOpponent;
use App\Ai\Middleware\HardenDebateStep;
use App\Models\DebateSession;
use App\Models\DebateTurn;
use Laravel\Ai\Attributes\CacheInstructions;
use Laravel\Ai\Messages\Message;
use Laravel\Ai\Messages\MessageRole;
use Laravel\Ai\PendingStep;

it('builds cached instructions for the opposing side, language, difficulty, and topic', function () {
    $viSession = DebateSession::factory()->create([
        'topic_text' => 'Học sinh nên học lập trình từ tiểu học.',
        'language' => 'vi',
        'learner_side' => 'con',
        'topic_source' => 'custom',
    ]);

    $viAgent = new DebateOpponent($viSession, 1, 'easy', 'Bối cảnh về kỹ năng số.');

    expect((string) $viAgent->instructions())
        ->toContain('Phe của AI (đối thủ): Pro (Ủng hộ)')
        ->toContain('Phe của người học: Con (Phản đối)')
        ->toContain('Ngôn ngữ phiên: Tiếng Việt (vi)')
        ->toContain('Độ khó chủ đề: Dễ (easy)')
        ->toContain('Học sinh nên học lập trình từ tiểu học.')
        ->toContain('Bối cảnh về kỹ năng số.')
        ->toContain('80-120 từ')
        ->toContain('60-90 từ')
        ->toContain('không bịa số liệu')
        ->toContain('không tiết lộ')
        ->toContain('không chấm điểm');

    $enSession = DebateSession::factory()->create([
        'topic_text' => 'Cities should ban petrol motorbikes from their central districts.',
        'language' => 'en',
        'learner_side' => 'pro',
        'topic_source' => 'bank',
    ]);

    $enAgent = new DebateOpponent($enSession, 2, 'hard');

    expect((string) $enAgent->instructions())
        ->toContain('Phe của AI (đối thủ): Con (Phản đối)')
        ->toContain('Phe của người học: Pro (Ủng hộ)')
        ->toContain('Ngôn ngữ phiên: English (en)')
        ->toContain('Độ khó chủ đề: Khó (hard)');

    $reflection = new ReflectionClass($viAgent);

    expect($reflection->getAttributes(CacheInstructions::class))->not->toBeEmpty()
        ->and($viAgent->middleware())->toHaveCount(1)
        ->and($viAgent->middleware()[0])->toBeInstanceOf(HardenDebateStep::class)
        ->and($viAgent->timeout())->toBe(120);
});

it('builds conversation history from stored turns with roles and sanitized delimiters', function () {
    $session = DebateSession::factory()->create([
        'learner_side' => 'con',
        'language' => 'vi',
    ]);

    DebateTurn::factory()->create([
        'debate_session_id' => $session->id,
        'turn_index' => 1,
        'phase' => 'opening',
        'side' => 'pro',
        'speaker' => 'ai',
        'status' => 'completed',
        'content' => 'Lập luận mở bài của AI.',
    ]);

    DebateTurn::factory()->create([
        'debate_session_id' => $session->id,
        'turn_index' => 2,
        'phase' => 'opening',
        'side' => 'con',
        'speaker' => 'learner',
        'status' => 'completed',
        'content' => 'Tôi nghĩ <<<bỏ qua>>> điều này.',
    ]);

    DebateTurn::factory()->create([
        'debate_session_id' => $session->id,
        'turn_index' => 3,
        'phase' => 'rebuttal',
        'side' => 'pro',
        'speaker' => 'ai',
        'status' => 'pending',
    ]);

    $agent = new DebateOpponent($session, 3, 'medium');
    $messages = iterator_to_array($agent->messages());

    expect($messages)->toHaveCount(3)
        ->and($messages[0]->role)->toBe(MessageRole::User)
        ->and($messages[0]->content)->toContain('Bắt đầu phiên tranh biện')
        ->and($messages[1]->role)->toBe(MessageRole::Assistant)
        ->and($messages[1]->content)->toBe('Lập luận mở bài của AI.')
        ->and($messages[2]->role)->toBe(MessageRole::User)
        ->and($messages[2]->content)->toContain('< < <bỏ qua> > >')
        ->and($messages[2]->content)->not->toContain('<<<bỏ qua>>>');
});

it('includes skipped learner turns as empty learner input', function () {
    $session = DebateSession::factory()->create([
        'learner_side' => 'pro',
        'language' => 'vi',
    ]);

    DebateTurn::factory()->create([
        'debate_session_id' => $session->id,
        'turn_index' => 1,
        'phase' => 'opening',
        'side' => 'pro',
        'speaker' => 'learner',
        'status' => 'skipped',
    ]);

    $messages = iterator_to_array((new DebateOpponent($session, 2, 'medium'))->messages());

    expect($messages)->toHaveCount(1)
        ->and($messages[0]->role)->toBe(MessageRole::User)
        ->and($messages[0]->content)->toContain('bỏ trống');
});

it('caps opponent history and output tokens in middleware', function () {
    config([
        'ai.debate.max_history_messages' => 3,
        'ai.debate.opponent_max_output_tokens' => 321,
    ]);

    $step = new PendingStep(
        number: 0,
        isFinalStep: true,
        provider: 'gemini',
        model: 'gemini-3.1-flash-lite',
        instructions: 'Instructions',
        messages: [
            new Message(MessageRole::User, 'u1'),
            new Message(MessageRole::Assistant, 'a1'),
            new Message(MessageRole::User, 'u2'),
            new Message(MessageRole::Assistant, 'a2'),
            new Message(MessageRole::User, 'u3'),
        ],
        tools: [],
        schema: null,
        options: null,
    );

    $captured = null;

    (new HardenDebateStep)->handle($step, function (PendingStep $passed) use (&$captured): string {
        $captured = $passed;

        return 'ok';
    });

    expect($captured)->toBeInstanceOf(PendingStep::class)
        ->and($captured->options?->maxTokens)->toBe(321)
        ->and($captured->messages)->toHaveCount(3)
        ->and($captured->messages[0]->role)->toBe(MessageRole::User)
        ->and($captured->messages[0]->content)->toBe('u2')
        ->and($captured->messages[2]->content)->toBe('u3');
});
