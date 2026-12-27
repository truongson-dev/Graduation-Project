<?php

namespace App\Services\Learning;

use App\Ai\Agents\AnswerGrader;
use App\Ai\Support\PreflightGuard;
use App\Data\Ai\AnswerFeedbackData;
use App\Enums\LessonProgressStatus;
use App\Enums\LessonType;
use App\Http\Middleware\EnsureAiConfigured;
use App\Models\Lesson;
use App\Models\User;
use App\Models\UserLessonAttempt;
use App\Models\UserLessonProgress;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Laravel\Ai\Exceptions\RateLimitedException;
use Symfony\Component\HttpKernel\Exception\HttpException;
use Throwable;

class LessonAttemptService
{
    public function __construct(
        protected ProgressService $progressService,
        protected GamificationService $gamificationService,
        protected LessonQuizService $quizService,
        protected ?PreflightGuard $preflightGuard = null,
    ) {}

    /**
     * Submit an attempt for a lesson and calculate score/feedback.
     *
     * @param  array<string, mixed>  $input
     * @return array{
     *     attempt_id: int,
     *     score: int,
     *     passed: bool,
     *     xp_earned: int,
     *     xp_bonus: int,
     *     milestone_bonus: int,
     *     results: list<array{question_index: int, correct: bool, correct_answer: int, explanation: string}>|null,
     *     ai_feedback: array{summary: string, strengths: list<string>, improvements: list<string>}|null,
     *     next_lesson: array{id: int, title: string}|null,
     *     lives_count: int,
     *     lives_max: int,
     *     lives_refill_at: string|null
     * }
     *
     * @scramble-return array{
     *     attempt_id: int,
     *     score: int,
     *     passed: bool,
     *     xp_earned: int,
     *     xp_bonus: int,
     *     milestone_bonus: int,
     *     results: list<array{question_index: int, correct: bool, correct_answer: int, explanation: string}>|null,
     *     ai_feedback: array{summary: string, strengths: list<string>, improvements: list<string>}|null,
     *     next_lesson: array{id: int, title: string}|null,
     *     lives_count: int,
     *     lives_max: int,
     *     lives_refill_at: string|null
     * }
     */
    public function submit(User $user, Lesson $lesson, array $input): array
    {
        $lesson->loadMissing('section');

        // Preliminary checks before invoking AI (do not hold DB locks across external AI calls)
        $gamification = $this->gamificationService->getGamification($user);
        $allowZeroLives = $this->hasCompletedCheckedQuiz($lesson, $input);
        if ($gamification->lives_count <= 0 && ! $allowZeroLives) {
            throw ValidationException::withMessages([
                'lives' => ['Bạn đã hết năng lượng. Vui lòng đợi thời gian hồi phục hoặc quay lại sau.'],
            ]);
        }

        $preProgress = UserLessonProgress::firstOrCreate(
            ['user_id' => $user->id, 'lesson_id' => $lesson->id],
            ['status' => LessonProgressStatus::Locked]
        );

        if ($preProgress->status === LessonProgressStatus::Locked) {
            abort(403, 'Bài học này đang bị khóa. Bạn cần hoàn thành các bài học trước.');
        }

        [$score, $passed, $results, $aiFeedback] = $this->grade($lesson, $input);

        return DB::transaction(function () use ($user, $lesson, $input, $score, $passed, $results, $aiFeedback, $allowZeroLives): array {
            $lockedGamification = $this->gamificationService->lockUserGamification($user);
            if ($lockedGamification->lives_count <= 0 && ! $allowZeroLives) {
                throw ValidationException::withMessages([
                    'lives' => ['Bạn đã hết năng lượng. Vui lòng đợi thời gian hồi phục hoặc quay lại sau.'],
                ]);
            }

            $progress = UserLessonProgress::where('user_id', $user->id)
                ->where('lesson_id', $lesson->id)
                ->lockForUpdate()
                ->first();

            if (! $progress || $progress->status === LessonProgressStatus::Locked) {
                abort(403, 'Bài học này đang bị khóa. Bạn cần hoàn thành các bài học trước.');
            }

            if ($lesson->type === LessonType::Quiz) {
                $submittedAnswers = is_array($input['answers'] ?? null) ? $input['answers'] : [];
                $this->quizService->recordSubmissionAnswers(
                    $user,
                    $lesson,
                    $submittedAnswers,
                    is_string($input['session_id'] ?? null) ? $input['session_id'] : 'default',
                );
            }

            $maxAttemptNumber = (int) UserLessonAttempt::where('user_id', $user->id)
                ->where('lesson_id', $lesson->id)
                ->max('attempt_number');

            $attempt = UserLessonAttempt::create([
                'user_id' => $user->id,
                'lesson_id' => $lesson->id,
                'attempt_number' => $maxAttemptNumber + 1,
                'answers_json' => $input,
                'score' => $score,
                'ai_feedback' => $aiFeedback,
                'passed' => $passed,
            ]);

            $nextLesson = null;
            $xpEarned = 0;
            $xpBonus = 0;
            $milestoneBonus = 0;
            $alreadyPassed = ($progress->status === LessonProgressStatus::Passed);

            if ($passed) {
                $progress->best_score = max($progress->best_score ?? 0, $score);

                if (! $alreadyPassed) {
                    $progress->status = LessonProgressStatus::Passed;
                    $progress->completed_at = now();

                    $baseXp = (int) $lesson->xp_reward;
                    $contentJson = is_array($lesson->content_json) ? $lesson->content_json : [];
                    $sectionLessonCount = $lesson->section?->lessons()->count() ?? 0;
                    if (($contentJson['milestone_bonus_enabled'] ?? false) && $sectionLessonCount > 0 && (int) $lesson->sort_order >= $sectionLessonCount) {
                        $milestoneBonus = 10;
                    }
                    if ($lesson->type === LessonType::Quiz && ($contentJson['combo_enabled'] ?? false) && is_array($results)) {
                        $longestCombo = 0;
                        $combo = 0;
                        foreach ($results as $result) {
                            $combo = $result['correct'] ? $combo + 1 : 0;
                            $longestCombo = max($longestCombo, $combo);
                        }
                        $xpBonus = min(5, max(0, $longestCombo - 1));
                    }

                    $xpEarned = $this->gamificationService->awardXp($user, $baseXp + $xpBonus + $milestoneBonus);
                    $progress->xp_earned = $xpEarned;
                    $progress->save();

                    $next = $this->progressService->unlockNext($user, $lesson);
                    if ($next) {
                        $nextLesson = [
                            'id' => $next->id,
                            'title' => $next->title,
                        ];
                    }
                    $this->gamificationService->recordActivity($user);
                } else {
                    $progress->save();
                    $next = $this->progressService->unlockNext($user, $lesson);
                    if ($next) {
                        $nextLesson = [
                            'id' => $next->id,
                            'title' => $next->title,
                        ];
                    }
                }
            } else {
                if (! $alreadyPassed) {
                    $progress->status = LessonProgressStatus::Failed;
                }
                $progress->best_score = max($progress->best_score ?? 0, $score);
                $progress->save();
            }

            $lockedGamification->refresh();

            return [
                'attempt_id' => $attempt->id,
                'score' => $score,
                'passed' => $passed,
                'xp_earned' => $xpEarned,
                'xp_bonus' => $xpBonus,
                'milestone_bonus' => $milestoneBonus,
                'results' => $results,
                'ai_feedback' => $aiFeedback,
                'next_lesson' => $nextLesson,
                'lives_count' => $lockedGamification->lives_count,
                'lives_max' => GamificationService::MAX_LIVES,
                'lives_refill_at' => $lockedGamification->lives_refill_at?->toIso8601String(),
            ];
        });
    }

