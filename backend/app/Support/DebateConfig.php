<?php

namespace App\Support;

class DebateConfig
{
    /**
     * @return array{
     *     enabled: bool,
     *     input_modes: list<string>,
     *     languages: list<string>,
     *     timer: array{
     *         text: array{prep_seconds: int, turn_seconds: array{opening: int, rebuttal: int, closing: int}, inactivity_cancel_minutes: int},
     *         voice: array{prep_seconds: int, turn_seconds: array{opening: int, rebuttal: int, closing: int}, inactivity_cancel_minutes: int}
     *     },
     *     xp: array{completion: int, bonus: int, bonus_threshold: int, daily_max_sessions: int, min_valid_turn_chars: int},
     *     limits: array{min_topic_chars: int, max_topic_chars: int, max_input_chars: int, max_sessions_per_day: int, max_turns: int},
     *     rubric: array{
     *         max_criterion_score: int,
     *         criteria: list<array{key: string, label: string, description: string, levels: list<array{min: int, max: int, label: string, description: string}>}>,
     *         bands: list<array{key: string, min: int, max: int, label: string}>
     *     },
     *     script: list<array{index: int, phase: string, side: string, duration_seconds: int}>,
     *     prompt_version: string,
     *     rubric_version: string
     * }
     */
    public static function payload(): array
    {
        return [
            'enabled' => (bool) config('ai.debate.enabled', true),
            'input_modes' => ['text'],
            'languages' => ['vi', 'en'],
            'timer' => self::timer(),
            'xp' => self::xp(),
            'limits' => self::limits(),
            'rubric' => self::rubric(),
            'script' => DebateScript::configPayload('text'),
            'prompt_version' => (string) config('ai.debate.prompt_version', 'debate-v1'),
            'rubric_version' => (string) config('ai.debate.rubric_version', 'debate-rubric-v1'),
        ];
    }

    /**
     * @return array{
     *     text: array{prep_seconds: int, turn_seconds: array{opening: int, rebuttal: int, closing: int}, inactivity_cancel_minutes: int},
     *     voice: array{prep_seconds: int, turn_seconds: array{opening: int, rebuttal: int, closing: int}, inactivity_cancel_minutes: int}
     * }
     */
    public static function timer(): array
    {
        return [
            'text' => self::timerForMode('text'),
            'voice' => self::timerForMode('voice'),
        ];
    }

    /**
     * @return array{completion: int, bonus: int, bonus_threshold: int, daily_max_sessions: int, min_valid_turn_chars: int}
     */
    public static function xp(): array
    {
        return [
            'completion' => (int) config('debate.xp.completion', 20),
            'bonus' => (int) config('debate.xp.bonus', 10),
            'bonus_threshold' => (int) config('debate.xp.bonus_threshold', 80),
            'daily_max_sessions' => (int) config('debate.xp.daily_max_sessions', 2),
            'min_valid_turn_chars' => (int) config('debate.xp.min_valid_turn_chars', 80),
        ];
    }

    /**
     * @return array{min_topic_chars: int, max_topic_chars: int, max_input_chars: int, max_sessions_per_day: int, max_turns: int}
     */
    public static function limits(): array
    {
        return [
            'min_topic_chars' => (int) config('debate.limits.min_topic_chars', 10),
            'max_topic_chars' => (int) config('debate.limits.max_topic_chars', 200),
            'max_input_chars' => (int) config('debate.limits.max_input_chars', 2000),
            'max_sessions_per_day' => (int) config('debate.limits.max_sessions_per_day', 15),
            'max_turns' => (int) config('debate.limits.max_turns', 6),
        ];
    }

    /**
     * @return array{
     *     max_criterion_score: int,
     *     criteria: list<array{key: string, label: string, description: string, levels: list<array{min: int, max: int, label: string, description: string}>}>,
     *     bands: list<array{key: string, min: int, max: int, label: string}>
     * }
     */
    public static function rubric(): array
    {
        /** @var array{max_criterion_score: int, criteria: list<array{key: string, label: string, description: string, levels: list<array{min: int, max: int, label: string, description: string}>}>, bands: list<array{key: string, min: int, max: int, label: string}>} $rubric */
        $rubric = config('debate.rubric', []);

        return $rubric;
    }

    /**
     * @return array{key: string, min: int, max: int, label: string}
     */
    public static function bandForScore(int $score): array
    {
        $score = max(0, min(100, $score));
        $bands = self::rubric()['bands'];

        foreach ($bands as $band) {
            if ($score >= $band['min'] && $score <= $band['max']) {
                return [
                    'key' => $band['key'],
                    'min' => $band['min'],
                    'max' => $band['max'],
                    'label' => $band['label'],
                ];
            }
        }

        $fallback = $bands[0] ?? [
            'key' => 'needs_foundation',
            'min' => 0,
            'max' => 39,
            'label' => 'Cần xây nền',
        ];

        return [
            'key' => $fallback['key'],
            'min' => $fallback['min'],
            'max' => $fallback['max'],
            'label' => $fallback['label'],
        ];
    }

    /**
     * @return array{prep_seconds: int, turn_seconds: array{opening: int, rebuttal: int, closing: int}, inactivity_cancel_minutes: int}
     */
    private static function timerForMode(string $inputMode): array
    {
        return [
            'prep_seconds' => DebateScript::prepSeconds($inputMode),
            'turn_seconds' => [
                'opening' => DebateScript::durationSeconds('opening', $inputMode),
                'rebuttal' => DebateScript::durationSeconds('rebuttal', $inputMode),
                'closing' => DebateScript::durationSeconds('closing', $inputMode),
            ],
            'inactivity_cancel_minutes' => (int) config('debate.inactivity_cancel_minutes', 30),
        ];
    }
}
