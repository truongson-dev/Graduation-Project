<?php

namespace App\Data\Ai;

use RuntimeException;
use Spatie\LaravelData\Data;

class AnswerFeedbackData extends Data
{
    /**
     * @param  array<int, string>  $strengths
     * @param  array<int, string>  $improvements
     */
    public function __construct(
        public int $score,
        public string $summary,
        public array $strengths,
        public array $improvements,
    ) {}

    /**
     * Build from raw structured AI agent response array.
     *
     * @param  array<string, mixed>  $data
     */
    public static function fromStructured(array $data): self
    {
        if ($data === [] || ! is_numeric($data['score'] ?? null) || blank($data['summary'] ?? null)) {
            throw new RuntimeException('AI returned an empty or invalid structured feedback response.');
        }

        $strengths = array_values(array_map(
            static fn (mixed $item): string => (string) $item,
            is_array($data['strengths'] ?? null) ? $data['strengths'] : [],
        ));

        $improvements = array_values(array_map(
            static fn (mixed $item): string => (string) $item,
            is_array($data['improvements'] ?? null) ? $data['improvements'] : [],
        ));

        return new self(
            score: max(0, min(100, (int) round((float) $data['score']))),
            summary: (string) $data['summary'],
            strengths: $strengths,
            improvements: $improvements,
        );
    }
}
