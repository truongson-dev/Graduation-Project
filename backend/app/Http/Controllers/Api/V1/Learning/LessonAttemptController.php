<?php

namespace App\Http\Controllers\Api\V1\Learning;

use App\Http\Controllers\Controller;
use App\Http\Requests\Learning\SubmitAttemptRequest;
use App\Models\Lesson;
use App\Models\UserLessonAttempt;
use App\Services\Learning\LessonAttemptService;
use App\Services\Learning\LessonQuizService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LessonAttemptController extends Controller
{
    public function __construct(
        protected LessonAttemptService $attemptService,
        protected LessonQuizService $quizService,
    ) {}

    /**
     * Submit an attempt for a lesson.
     */
    public function store(SubmitAttemptRequest $request, int $id): JsonResponse
    {
        $lesson = Lesson::whereHas('section.course', fn ($query) => $query->published())
            ->with('section')
            ->findOrFail($id);
        $user = $request->user();

        $result = $this->attemptService->submit($user, $lesson, $request->validated());

        return response()->json([
            'data' => $result,
        ]);
    }

    /** Check one quiz answer before the learner moves to the next question. */
    public function checkAnswer(Request $request, int $id): JsonResponse
    {
        $validated = $request->validate([
            'question_index' => ['required', 'integer', 'min:0'],
            'answer' => ['required', 'integer', 'min:0'],
            'session_id' => ['nullable', 'string', 'max:64'],
        ]);

        $lesson = Lesson::findOrFail($id);

        return response()->json([
            'data' => $this->quizService->checkAnswer(
                $request->user(),
                $lesson,
                (int) $validated['question_index'],
                (int) $validated['answer'],
                is_string($validated['session_id'] ?? null) ? $validated['session_id'] : 'default',
            ),
        ]);
    }

    /**
     * Get attempt history for this lesson.
     */
    public function index(Request $request, int $id): JsonResponse
    {
        $lesson = Lesson::whereHas('section.course', fn ($query) => $query->published())
            ->findOrFail($id);

        $perPage = max(1, min($request->integer('per_page', 20), 100));

        $user = $request->user();
        $attempts = UserLessonAttempt::where('user_id', $user->id)
            ->where('lesson_id', $lesson->id)
            ->orderByDesc('attempt_number')
            ->paginate($perPage);

        return response()->json($attempts);
    }
}
