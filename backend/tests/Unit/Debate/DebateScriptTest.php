<?php

use App\Support\DebateScript;

it('exposes the six-turn script in the agreed order', function () {
    expect(DebateScript::turns())->toBe([
        ['index' => 1, 'phase' => 'opening', 'side' => 'pro'],
        ['index' => 2, 'phase' => 'opening', 'side' => 'con'],
        ['index' => 3, 'phase' => 'rebuttal', 'side' => 'pro'],
        ['index' => 4, 'phase' => 'rebuttal', 'side' => 'con'],
        ['index' => 5, 'phase' => 'closing', 'side' => 'pro'],
        ['index' => 6, 'phase' => 'closing', 'side' => 'con'],
    ]);
});

it('assigns the speaker from the learner side', function () {
    expect(DebateScript::speakerFor(1, 'pro'))->toBe('learner')
        ->and(DebateScript::speakerFor(2, 'pro'))->toBe('ai')
        ->and(DebateScript::speakerFor(3, 'pro'))->toBe('learner')
        ->and(DebateScript::speakerFor(4, 'pro'))->toBe('ai')
        ->and(DebateScript::speakerFor(5, 'pro'))->toBe('learner')
        ->and(DebateScript::speakerFor(6, 'pro'))->toBe('ai')
        ->and(DebateScript::speakerFor(1, 'con'))->toBe('ai')
        ->and(DebateScript::speakerFor(2, 'con'))->toBe('learner')
        ->and(DebateScript::speakerFor(6, 'con'))->toBe('learner');
});

it('returns the learner turn indexes for each side', function () {
    expect(DebateScript::learnerTurnIndexes('pro'))->toBe([1, 3, 5])
        ->and(DebateScript::learnerTurnIndexes('con'))->toBe([2, 4, 6]);
});

it('returns the opponent side and full turn payload', function () {
    expect(DebateScript::opponentSide('pro'))->toBe('con')
        ->and(DebateScript::opponentSide('con'))->toBe('pro')
        ->and(DebateScript::turnFor(2, 'pro'))->toBe([
            'index' => 2,
            'phase' => 'opening',
            'side' => 'con',
            'speaker' => 'ai',
        ]);
});

it('calculates turn durations from config for each input mode', function () {
    expect(DebateScript::durationSeconds('opening', 'text'))->toBe(180)
        ->and(DebateScript::durationSeconds('rebuttal', 'text'))->toBe(180)
        ->and(DebateScript::durationSeconds('closing', 'text'))->toBe(120)
        ->and(DebateScript::durationSeconds('opening', 'voice'))->toBe(60)
        ->and(DebateScript::durationSeconds('closing', 'voice'))->toBe(45);

    config(['debate.timer.text.opening' => 200]);

    expect(DebateScript::durationSeconds('opening', 'text'))->toBe(200);
});

it('rejects unknown turn indexes, sides, and phases', function () {
    expect(fn () => DebateScript::turnFor(0, 'pro'))->toThrow(InvalidArgumentException::class)
        ->and(fn () => DebateScript::turnFor(7, 'pro'))->toThrow(InvalidArgumentException::class)
        ->and(fn () => DebateScript::speakerFor(1, 'neutral'))->toThrow(InvalidArgumentException::class)
        ->and(fn () => DebateScript::durationSeconds('unknown', 'text'))->toThrow(InvalidArgumentException::class);
});
