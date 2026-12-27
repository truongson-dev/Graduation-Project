<?php

namespace App\Services\Learning;

use App\Enums\LessonProgressStatus;
use App\Models\Lesson;
use App\Models\LessonExerciseAnswer;
use App\Models\LessonExerciseAttempt;
use App\Models\User;
use App\Models\UserGamification;
use App\Models\UserLessonAttempt;
use App\Models\UserLessonProgress;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class LessonExerciseService
{
    public function __construct(
        protected GamificationService $gamificationService,
        protected ProgressService $progressService,
    ) {}

    /**
     * Start a new post-lesson exercise attempt and return sanitized questions.
     *
     * @return array<string, mixed>
     */
    public function start(User $user, Lesson $lesson): array
    {
        $this->assertExerciseAvailable($user, $lesson);

        $questions = $lesson->exerciseQuestions();
        $gamification = $this->gamificationService->getGamification($user);

        if ($gamification->lives_count <= 0) {
            throw ValidationException::withMessages([
                'lives' => ['Bạn đã hết năng lượng. Vui lòng đợi thời gian hồi phục hoặc quay lại sau.'],
            ]);
        }

        $attempt = LessonExerciseAttempt::create([
            'user_id' => $user->id,
            'lesson_id' => $lesson->id,
            'status' => LessonExerciseAttempt::STATUS_IN_PROGRESS,
            'total_questions' => count($questions),
        ]);

        return array_merge([
            'attempt_id' => $attempt->id,
            'total_questions' => count($questions),
            'questions' => array_map($this->sanitizeQuestion(...), $questions),
        ], $this->livesData($gamification));
    }

    /**
     * Grade one answer server-side, deducting a life immediately when it is wrong.
     *
     * @return array<string, mixed>
     */
    public function answer(
        User $user,
        Lesson $lesson,
        int $attemptId,
        int $questionIndex,
        mixed $answer,
    ): array {
        $this->assertExerciseAvailable($user, $lesson);

        $questions = $lesson->exerciseQuestions();
        $question = $questions[$questionIndex] ?? null;
        abort_unless(is_array($question), 404, 'Không tìm thấy câu hỏi.');

        return DB::transaction(function () use ($user, $lesson, $attemptId, $questionIndex, $answer, $question, $questions): array {
            $attempt = LessonExerciseAttempt::where('id', $attemptId)
                ->where('user_id', $user->id)
                ->where('lesson_id', $lesson->id)
                ->lockForUpdate()
                ->first();

            abort_unless($attempt !== null, 404, 'Không tìm thấy lượt làm bài.');

            $existing = LessonExerciseAnswer::where('attempt_id', $attempt->id)
                ->where('question_index', $questionIndex)
                ->first();

            if ($existing !== null) {
                $gamification = $this->gamificationService->lockUserGamification($user);

                return $this->answerPayload(
                    $question,
                    $existing->is_correct,
                    $existing->answer_json['value'] ?? null,
                    $gamification,
                    $attempt,
                    $questionIndex,
                    count($questions),
                );
            }

            if ($attempt->status === LessonExerciseAttempt::STATUS_OUT_OF_LIVES) {
                throw ValidationException::withMessages([
                    'lives' => ['Bạn đã hết năng lượng. Vui lòng đợi thời gian hồi phục hoặc quay lại sau.'],
                ]);
            }

            if ($attempt->status !== LessonExerciseAttempt::STATUS_IN_PROGRESS) {
                throw ValidationException::withMessages([
                    'attempt' => ['Lượt làm bài đã kết thúc.'],
                ]);
            }

            $gamification = $this->gamificationService->lockUserGamification($user);

            if ($gamification->lives_count <= 0) {
                $attempt->update(['status' => LessonExerciseAttempt::STATUS_OUT_OF_LIVES]);

                throw ValidationException::withMessages([
                    'lives' => ['Bạn đã hết năng lượng. Vui lòng đợi thời gian hồi phục hoặc quay lại sau.'],
                ]);
            }

            $isCorrect = $this->gradeAnswer($question, $answer);
            $lifeConsumed = false;

            if (! $isCorrect) {
                $this->gamificationService->consumeLifeLocked($gamification);
                $lifeConsumed = true;
            }

            LessonExerciseAnswer::create([
                'attempt_id' => $attempt->id,
                'question_index' => $questionIndex,
                'answer_json' => ['value' => $answer],
                'is_correct' => $isCorrect,
                'life_consumed' => $lifeConsumed,
            ]);

            $attempt->increment($isCorrect ? 'correct_count' : 'wrong_count');

            $answeredCount = LessonExerciseAnswer::where('attempt_id', $attempt->id)->count();
            if ($gamification->lives_count <= 0 && $answeredCount < count($questions)) {
                $attempt->update(['status' => LessonExerciseAttempt::STATUS_OUT_OF_LIVES]);
            }

            return $this->answerPayload(
                $question,
                $isCorrect,
                $answer,
                $gamification,
                $attempt->refresh(),
                $questionIndex,
                count($questions),
            );
        });
    }

    /**
     * Finalize the exercise attempt, grade the whole exercise, and update lesson progress.
     *
     * @return array<string, mixed>
     */
    public function finish(User $user, Lesson $lesson, int $attemptId): array
    {
        $lesson->loadMissing('section');
        $this->assertExerciseAvailable($user, $lesson);

        return DB::transaction(function () use ($user, $lesson, $attemptId): array {
            $attempt = LessonExerciseAttempt::where('id', $attemptId)
                ->where('user_id', $user->id)
                ->where('lesson_id', $lesson->id)
                ->lockForUpdate()
                ->first();

            abort_unless($attempt !== null, 404, 'Không tìm thấy lượt làm bài.');

            $questions = $lesson->exerciseQuestions();
            $totalQuestions = count($questions);

            if ($attempt->status === LessonExerciseAttempt::STATUS_COMPLETED && $attempt->user_lesson_attempt_id !== null) {
                return $this->existingFinishResult($user, $lesson, $attempt, $questions);
            }

            if ($attempt->status === LessonExerciseAttempt::STATUS_OUT_OF_LIVES) {
                throw ValidationException::withMessages([
                    'lives' => ['Bạn đã hết năng lượng. Vui lòng đợi thời gian hồi phục hoặc quay lại sau.'],
                ]);
            }

            if ($attempt->status !== LessonExerciseAttempt::STATUS_IN_PROGRESS) {
                throw ValidationException::withMessages([
                    'attempt' => ['Lượt làm bài đã kết thúc.'],
                ]);
            }

            $answers = LessonExerciseAnswer::where('attempt_id', $attempt->id)
                ->orderBy('question_index')
                ->get()
                ->keyBy('question_index');

            if ($answers->count() < $totalQuestions) {
                throw ValidationException::withMessages([
                    'answers' => ['Bạn cần trả lời hết các câu hỏi trước khi nộp bài.'],
                ]);
            }

            $correctCount = $answers->where('is_correct', true)->count();
            $wrongCount = $totalQuestions - $correctCount;
            $score = $totalQuestions > 0 ? (int) round(($correctCount / $totalQuestions) * 100) : 0;
            $passed = $score >= $lesson->exercisePassThreshold();

            $progress = UserLessonProgress::where('user_id', $user->id)
                ->where('lesson_id', $lesson->id)
                ->lockForUpdate()
                ->first();

            if (! $progress || $progress->status === LessonProgressStatus::Locked) {
                abort(403, 'Bài học này đang bị khóa. Bạn cần hoàn thành các bài học trước.');
            }

            abort_unless(
                $progress->status === LessonProgressStatus::Passed,
                403,
                'Bạn cần hoàn thành bài học trước khi làm bài tập.',
            );

            $maxAttemptNumber = (int) UserLessonAttempt::where('user_id', $user->id)
                ->where('lesson_id', $lesson->id)
                ->max('attempt_number');

            $userAttempt = UserLessonAttempt::create([
                'user_id' => $user->id,
                'lesson_id' => $lesson->id,
                'attempt_number' => $maxAttemptNumber + 1,
                'answers_json' => [
                    'exercise_attempt_id' => $attempt->id,
                    'answers' => $answers->map(fn (LessonExerciseAnswer $item): mixed => $item->answer_json['value'] ?? null)->all(),
                ],
                'score' => $score,
                'passed' => $passed,
            ]);

            $attempt->update([
                'status' => LessonExerciseAttempt::STATUS_COMPLETED,
                'correct_count' => $correctCount,
                'wrong_count' => $wrongCount,
                'score' => $score,
                'passed' => $passed,
                'user_lesson_attempt_id' => $userAttempt->id,
                'finished_at' => now(),
            ]);

            $nextLesson = null;
            $xpEarned = 0;
            $milestoneBonus = 0;
            $alreadyPassed = $progress->status === LessonProgressStatus::Passed;

            if ($passed) {
                $progress->best_score = max($progress->best_score ?? 0, $score);

                if (! $alreadyPassed) {
                    $progress->status = LessonProgressStatus::Passed;
                    $progress->completed_at = now();

                    $baseXp = (int) $lesson->xp_reward;
                    $sectionLessonCount = $lesson->section?->lessons()->count() ?? 0;
                    if (($lesson->content_json['milestone_bonus_enabled'] ?? false) && $sectionLessonCount > 0 && (int) $lesson->sort_order >= $sectionLessonCount) {
                        $milestoneBonus = 10;
                    }

                    $xpEarned = $this->gamificationService->awardXp($user, $baseXp + $milestoneBonus);
                    $progress->xp_earned = $xpEarned;
                    $progress->save();

                    $next = $this->progressService->unlockNext($user, $lesson);
                    if ($next) {
                        $nextLesson = ['id' => $next->id, 'title' => $next->title];
                    }
                    $this->gamificationService->recordActivity($user);
                } else {
                    $progress->save();
                    $next = $this->progressService->unlockNext($user, $lesson);
                    if ($next) {
                        $nextLesson = ['id' => $next->id, 'title' => $next->title];
                    }
                }
            } else {
                if (! $alreadyPassed) {
                    $progress->status = LessonProgressStatus::Failed;
                }
                $progress->best_score = max($progress->best_score ?? 0, $score);
                $progress->save();
            }

            $gamification = $this->gamificationService->lockUserGamification($user);
            $results = $this->buildResults($questions, $answers);

            return array_merge([
                'attempt_id' => $userAttempt->id,
                'exercise_attempt_id' => $attempt->id,
                'score' => $score,
                'passed' => $passed,
                'xp_earned' => $xpEarned,
                'xp_bonus' => 0,
                'milestone_bonus' => $milestoneBonus,
                'results' => $results,
                'ai_feedback' => null,
                'next_lesson' => $nextLesson,
                'correct_count' => $correctCount,
                'wrong_count' => $wrongCount,
                'total_questions' => $totalQuestions,
                'attempt_status' => LessonExerciseAttempt::STATUS_COMPLETED,
            ], $this->livesData($gamification));
        });
    }

    /**
     * @return array<string, mixed>
     */
    private function existingFinishResult(
        User $user,
        Lesson $lesson,
        LessonExerciseAttempt $attempt,
        array $questions,
    ): array {
        $answers = LessonExerciseAnswer::where('attempt_id', $attempt->id)
            ->orderBy('question_index')
            ->get()
            ->keyBy('question_index');

        $progress = UserLessonProgress::where('user_id', $user->id)
            ->where('lesson_id', $lesson->id)
            ->first();
        $gamification = $this->gamificationService->lockUserGamification($user);

        return array_merge([
            'attempt_id' => $attempt->user_lesson_attempt_id,
            'exercise_attempt_id' => $attempt->id,
            'score' => $attempt->score,
            'passed' => $attempt->passed,
            'xp_earned' => 0,
            'xp_bonus' => 0,
            'milestone_bonus' => 0,
            'results' => $this->buildResults($questions, $answers),
            'ai_feedback' => null,
            'next_lesson' => null,
            'correct_count' => $attempt->correct_count,
            'wrong_count' => $attempt->wrong_count,
            'total_questions' => $attempt->total_questions,
            'attempt_status' => LessonExerciseAttempt::STATUS_COMPLETED,
            'best_score' => $progress?->best_score,
        ], $this->livesData($gamification));
    }

    /**
     * @param  Collection<int, LessonExerciseAnswer>  $answers
     * @return list<array{question_index: int, correct: bool, correct_answer: mixed, explanation: string}>
     */
    private function buildResults(array $questions, $answers): array
    {
        $results = [];

        foreach ($questions as $index => $question) {
            $answer = $answers->get($index);
            $questionData = is_array($question) ? $question : [];
            $results[] = [
                'question_index' => (int) $index,
                'correct' => (bool) ($answer?->is_correct ?? false),
                'correct_answer' => $this->correctAnswerFor($questionData),
                'explanation' => is_string($questionData['explanation'] ?? null) ? $questionData['explanation'] : '',
            ];
        }

        return $results;
    }

    /**
     * @return array<string, mixed>
     */
    private function answerPayload(
        array $question,
        bool $isCorrect,
        mixed $answer,
        UserGamification $gamification,
        LessonExerciseAttempt $attempt,
        int $questionIndex,
        int $totalQuestions,
    ): array {
        $answeredCount = LessonExerciseAnswer::where('attempt_id', $attempt->id)->count();
        $correctCount = LessonExerciseAnswer::where('attempt_id', $attempt->id)
            ->where('is_correct', true)
            ->count();

        return array_merge([
            'question_index' => $questionIndex,
            'correct' => $isCorrect,
            'correct_answer' => $this->correctAnswerFor($question),
            'explanation' => is_string($question['explanation'] ?? null) ? $question['explanation'] : '',
            'selected_answer' => $answer,
            'attempt_id' => $attempt->id,
            'answered_count' => $answeredCount,
            'correct_count' => $correctCount,
            'total_questions' => $totalQuestions,
            'attempt_status' => $attempt->status,
            'is_out_of_lives' => $gamification->lives_count <= 0
                && $attempt->status === LessonExerciseAttempt::STATUS_OUT_OF_LIVES,
        ], $this->livesData($gamification));
    }

    /**
     * @return array{lives_count: int, lives_max: int, lives_refill_at: string|null}
     */
    private function livesData(UserGamification $gamification): array
    {
        return [
            'lives_count' => $gamification->lives_count,
            'lives_max' => GamificationService::MAX_LIVES,
            'lives_refill_at' => $gamification->lives_refill_at?->toIso8601String(),
        ];
    }

    /**
     * Keep only the learner-safe fields of an exercise question.
     *
     * @return array<string, mixed>
     */
    public function sanitizeQuestion(array $question): array
    {
        $type = (string) ($question['type'] ?? 'choice');
        if (! in_array($type, ['choice', 'true_false', 'fill_blank', 'arrange', 'match'], true)) {
            $type = 'choice';
        }

        $base = [
            'type' => $type,
            'question' => (string) ($question['question'] ?? ''),
        ];

        return match ($type) {
            'true_false', 'fill_blank' => $base,
            'arrange' => $base + [
                'items' => array_values(array_map('strval', is_array($question['items'] ?? null) ? $question['items'] : [])),
            ],
            'match' => $base + $this->sanitizedMatchPairs($question),
            default => $base + [
                'options' => array_values(array_map(
                    'strval',
                    is_array($question['options'] ?? null) ? $question['options'] : [],
                )),
            ],
        };
    }

    /**
     * @return array{left_items: list<string>, right_items: list<string>}
     */
    private function sanitizedMatchPairs(array $question): array
    {
        $pairs = is_array($question['pairs'] ?? null) ? $question['pairs'] : [];
        $leftItems = [];
        $rightItems = [];

        foreach ($pairs as $pair) {
            if (! is_array($pair)) {
                continue;
            }
            $leftItems[] = (string) ($pair['left'] ?? '');
            $rightItems[] = (string) ($pair['right'] ?? '');
        }

        if (count($rightItems) > 1) {
            $rightItems = array_merge(array_slice($rightItems, 1), array_slice($rightItems, 0, 1));
        }

        return [
            'left_items' => $leftItems,
            'right_items' => $rightItems,
        ];
    }

    private function gradeAnswer(array $question, mixed $answer): bool
    {
        $type = (string) ($question['type'] ?? 'choice');

        return match ($type) {
            'true_false' => $this->normalizeBool($answer) === filter_var($question['correct'] ?? false, FILTER_VALIDATE_BOOLEAN),
            'fill_blank' => $this->gradeFillBlank($question, $answer),
            'arrange' => $this->gradeArrange($question, $answer),
            'match' => $this->gradeMatch($question, $answer),
            default => $this->gradeChoice($question, $answer),
        };
    }

    private function gradeChoice(array $question, mixed $answer): bool
    {
        if (is_string($answer) && ctype_digit($answer)) {
            $answer = (int) $answer;
        }

        return is_int($answer) && $answer === (int) ($question['correct'] ?? 0);
    }

    private function gradeFillBlank(array $question, mixed $answer): bool
    {
        if (! is_string($answer) && ! is_numeric($answer)) {
            return false;
        }

        $normalized = mb_strtolower(trim((string) $answer));
        if ($normalized === '') {
            return false;
        }

        $accepted = [(string) ($question['answer'] ?? '')];
        if (is_array($question['accepted_answers'] ?? null)) {
            foreach ($question['accepted_answers'] as $item) {
                if (is_string($item) && trim($item) !== '') {
                    $accepted[] = $item;
                }
            }
        }

        foreach ($accepted as $item) {
            if (mb_strtolower(trim($item)) === $normalized) {
                return true;
            }
        }

        return false;
    }

    private function gradeArrange(array $question, mixed $answer): bool
    {
        if (! is_array($answer)) {
            return false;
        }

        $expected = is_array($question['correct_order'] ?? null) ? $question['correct_order'] : [];
        $submitted = array_values(array_map('strval', $answer));
        $expected = array_values(array_map('strval', $expected));

        return $expected !== [] && $submitted === $expected;
    }

    private function gradeMatch(array $question, mixed $answer): bool
    {
        if (! is_array($answer)) {
            return false;
        }

        $expected = [];
        foreach (is_array($question['pairs'] ?? null) ? $question['pairs'] : [] as $pair) {
            if (is_array($pair)) {
                $expected[] = (string) ($pair['right'] ?? '');
            }
        }

        $submitted = array_values(array_map('strval', $answer));

        return $expected !== [] && $submitted === $expected;
    }

    private function normalizeBool(mixed $value): ?bool
    {
        if (is_bool($value)) {
            return $value;
        }
        if ($value === 1 || $value === '1' || $value === 'true') {
            return true;
        }
        if ($value === 0 || $value === '0' || $value === 'false') {
            return false;
        }

        return null;
    }

    private function correctAnswerFor(array $question): mixed
    {
        return match ((string) ($question['type'] ?? 'choice')) {
            'true_false' => filter_var($question['correct'] ?? false, FILTER_VALIDATE_BOOLEAN),
            'fill_blank' => (string) ($question['answer'] ?? ''),
            'arrange' => array_values(array_map('strval', is_array($question['correct_order'] ?? null) ? $question['correct_order'] : [])),
            'match' => array_values(array_map(
                static fn (mixed $pair): string => is_array($pair) ? (string) ($pair['right'] ?? '') : '',
                is_array($question['pairs'] ?? null) ? $question['pairs'] : [],
            )),
            default => (int) ($question['correct'] ?? 0),
        };
    }

    private function assertExerciseAvailable(User $user, Lesson $lesson): void
    {
        $lesson->loadMissing('section.course');

        $course = $lesson->section?->course;
        abort_unless($course && $course->is_active && $course->status === 'published', 404);
        abort_unless($lesson->isExerciseEnabled() && $lesson->exerciseQuestions() !== [], 404, 'Bài học này không có bài tập.');

        $progress = UserLessonProgress::where('user_id', $user->id)
            ->where('lesson_id', $lesson->id)
            ->first();

        if (! $progress || $progress->status === LessonProgressStatus::Locked) {
            abort(403, 'Bài học này đang bị khóa. Bạn cần hoàn thành các bài học trước.');
        }

        abort_unless(
            $progress->status === LessonProgressStatus::Passed,
            403,
            'Bạn cần hoàn thành bài học trước khi làm bài tập.',
        );
    }
}