    /**
     * Determine whether a quiz submission has an answer for every question,
     * which allows recording a quiz attempt even when lives reached zero on the last question.
     *
     * @param  array<string, mixed>  $input
     */
    private function hasCompletedCheckedQuiz(Lesson $lesson, array $input): bool
    {
        if ($lesson->type !== LessonType::Quiz) {
            return false;
        }

        $questions = is_array($lesson->content_json['questions'] ?? null) ? $lesson->content_json['questions'] : [];
        $answers = is_array($input['answers'] ?? null) ? $input['answers'] : [];

        if ($questions === []) {
            return false;
        }

        foreach (array_keys($questions) as $index) {
            $answer = $answers[$index] ?? null;
            if (! is_int($answer) && ! (is_string($answer) && ctype_digit($answer))) {
                return false;
            }
        }

        return true;
    }

    /**
     * Grade an attempt according to its lesson type.
     *
     * @param  array<string, mixed>  $input
     * @return array{
     *     0: int,
     *     1: bool,
     *     2: list<array{question_index: int, correct: bool, correct_answer: int, explanation: string}>|null,
     *     3: array{summary: string, strengths: list<string>, improvements: list<string>}|null
     * }
     */
    private function grade(Lesson $lesson, array $input): array
    {
        return match ($lesson->type) {
            LessonType::Theory,
            LessonType::Video,
            LessonType::Postcard,
            LessonType::Document => [100, true, null, null],
            LessonType::Quiz => $this->gradeQuiz($lesson, $input),
            LessonType::Writing => $this->gradeWriting($lesson, $input),
        };
    }

