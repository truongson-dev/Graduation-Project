<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Move existing video checkpoints into the new post-lesson exercise.
     */
    public function up(): void
    {
        if (app()->environment('testing')) {
            return;
        }

        $lessons = DB::table('lessons')
            ->where('type', 'video')
            ->get();

        foreach ($lessons as $lesson) {
            $content = json_decode((string) $lesson->content_json, true);
            if (! is_array($content) || ! isset($content['checkpoints']) || ! is_array($content['checkpoints'])) {
                continue;
            }

            $checkpoints = array_values(array_filter($content['checkpoints'], 'is_array'));
            unset($content['checkpoints']);

            if ($checkpoints === []) {
                DB::table('lessons')
                    ->where('id', $lesson->id)
                    ->update([
                        'content_json' => json_encode($content, JSON_THROW_ON_ERROR),
                        'updated_at' => now(),
                    ]);

                continue;
            }

            $existingExercise = is_array($content['review_game'] ?? null) ? $content['review_game'] : [];
            $convertedQuestions = array_map(static function (array $checkpoint): array {
                return [
                    'type' => 'choice',
                    'question' => (string) ($checkpoint['question'] ?? ''),
                    'options' => array_values(array_map('strval', is_array($checkpoint['options'] ?? null) ? $checkpoint['options'] : [])),
                    'correct' => (int) ($checkpoint['correct'] ?? 0),
                    'explanation' => (string) ($checkpoint['explanation'] ?? ''),
                ];
            }, $checkpoints);

            $content['review_game'] = array_values(array_merge($convertedQuestions, $existingExercise));
            $content['exercise_enabled'] = true;

            DB::table('lessons')
                ->where('id', $lesson->id)
                ->update([
                    'content_json' => json_encode($content, JSON_THROW_ON_ERROR),
                    'updated_at' => now(),
                ]);
        }
    }

    /**
     * Reverse the migration by moving choice exercise questions back to checkpoints.
     */
    public function down(): void
    {
        if (app()->environment('testing')) {
            return;
        }

        $lessons = DB::table('lessons')
            ->where('type', 'video')
            ->get();

        foreach ($lessons as $lesson) {
            $content = json_decode((string) $lesson->content_json, true);
            if (! is_array($content) || ! isset($content['review_game']) || ! is_array($content['review_game'])) {
                continue;
            }

            $checkpoints = [];
            foreach ($content['review_game'] as $question) {
                if (! is_array($question) || ($question['type'] ?? null) !== 'choice') {
                    continue;
                }

                $checkpoints[] = [
                    'time_percent' => 50,
                    'question' => (string) ($question['question'] ?? ''),
                    'options' => $question['options'] ?? [],
                    'correct' => (int) ($question['correct'] ?? 0),
                    'explanation' => (string) ($question['explanation'] ?? ''),
                ];
            }

            if ($checkpoints !== []) {
                $content['checkpoints'] = $checkpoints;
            }

            unset($content['review_game'], $content['exercise_enabled']);

            DB::table('lessons')
                ->where('id', $lesson->id)
                ->update([
                    'content_json' => json_encode($content, JSON_THROW_ON_ERROR),
                    'updated_at' => now(),
                ]);
        }
    }
};
