<?php

namespace App\Http\Controllers\Api\V1\Learning;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Services\Learning\ProgressService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProgressController extends Controller
{
    public function __construct(
        protected ProgressService $progressService,
    ) {}

    /**
     * Get overall learning progress summary for the user.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $course = Course::published()
            ->where('slug', 'ky-nang-mem')
            ->first()
            ?? Course::published()->orderBy('sort_order')->orderBy('id')->first();

        if (! $course) {
            return response()->json([
                'data' => [
                    'completed_sections' => 0,
                    'total_sections' => 0,
                    'completed_lessons' => 0,
                    'total_lessons' => 0,
                    'percentage' => 0,
                    'next_lesson' => null,
                ],
            ]);
        }

        $progress = $this->progressService->getCourseProgress($user, $course);

        return response()->json([
            'data' => array_merge([
                'course_title' => $course->title,
                'course_slug' => $course->slug,
            ], $progress['summary']),
        ]);
    }
}
