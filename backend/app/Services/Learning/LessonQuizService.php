<?php

namespace App\Services\Learning;

use App\Enums\LessonProgressStatus;
use App\Enums\LessonType;
use App\Models\Lesson;
use App\Models\LessonQuizAnswer;
use App\Models\User;
use App\Models\UserGamification;
use App\Models\UserLessonProgress;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class LessonQuizService
{
    public function __construct(
        protected GamificationService $gamificationService,
    ) {}

    /**
     * Check one quiz answer, record it idempotently, and deduct a life immediately when wrong.
     *
     * @return array<string, mixed>
     */
    public function checkAnswer(
        User $user,
        Lesson $lesson,
        int $questionIndex,
        int $answer,
        string $sessionId = 'default',
    ): array {
        $lesson->loadMissing('section.course');
        $course = $lesson->section?->course;
        abort_unless($course && $course->is_active && $course->status === 'published', 404);
        abort_unless($lesson->type === LessonType::Quiz, 422, 'Bài học này không phải trắc nghiệm.');

        $progress = UserLessonProgress::where('user_id', $user->id)
            ->where('lesson_id', $lesson->id)
            ->first();
        abort_unless($progress && $progress->status !== LessonProgressStatus::Locked, 403, 'Bài học này đang bị khóa.');

        $question = $lesson->content_json['questions'][$questionIndex] ?? null;
        abort_unless(is_array($question), 404, 'Không tìm thấy câu hỏi.');

        $sessionId = $this->normalizeSessionId($sessionId);
        $correctAnswer = (int) ($question['correct'] ?? 0);

        return DB::transaction(function () use ($user, $lesson, $questionIndex, $answer, $sessionId, $question, $correctAnswer): array {
            $existing = LessonQuizAnswer::where('user_id', $user->id)
                ->where('lesson_id', $lesson->id)
                ->where('session_id', $sessionId)
                ->where('question_index', $questionIndex)
                ->lockForUpdate()
                ->first();

            if ($existing !== null) {
                $gamification = $this->gamificationService->lockUserGamification($user);

                return $this->responsePayload(
                    $question,
                    $correctAnswer,
                    $existing->is_correct,
                    $existing->answer,
                    $gamification,
                );
            }

            $gamification = $this->gamificationService->lockUserGamification($user);

            if ($gamification->lives_count <= 0) {
                throw ValidationException::withMessages([
                    'lives' => ['Bạn đã hết năng lượng. Vui lòng đợi thời gian hồi phục hoặc quay lại sau.'],
                ]);
            }

            $isCorrect = $answer === $correctAnswer;
            $lifeConsumed = false;

            if (! $isCorrect) {
                $this->gamificationService->consumeLifeLocked($gamification);
                $lifeConsumed = true;
            }

            LessonQuizAnswer::create([
                'user_id' => $user->id,
                'lesson_id' => $lesson->id,
                'session_id' => $sessionId,
                'question_index' => $questionIndex,
                'answer' => $answer,
                'is_correct' => $isCorrect,
                'life_consumed' => $lifeConsumed,
            ]);

            return $this->responsePayload($question, $correctAnswer, $isCorrect, $answer, $gamification);
        });
    }

    /**
     * Record and deduct lives for any submitted quiz answers that were not checked one by one.
     *
     * @param  array<int|string, mixed>  $answers
     */
    public function recordSubmissionAnswers(
        User $user,
        Lesson $lesson,
        array $answers,
        string $sessionId = 'default',
    ): void {
        if ($answers === []) {
            return;
        }

        $questions = is_array($lesson->content_json['questions'] ?? null)
            ? $lesson->content_json['questions']
            : [];
        $sessionId = $this->normalizeSessionId($sessionId);
        $gamification = null;

        foreach ($questions as $index => $question) {
            if (! array_key_exists($index, $answers) || ! is_array($question)) {
                continue;
            }

            $existing = LessonQuizAnswer::where('user_id', $user->id)
                ->where('lesson_id', $lesson->id)
                ->where('session_id', $sessionId)
                ->where('question_index', $index)
                ->lockForUpdate()
                ->first();

            if ($existing !== null) {
                continue;
            }

            $rawAnswer = $answers[$index];
            $isValid = is_int($rawAnswer) || (is_string($rawAnswer) && ctype_digit($rawAnswer));
            $normalizedAnswer = $isValid ? (int) $rawAnswer : -1;
            $isCorrect = $isValid && $normalizedAnswer === (int) ($question['correct'] ?? 0);

            $lifeConsumed = false;
            if (! $isCorrect) {
                $gamification ??= $this->gamificationService->lockUserGamification($user);
                if ($gamification->lives_count > 0) {
                    $this->gamificationService->consumeLifeLocked($gamification);
                    $lifeConsumed = true;
                }
            }

            LessonQuizAnswer::create([
                'user_id' => $user->id,
                'lesson_id' => $lesson->id,
                'session_id' => $sessionId,
                'question_index' => $index,
                'answer' => $normalizedAnswer,
                'is_correct' => $isCorrect,
                'life_consumed' => $lifeConsumed,
            ]);
        }
    }

    private function normalizeSessionId(string $sessionId): string
    {
        $trimmed = trim($sessionId);

        return $trimmed === '' ? 'default' : mb_substr($trimmed, 0, 64);
    }

    /**
     * @return array<string, mixed>
     */
    private function responsePayload(
        array $question,
        int $correctAnswer,
        bool $isCorrect,
        int $userAnswer,
        UserGamification $gamification,
    ): array {
        return [
            'correct' => $isCorrect,
            'correct_answer' => $correctAnswer,
            'selected_answer' => $userAnswer,
            'explanation' => (string) ($question['explanation'] ?? ''),
            'lives_count' => $gamification->lives_count,
            'lives_max' => GamificationService::MAX_LIVES,
            'lives_refill_at' => $gamification->lives_refill_at?->toIso8601String(),
            'is_out_of_lives' => $gamification->lives_count <= 0,
        ];
    }
}
