<?php

namespace App\Http\Controllers\Api\V1\Learning;

use App\Enums\LessonProgressStatus;
use App\Enums\LessonType;
use App\Http\Controllers\Controller;
use App\Http\Requests\Learning\SubmitAttemptRequest;
use App\Models\Lesson;
use App\Models\UserLessonAttempt;
use App\Models\UserLessonProgress;
use App\Services\Learning\LessonAttemptService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LessonAttemptController extends Controller
{
    public function __construct(
        protected LessonAttemptService $attemptService,
    ) {}

    /**
     * Submit an attempt for a lesson.
     */
    public function store(SubmitAttemptRequest $request, int $id): JsonResponse
    {
        $lesson = Lesson::whereHas('section.learningPath', fn ($query) => $query->published())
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
        $request->validate([
            'question_index' => ['required', 'integer', 'min:0'],
            'answer' => ['required', 'integer', 'min:0'],
        ]);

        $lesson = Lesson::findOrFail($id);
        abort_unless($lesson->type === LessonType::Quiz, 422, 'Bài học này không phải trắc nghiệm.');
        $progress = UserLessonProgress::where('user_id', $request->user()->id)
            ->where('lesson_id', $lesson->id)
            ->first();
        abort_unless($progress && $progress->status !== LessonProgressStatus::Locked, 403, 'Bài học này đang bị khóa.');

        $question = $lesson->content_json['questions'][$request->integer('question_index')] ?? null;
        abort_unless(is_array($question), 404, 'Không tìm thấy câu hỏi.');
        $correctAnswer = (int) ($question['correct'] ?? 0);

        return response()->json([
            'data' => [
                'correct' => $request->integer('answer') === $correctAnswer,
                'correct_answer' => $correctAnswer,
                'explanation' => (string) ($question['explanation'] ?? ''),
            ],
        ]);
    }

    /**
     * Get attempt history for this lesson.
     */
    public function index(Request $request, int $id): JsonResponse
    {
        $lesson = Lesson::whereHas('section.learningPath', fn ($query) => $query->published())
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
