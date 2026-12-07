<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReorderLessonsRequest;
use App\Http\Requests\Admin\StoreLearningPathRequest;
use App\Http\Requests\Admin\StoreLessonRequest;
use App\Http\Requests\Admin\StoreSectionRequest;
use App\Http\Requests\Admin\UpdateLearningPathRequest;
use App\Http\Requests\Admin\UpdateLessonRequest;
use App\Http\Requests\Admin\UpdateSectionRequest;
use App\Models\LearningPath;
use App\Models\Lesson;
use App\Models\Section;
use App\Services\Admin\AdminCurriculumService;
use App\Support\CommunityTextHelper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class AdminCurriculumController extends Controller
{
    public function uploadAsset(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'file' => ['required', 'file', 'max:102400', 'mimes:jpg,jpeg,png,webp,gif,mp3,wav,m4a,ogg,mp4,webm,pdf,doc,docx,ppt,pptx'],
        ]);

        $path = $validated['file']->store('learning-assets', 'public');

        return response()->json([
            'url' => Storage::disk('public')->url($path),
            'path' => $path,
            'name' => $validated['file']->getClientOriginalName(),
        ], 201);
    }

    /**
     * List learning paths with sections and lessons (paginated).
     */
    public function indexPaths(Request $request): JsonResponse
    {
        $perPage = max(1, min($request->integer('per_page', 20), 100));
        $paths = LearningPath::query()
            ->with(['sections' => fn ($q) => $q->orderBy('sort_order')->with(['lessons' => fn ($l) => $l->orderBy('sort_order')])])
            ->orderBy('sort_order')
            ->paginate($perPage);

        return response()->json($paths);
    }

    /**
     * Store a new learning path.
     */
    public function storePath(StoreLearningPathRequest $request, AdminCurriculumService $service): JsonResponse
    {
        $path = $service->createLearningPath($request->validated());

        return response()->json([
            'data' => $path,
            'message' => 'Tạo lộ trình học thành công.',
        ], 201);
    }

    /**
     * Show a specific learning path with its sections and lessons.
     */
    public function showPath(LearningPath $learningPath): JsonResponse
    {
        return response()->json([
            'data' => $learningPath->load(['sections' => fn ($q) => $q->orderBy('sort_order')->with(['lessons' => fn ($l) => $l->orderBy('sort_order')])]),
        ]);
    }

    /**
     * Update an existing learning path.
     */
    public function updatePath(UpdateLearningPathRequest $request, LearningPath $learningPath, AdminCurriculumService $service): JsonResponse
    {
        $path = $service->updateLearningPath($learningPath, $request->validated());

        return response()->json([
            'data' => $path,
            'message' => 'Cập nhật lộ trình học thành công.',
        ]);
    }

    /**
     * Delete a learning path (guarded against cascade loss).
     */
    public function destroyPath(LearningPath $learningPath, AdminCurriculumService $service): JsonResponse
    {
        $service->deleteLearningPath($learningPath);

        return response()->json([
            'message' => 'Xóa lộ trình học thành công.',
        ]);
    }

    /**
     * Store a new section under a learning path.
     */
    public function storeSection(StoreSectionRequest $request, LearningPath $learningPath, AdminCurriculumService $service): JsonResponse
    {
        $section = $service->createSection($learningPath, $request->validated());

        return response()->json([
            'data' => $section,
            'message' => 'Tạo phần học thành công.',
        ], 201);
    }

    /**
     * Update an existing section.
     */
    public function updateSection(UpdateSectionRequest $request, Section $section, AdminCurriculumService $service): JsonResponse
    {
        $updated = $service->updateSection($section, $request->validated());

        return response()->json([
            'data' => $updated,
            'message' => 'Cập nhật phần học thành công.',
        ]);
    }

    /**
     * Delete a section (guarded against cascade loss).
     */
    public function destroySection(Section $section, AdminCurriculumService $service): JsonResponse
    {
        $service->deleteSection($section);

        return response()->json([
            'message' => 'Xóa phần học thành công.',
        ]);
    }

    /**
     * List lessons with filtering and pagination.
     */
    public function indexLessons(Request $request): JsonResponse
    {
        $search = $request->string('search')->trim()->value();
        $type = $request->string('type')->trim()->value();
        $sectionId = $request->input('section_id');
        $pathId = $request->input('learning_path_id');

        $query = Lesson::query()
            ->with(['section.learningPath'])
            ->when($search !== '', function ($q) use ($search): void {
                $pattern = '%'.CommunityTextHelper::escapeLike($search).'%';
                $q->whereRaw("title LIKE ? ESCAPE '!'", [$pattern]);
            })
            ->when($type !== '', fn ($q) => $q->where('type', $type))
            ->when($sectionId, fn ($q) => $q->where('section_id', $sectionId))
            ->when($pathId, fn ($q) => $q->whereHas('section', fn ($sq) => $sq->where('learning_path_id', $pathId)))
            ->orderBy('sort_order');

        $perPage = max(1, min($request->integer('per_page', 20), 100));
        $lessons = $query->paginate($perPage);

        return response()->json($lessons);
    }

    /**
     * Show a specific lesson.
     */
    public function showLesson(Lesson $lesson): JsonResponse
    {
        return response()->json([
            'data' => $lesson->load('section.learningPath'),
        ]);
    }

    /**
     * Store a new lesson under a section.
     */
    public function storeLesson(StoreLessonRequest $request, Section $section, AdminCurriculumService $service): JsonResponse
    {
        $lesson = $service->createLesson($section, $request->validated());

        return response()->json([
            'data' => $lesson->load('section.learningPath'),
            'message' => 'Tạo bài học thành công.',
        ], 201);
    }

    /**
     * Update an existing lesson.
     */
    public function updateLesson(UpdateLessonRequest $request, Lesson $lesson, AdminCurriculumService $service): JsonResponse
    {
        $updated = $service->updateLesson($lesson, $request->validated());

        return response()->json([
            'data' => $updated,
            'message' => 'Cập nhật bài học thành công.',
        ]);
    }

    /**
     * Delete a lesson (guarded against cascade loss).
     */
    public function destroyLesson(Lesson $lesson, AdminCurriculumService $service): JsonResponse
    {
        $service->deleteLesson($lesson);

        return response()->json([
            'message' => 'Xóa bài học thành công.',
        ]);
    }

    /**
     * Reorder lessons within a transaction.
     */
    public function reorderLessons(ReorderLessonsRequest $request, AdminCurriculumService $service): JsonResponse
    {
        $service->reorderLessons($request->validated()['orders']);

        return response()->json([
            'message' => 'Sắp xếp bài học thành công.',
        ]);
    }
}
