<?php

namespace App\Http\Controllers\Api\V1\Learning;

use App\Http\Controllers\Controller;
use App\Models\Lesson;
use App\Services\Learning\LessonExerciseService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LessonExerciseController extends Controller
{
    public function __construct(
        protected LessonExerciseService $exerciseService,
    ) {}

    /**
     * Start a post-lesson exercise attempt for the current user.
     */
    public function start(Request $request, int $id): JsonResponse
    {
        $lesson = $this->findPublishedLesson($id);

        return response()->json([
            'data' => $this->exerciseService->start($request->user(), $lesson),
        ]);
    }

    /**
     * Submit and grade one exercise answer immediately.
     */
    public function answer(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'attempt_id' => ['required', 'integer', 'min:1'],
            'question_index' => ['required', 'integer', 'min:0'],
            'answer' => ['present'],
        ]);

        $lesson = $this->findPublishedLesson($id);

        return response()->json([
            'data' => $this->exerciseService->answer(
                $request->user(),
                $lesson,
                (int) $validated['attempt_id'],
                (int) $validated['question_index'],
                $validated['answer'],
            ),
        ]);
    }

    /**
     * Finish the exercise attempt and update lesson progress.
     */
    public function finish(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'attempt_id' => ['required', 'integer', 'min:1'],
        ]);

        $lesson = $this->findPublishedLesson($id);

        return response()->json([
            'data' => $this->exerciseService->finish(
                $request->user(),
                $lesson,
                (int) $validated['attempt_id'],
            ),
        ]);
    }

    private function findPublishedLesson(int $id): Lesson
    {
        return Lesson::whereHas('section.course', fn ($query) => $query->published())
            ->with('section.course')
            ->findOrFail($id);
    }
}
