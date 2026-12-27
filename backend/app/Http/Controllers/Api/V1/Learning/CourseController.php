<?php

namespace App\Http\Controllers\Api\V1\Learning;

use App\Http\Controllers\Controller;
use App\Models\Course;
use App\Services\Learning\ProgressService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class CourseController extends Controller
{
    public function __construct(
        protected ProgressService $progressService,
    ) {}

    /**
     * List active courses for the public course catalogue.
     */
    public function publicIndex(): JsonResponse
    {
        $courses = Course::published()
            ->with('sections.lessons')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return response()->json(['data' => $courses->map(fn (Course $course) => [
            'id' => $course->id,
            'title' => $course->title,
            'slug' => $course->slug,
            'description' => $course->description,
            'subtitle' => $course->subtitle,
            'cover_image_url' => $course->cover_image_url,
            'audience' => $course->audience,
            'level' => $course->level,
            'duration' => $course->duration,
            'objectives' => $course->objectives,
            'sections' => $course->sections->map(fn ($section) => [
                'id' => $section->id,
                'title' => $section->title,
                'subtitle' => $section->subtitle,
                'lessons_count' => $section->lessons->count(),
            ])->values(),
            'sections_count' => $course->sections->count(),
            'lessons_count' => $course->sections->sum(fn ($section) => $section->lessons->count()),
            'is_active' => $course->is_active,
        ])]);
    }

    /**
     * List all active courses with user progress.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $courses = Course::published()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        $data = $courses->map(function (Course $course) use ($user) {
            $progress = $this->progressService->getCourseProgress($user, $course);

            return [
                'id' => $course->id,
                'title' => $course->title,
                'slug' => $course->slug,
                'description' => $course->description,
                'sections_count' => count($progress['sections']),
                'user_progress' => [
                    'completed_sections' => $progress['summary']['completed_sections'],
                    'total_sections' => $progress['summary']['total_sections'],
                    'percentage' => $progress['summary']['percentage'],
                ],
            ];
        });

        return response()->json(['data' => $data]);
    }

    /**
     * Register the authenticated learner for a published course.
     *
     * @response array{data: array{course_id: int, is_enrolled: bool}}
     */
    public function enroll(Request $request, string $slug): JsonResponse
    {
        $course = Course::published()->where('slug', $slug)->firstOrFail();

        DB::table('course_enrollments')->insertOrIgnore([
            'user_id' => $request->user()->id,
            'course_id' => $course->id,
            'created_at' => now(),
        ]);

        return response()->json(['data' => [
            'course_id' => $course->id,
            'is_enrolled' => true,
        ]]);
    }

    /**
     * Show course details with sections and lessons.
     */
    public function show(Request $request, string $slug): JsonResponse
    {
        $course = Course::published()
            ->where('slug', $slug)
            ->firstOrFail();

        $user = $request->user();
        $progress = $this->progressService->getCourseProgress($user, $course);

        return response()->json(['data' => $progress]);
    }
}
