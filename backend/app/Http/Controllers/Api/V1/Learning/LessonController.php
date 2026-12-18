<?php

namespace App\Http\Controllers\Api\V1\Learning;

use App\Enums\LessonProgressStatus;
use App\Enums\LessonType;
use App\Http\Controllers\Controller;
use App\Models\Lesson;
use App\Models\UserLessonProgress;
use App\Services\Learning\LessonExerciseService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LessonController extends Controller
{
    public function __construct(
        protected LessonExerciseService $exerciseService,
    ) {}

    /**
     * Show lesson detail for learning. Correct answers are hidden for quiz and exercise questions.
     */
    public function show(Request $request, int $id): JsonResponse
    {
        $lesson = Lesson::whereHas('section.course', fn ($query) => $query->published())
            ->with('section')
            ->findOrFail($id);

        $progress = UserLessonProgress::where('user_id', $request->user()->id)
            ->where('lesson_id', $lesson->id)
            ->first();

        abort_unless(
            $progress && $progress->status !== LessonProgressStatus::Locked,
            403,
            'Bài học này đang bị khóa. Bạn cần hoàn thành các bài học trước.',
        );

        $content = $lesson->content_json ?? [];

        if (is_string($content['url'] ?? null)) {
            $content['url'] = $this->resolvePublicMediaUrl($content['url']);
        }

        if ($progress->status !== LessonProgressStatus::Passed) {
            unset($content['sample_answer']);
        }

        if ($lesson->type === LessonType::Quiz && is_array($content['questions'] ?? null)) {
            $content['questions'] = array_map(
                $this->sanitizeQuizQuestion(...),
                $content['questions'],
            );
        }

        $exerciseQuestions = $lesson->exerciseQuestions();
        $content['exercise_enabled'] = $lesson->isExerciseEnabled();
        $content['exercisable'] = $exerciseQuestions !== [];
        $content['exercise_pass_threshold'] = $lesson->exercisePassThreshold();
        $content['review_game'] = array_map(
            $this->exerciseService->sanitizeQuestion(...),
            $exerciseQuestions,
        );

        return response()->json([
            'data' => [
                'id' => $lesson->id,
                'title' => $lesson->title,
                'type' => $lesson->type->value,
                'pass_threshold' => $lesson->pass_threshold,
                'xp_reward' => $lesson->xp_reward,
                'section' => [
                    'id' => $lesson->section?->id,
                    'title' => $lesson->section?->title,
                ],
                'status' => $progress->status->value,
                'best_score' => $progress->best_score,
                'content' => $content,
            ],
        ]);
    }

    /**
     * Keep only the learner-safe fields of a quiz question.
     *
     * @return array<string, mixed>
     */
    private function sanitizeQuizQuestion(mixed $question): array
    {
        $questionData = is_array($question) ? $question : [];

        return [
            'text' => $questionData['text'] ?? '',
            'options' => $questionData['options'] ?? [],
        ];
    }

    /**
     * Resolve relative public-disk storage URLs against the backend storage base URL.
     */
    private function resolvePublicMediaUrl(string $url): string
    {
        $trimmed = trim($url);
        $publicBase = rtrim((string) config('filesystems.disks.public.url'), '/');

        if (str_starts_with($trimmed, '/storage/')) {
            return $publicBase.'/'.ltrim(substr($trimmed, strlen('/storage/')), '/');
        }

        if (str_starts_with($trimmed, '/videos/')) {
            return $publicBase.'/'.ltrim($trimmed, '/');
        }

        return $trimmed;
    }
}
