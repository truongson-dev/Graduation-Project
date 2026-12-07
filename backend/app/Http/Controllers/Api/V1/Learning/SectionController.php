<?php

namespace App\Http\Controllers\Api\V1\Learning;

use App\Enums\LessonProgressStatus;
use App\Http\Controllers\Controller;
use App\Models\Lesson;
use App\Models\Section;
use App\Models\UserLessonProgress;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SectionController extends Controller
{
    /**
     * Show section detail with lessons and user statuses.
     *
     * @response array{
     *     data: array{
     *         id: int,
     *         learning_path_id: int,
     *         title: string,
     *         subtitle: string|null,
     *         icon: string,
     *         sort_order: int,
     *         lessons: list<array{
     *             id: int,
     *             title: string,
     *             type: string,
     *             sort_order: int,
     *             pass_threshold: int,
     *             xp_reward: int,
     *             status: string,
     *             best_score: int|null,
     *             completed_at: string|null
     *         }>
     *     }
     * }
     */
    public function show(Request $request, int $id): JsonResponse
    {
        $section = Section::whereHas('course', fn ($query) => $query->published())
            ->with(['lessons' => fn ($query) => $query->reorder()->orderBy('sort_order')->orderBy('id')])
            ->findOrFail($id);
        $user = $request->user();

        $userProgress = UserLessonProgress::where('user_id', $user->id)
            ->whereIn('lesson_id', $section->lessons->pluck('id'))
            ->get()
            ->keyBy('lesson_id');

        $lessons = $section->lessons->map(function (Lesson $lesson) use ($userProgress): array {
            $progress = $userProgress->get($lesson->id);

            return [
                'id' => $lesson->id,
                'title' => $lesson->title,
                'type' => $lesson->type->value,
                'sort_order' => $lesson->sort_order,
                'pass_threshold' => $lesson->pass_threshold,
                'xp_reward' => $lesson->xp_reward,
                'status' => $progress ? $progress->status->value : LessonProgressStatus::Locked->value,
                'best_score' => $progress?->best_score,
                'completed_at' => $progress?->completed_at?->toIso8601String(),
            ];
        });

        return response()->json([
            'data' => [
                'id' => $section->id,
                'learning_path_id' => $section->course_id,
                'course_id' => $section->course_id,
                'title' => $section->title,
                'subtitle' => $section->subtitle,
                'icon' => $section->icon,
                'sort_order' => $section->sort_order,
                'lessons' => $lessons,
            ],
        ]);
    }
}