    /**
     * Grade a quiz lesson without unsafe loose casting of empty/non-numeric answers.
     *
     * @param  array<string, mixed>  $input
     * @return array{0: int, 1: bool, 2: list<array{question_index: int, correct: bool, correct_answer: int, explanation: string}>, 3: null}
     */
    private function gradeQuiz(Lesson $lesson, array $input): array
    {
        $rawQuestions = $lesson->content_json['questions'] ?? [];
        $questions = is_array($rawQuestions) ? $rawQuestions : [];
        $rawAnswers = $input['answers'] ?? [];
        $submittedAnswers = is_array($rawAnswers) ? $rawAnswers : [];
        $totalQuestions = count($questions);
        $correctCount = 0;
        $results = [];

        foreach ($questions as $index => $q) {
            $qArray = is_array($q) ? $q : [];
            $correctIndex = (int) ($qArray['correct'] ?? 0);
            $userAnswer = $submittedAnswers[$index] ?? null;
            $isValidAnswer = is_int($userAnswer) || (is_string($userAnswer) && ctype_digit($userAnswer));
            $isCorrect = $isValidAnswer && (int) $userAnswer === $correctIndex;

            if ($isCorrect) {
                $correctCount++;
            }

            $results[] = [
                'question_index' => (int) $index,
                'correct' => $isCorrect,
                'correct_answer' => $correctIndex,
                'explanation' => is_string($qArray['explanation'] ?? null) ? $qArray['explanation'] : '',
            ];
        }

        $score = $totalQuestions > 0 ? (int) round(($correctCount / $totalQuestions) * 100) : 0;
        $passed = $score >= $lesson->pass_threshold;

        return [$score, $passed, $results, null];
    }

    /**
     * Grade a writing lesson via PreflightGuard and AnswerGrader.
     *
     * @param  array<string, mixed>  $input
     * @return array{0: int, 1: bool, 2: null, 3: array{summary: string, strengths: list<string>, improvements: list<string>}}
     */
    private function gradeWriting(Lesson $lesson, array $input): array
    {
        if (! EnsureAiConfigured::isProviderConfigured()) {
            throw new HttpException(503, 'Trợ lý AI chưa được cấu hình. Vui lòng liên hệ quản trị viên.');
        }

        $content = (string) ($input['content'] ?? '');
        $skill = $lesson->section->title ?? 'Kỹ năng mềm';
        $contentJson = $lesson->content_json ?? [];
        $promptQuestion = is_string($contentJson['prompt'] ?? null) ? $contentJson['prompt'] : $lesson->title;
        $rubric = is_string($contentJson['rubric'] ?? null) ? $contentJson['rubric'] : null;

        $preflight = $this->preflightGuard ??= app(PreflightGuard::class);
        if ($rejection = $preflight->checkFeedback($skill, $promptQuestion, $content, $rubric)) {
            throw ValidationException::withMessages([
                'content' => [$rejection],
            ]);
        }

        $grader = new AnswerGrader(
            skill: $skill,
            question: $promptQuestion,
            answer: $content,
            context: $rubric
        );

        $sections = [
            'KỸ NĂNG: '.PreflightGuard::sanitizeDelimiters($skill),
            "CÂU HỎI / TÌNH HUỐNG:\n<<<\n".PreflightGuard::sanitizeDelimiters($promptQuestion)."\n>>>",
        ];
        if ($rubric !== null) {
            $sections[] = "TIÊU CHÍ CHẤM ĐIỂM:\n<<<\n".PreflightGuard::sanitizeDelimiters($rubric)."\n>>>";
        }
        $sections[] = "CÂU TRẢ LỜI CỦA NGƯỜI HỌC:\n<<<\n".PreflightGuard::sanitizeDelimiters($content)."\n>>>";
        $promptText = implode("\n\n", $sections);

        try {
            $response = $grader->prompt($promptText);
            $feedback = AnswerFeedbackData::fromStructured($response->structured);
        } catch (Throwable $exception) {
            report($exception);

            if ($exception instanceof RateLimitedException) {
                throw new HttpException(429, 'Trợ lý AI đang bận. Vui lòng thử lại sau ít phút.', $exception);
            }

            throw new HttpException(502, 'Trợ lý AI tạm thời không phản hồi. Vui lòng thử lại.', $exception);
        }

        $score = $feedback->score;
        $passed = $score >= $lesson->pass_threshold;
        $aiFeedback = [
            'summary' => $feedback->summary,
            'strengths' => $feedback->strengths,
            'improvements' => $feedback->improvements,
        ];

        return [$score, $passed, null, $aiFeedback];
    }
}
