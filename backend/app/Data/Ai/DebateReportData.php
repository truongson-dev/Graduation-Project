<?php

namespace App\Data\Ai;

use RuntimeException;
use Spatie\LaravelData\Data;

class DebateReportData extends Data
{
    /**
     * @param  array{logic_structure: array{score: int, comment: string}, evidence: array{score: int, comment: string}, rebuttal: array{score: int, comment: string}, expression: array{score: int, comment: string}}  $criteria
     * @param  list<string>  $strengths
     * @param  list<string>  $improvements
     * @param  list<string>  $actionable_tips
     * @param  list<array{turn_index: int, quote: string, highlight: string, suggestion: string}>  $turn_comments
     * @param  list<array{turn_index: int, type: string, quote: string, explanation: string, fix: string}>  $fallacies
     */
    public function __construct(
        public string $summary,
        public array $criteria,
        public array $strengths,
        public array $improvements,
        public array $actionable_tips,
        public array $turn_comments,
        public array $fallacies,
        public string $rewrite_suggestion,
        public string $time_management_comment,
    ) {}

    /**
     * Build and normalize the raw structured AI judge response.
     *
     * @param  array<string, mixed>  $data
     */
    public static function fromStructured(array $data): self
    {
        if ($data === [] || ! is_array($data['criteria'] ?? null)) {
            throw new RuntimeException('AI returned an empty or invalid structured debate report response.');
        }

        $criteria = [];

        foreach (['logic_structure', 'evidence', 'rebuttal', 'expression'] as $key) {
            $raw = $data['criteria'][$key] ?? null;

            if (! is_array($raw) || ! array_key_exists('score', $raw) || ! is_numeric($raw['score'])) {
                throw new RuntimeException("AI debate report criteria [{$key}] is missing or invalid.");
            }

            $criteria[$key] = [
                'score' => max(0, min(25, (int) round((float) $raw['score']))),
                'comment' => (string) ($raw['comment'] ?? ''),
            ];
        }

        $toStringList = static function (mixed $value): array {
            if (! is_array($value)) {
                return [];
            }

            return array_values(array_filter(
                array_map(static fn (mixed $item): string => trim((string) $item), $value),
                static fn (string $item): bool => $item !== ''
            ));
        };

        $turnComments = [];

        foreach (is_array($data['turn_comments'] ?? null) ? $data['turn_comments'] : [] as $item) {
            if (! is_array($item) || ! is_numeric($item['turn_index'] ?? null)) {
                continue;
            }

            $turnComments[] = [
                'turn_index' => (int) $item['turn_index'],
                'quote' => (string) ($item['quote'] ?? ''),
                'highlight' => (string) ($item['highlight'] ?? ''),
                'suggestion' => (string) ($item['suggestion'] ?? ''),
            ];
        }

        $fallacies = [];

        foreach (is_array($data['fallacies'] ?? null) ? $data['fallacies'] : [] as $item) {
            if (! is_array($item) || ! is_numeric($item['turn_index'] ?? null)) {
                continue;
            }

            $fallacies[] = [
                'turn_index' => (int) $item['turn_index'],
                'type' => (string) ($item['type'] ?? ''),
                'quote' => (string) ($item['quote'] ?? ''),
                'explanation' => (string) ($item['explanation'] ?? ''),
                'fix' => (string) ($item['fix'] ?? ''),
            ];
        }

        return new self(
            summary: (string) ($data['summary'] ?? ''),
            criteria: $criteria,
            strengths: array_slice($toStringList($data['strengths'] ?? []), 0, 4),
            improvements: array_slice($toStringList($data['improvements'] ?? []), 0, 4),
            actionable_tips: array_slice($toStringList($data['actionable_tips'] ?? []), 0, 4),
            turn_comments: $turnComments,
            fallacies: $fallacies,
            rewrite_suggestion: (string) ($data['rewrite_suggestion'] ?? ''),
            time_management_comment: (string) ($data['time_management_comment'] ?? ''),
        );
    }

    public function overallScore(): int
    {
        $total = 0;

        foreach (['logic_structure', 'evidence', 'rebuttal', 'expression'] as $key) {
            $total += max(0, min(25, (int) ($this->criteria[$key]['score'] ?? 0)));
        }

        return max(0, min(100, $total));
    }
}
