<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReorderLessonsRequest;
use App\Http\Requests\Admin\StoreCourseRequest;
use App\Http\Requests\Admin\StoreLessonRequest;
use App\Http\Requests\Admin\StoreSectionRequest;
use App\Http\Requests\Admin\UpdateCourseRequest;
use App\Http\Requests\Admin\UpdateLessonRequest;
use App\Http\Requests\Admin\UpdateSectionRequest;
use App\Models\Course;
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
     * List courses with sections and lessons (paginated).
     */
    public function indexCourses(Request $request): JsonResponse
    {
        $perPage = max(1, min($request->integer('per_page', 20), 100));
        $courses = Course::query()
            ->with(['sections' => fn ($q) => $q->orderBy('sort_order')->with(['lessons' => fn ($l) => $l->orderBy('sort_order')])])
            ->orderBy('sort_order')
            ->paginate($perPage);

        return response()->json($courses);
    }

    /**
     * Store a new course.
     */
    public function storeCourse(StoreCourseRequest $request, AdminCurriculumService $service): JsonResponse
    {
        $course = $service->createCourse($request->validated());

        return response()->json([
            'data' => $course,
            'message' => 'Tạo khóa học thành công.',
        ], 201);
    }

    /**
     * Show a specific course with its sections and lessons.
     */
    public function showCourse(Course $course): JsonResponse
    {
        return response()->json([
            'data' => $course->load(['sections' => fn ($q) => $q->orderBy('sort_order')->with(['lessons' => fn ($l) => $l->orderBy('sort_order')])]),
        ]);
    }

    /**
     * Update an existing course.
     */
    public function updateCourse(UpdateCourseRequest $request, Course $course, AdminCurriculumService $service): JsonResponse
    {
        $course = $service->updateCourse($course, $request->validated());

        return response()->json([
            'data' => $course,
            'message' => 'Cập nhật khóa học thành công.',
        ]);
    }

    /**
     * Delete a course (guarded against cascade loss).
     */
    public function destroyCourse(Course $course, AdminCurriculumService $service): JsonResponse
    {
        $service->deleteCourse($course);

        return response()->json([
            'message' => 'Xóa khóa học thành công.',
        ]);
    }

    /**
     * Store a new section under a course.
     */
    public function storeSection(StoreSectionRequest $request, Course $course, AdminCurriculumService $service): JsonResponse
    {
        $section = $service->createSection($course, $request->validated());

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
        $courseId = $request->input('course_id');

        $query = Lesson::query()
            ->with(['section.course'])
            ->when($search !== '', function ($q) use ($search): void {
                $pattern = '%'.CommunityTextHelper::escapeLike($search).'%';
                $q->whereRaw("title LIKE ? ESCAPE '!'", [$pattern]);
            })
            ->when($type !== '', fn ($q) => $q->where('type', $type))
            ->when($sectionId, fn ($q) => $q->where('section_id', $sectionId))
            ->when($courseId, fn ($q) => $q->whereHas('section', fn ($sq) => $sq->where('course_id', $courseId)))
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
            'data' => $lesson->load('section.course'),
        ]);
    }

    /**
     * Store a new lesson under a section.
     */
    public function storeLesson(StoreLessonRequest $request, Section $section, AdminCurriculumService $service): JsonResponse
    {
        $lesson = $service->createLesson($section, $request->validated());

        return response()->json([
            'data' => $lesson->load('section.course'),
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
