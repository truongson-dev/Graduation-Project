<?php

namespace App\Support;

use InvalidArgumentException;

class DebateScript
{
    /**
     * Canonical six-turn debate order.
     *
     * @var list<array{index: int, phase: string, side: string}>
     */
    private const array TURNS = [
        ['index' => 1, 'phase' => 'opening', 'side' => 'pro'],
        ['index' => 2, 'phase' => 'opening', 'side' => 'con'],
        ['index' => 3, 'phase' => 'rebuttal', 'side' => 'pro'],
        ['index' => 4, 'phase' => 'rebuttal', 'side' => 'con'],
        ['index' => 5, 'phase' => 'closing', 'side' => 'pro'],
        ['index' => 6, 'phase' => 'closing', 'side' => 'con'],
    ];

    /**
     * @var list<string>
     */
    private const array SIDES = ['pro', 'con'];

    /**
     * @var list<string>
     */
    private const array PHASES = ['opening', 'rebuttal', 'closing'];

    /**
     * @var list<string>
     */
    private const array INPUT_MODES = ['text', 'voice'];

    /**
     * @return list<array{index: int, phase: string, side: string}>
     */
    public static function turns(): array
    {
        return self::TURNS;
    }

    /**
     * @return array{index: int, phase: string, side: string, speaker: string}
     */
    public static function turnFor(int $turnIndex, string $learnerSide): array
    {
        self::assertSide($learnerSide);

        $turn = self::definition($turnIndex);

        return [
            ...$turn,
            'speaker' => $turn['side'] === $learnerSide ? 'learner' : 'ai',
        ];
    }

    public static function speakerFor(int $turnIndex, string $learnerSide): string
    {
        return self::turnFor($turnIndex, $learnerSide)['speaker'];
    }

    /**
     * @return list<int>
     */
    public static function learnerTurnIndexes(string $learnerSide): array
    {
        self::assertSide($learnerSide);

        return array_values(array_map(
            static fn (array $turn): int => $turn['index'],
            array_filter(self::TURNS, static fn (array $turn): bool => $turn['side'] === $learnerSide)
        ));
    }

    public static function opponentSide(string $learnerSide): string
    {
        self::assertSide($learnerSide);

        return $learnerSide === 'pro' ? 'con' : 'pro';
    }

    public static function durationSeconds(string $phase, string $inputMode): int
    {
        if (! in_array($phase, self::PHASES, true)) {
            throw new InvalidArgumentException("Unknown debate phase [{$phase}].");
        }

        self::assertInputMode($inputMode);

        $seconds = config("debate.timer.{$inputMode}.{$phase}");

        if (! is_numeric($seconds) || (int) $seconds <= 0) {
            throw new InvalidArgumentException("Missing debate timer for [{$inputMode}.{$phase}].");
        }

        return (int) $seconds;
    }

    public static function prepSeconds(string $inputMode = 'text'): int
    {
        self::assertInputMode($inputMode);

        $seconds = config("debate.timer.{$inputMode}.prep");

        if (! is_numeric($seconds) || (int) $seconds <= 0) {
            throw new InvalidArgumentException("Missing debate prep timer for [{$inputMode}].");
        }

        return (int) $seconds;
    }

    /**
     * Build the script payload exposed to API clients.
     *
     * @return list<array{index: int, phase: string, side: string, duration_seconds: int}>
     */
    public static function configPayload(string $inputMode = 'text'): array
    {
        return array_map(
            static fn (array $turn): array => [
                ...$turn,
                'duration_seconds' => self::durationSeconds($turn['phase'], $inputMode),
            ],
            self::TURNS
        );
    }

    /**
     * @return array{index: int, phase: string, side: string}
     */
    private static function definition(int $turnIndex): array
    {
        if ($turnIndex < 1 || $turnIndex > count(self::TURNS)) {
            throw new InvalidArgumentException("Unknown debate turn index [{$turnIndex}].");
        }

        return self::TURNS[$turnIndex - 1];
    }

    private static function assertSide(string $side): void
    {
        if (! in_array($side, self::SIDES, true)) {
            throw new InvalidArgumentException("Unknown debate side [{$side}].");
        }
    }

    private static function assertInputMode(string $inputMode): void
    {
        if (! in_array($inputMode, self::INPUT_MODES, true)) {
            throw new InvalidArgumentException("Unknown debate input mode [{$inputMode}].");
        }
    }
}
