<?php

namespace App\Http\Controllers\Api\V1\Learning;

use App\Http\Controllers\Controller;
use App\Models\LearningPath;
use App\Services\Learning\ProgressService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LearningPathController extends Controller
{
    public function __construct(
        protected ProgressService $progressService,
    ) {}

    /**
     * List active courses for the public course catalogue.
     */
    public function publicIndex(): JsonResponse
    {
        $paths = LearningPath::published()
            ->with('sections.lessons')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        return response()->json(['data' => $paths->map(fn (LearningPath $path) => [
            'id' => $path->id,
            'title' => $path->title,
            'slug' => $path->slug,
            'description' => $path->description,
            'subtitle' => $path->subtitle,
            'cover_image_url' => $path->cover_image_url,
            'audience' => $path->audience,
            'level' => $path->level,
            'duration' => $path->duration,
            'objectives' => $path->objectives,
            'sections' => $path->sections->map(fn ($section) => [
                'id' => $section->id,
                'title' => $section->title,
                'subtitle' => $section->subtitle,
                'lessons_count' => $section->lessons->count(),
            ])->values(),
            'sections_count' => $path->sections->count(),
            'lessons_count' => $path->sections->sum(fn ($section) => $section->lessons->count()),
            'is_active' => $path->is_active,
        ])]);
    }

    /**
     * List all active learning paths with user progress.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $paths = LearningPath::published()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        $data = $paths->map(function (LearningPath $path) use ($user) {
            $progress = $this->progressService->getPathProgress($user, $path);

            return [
                'id' => $path->id,
                'title' => $path->title,
                'slug' => $path->slug,
                'description' => $path->description,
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
     * Show learning path details with sections and roadmap nodes.
     */
    public function show(Request $request, string $slug): JsonResponse
    {
        $path = LearningPath::published()
            ->where('slug', $slug)
            ->firstOrFail();

        $user = $request->user();
        $progress = $this->progressService->getPathProgress($user, $path);

        return response()->json(['data' => $progress]);
    }
}
