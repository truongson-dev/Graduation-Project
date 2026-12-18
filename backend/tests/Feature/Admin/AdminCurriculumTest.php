<?php

namespace Tests\Feature\Admin;

use App\Enums\LessonType;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Section;
use App\Models\User;
use App\Models\UserLessonAttempt;
use App\Models\UserLessonProgress;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AdminCurriculumTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;

    protected Course $course;

    protected Section $section;

    protected function setUp(): void
    {
        parent::setUp();
        Role::findOrCreate('admin', 'web');
        $this->admin = User::factory()->create();
        $this->admin->assignRole('admin');

        $this->course = Course::create([
            'title' => 'Giao tiếp cơ bản',
            'slug' => 'giao-tiep-co-ban',
            'is_active' => true,
            'sort_order' => 1,
        ]);

        $this->section = Section::create([
            'course_id' => $this->course->id,
            'title' => 'Phần 1: Nhập môn',
            'sort_order' => 1,
        ]);
    }

    public function test_admin_can_create_quiz_lesson_with_correct_key(): void
    {
        $response = $this->actingAs($this->admin)->postJson("/api/v1/admin/sections/{$this->section->id}/lessons", [
            'title' => 'Trắc nghiệm giao tiếp',
            'type' => 'quiz',
            'sort_order' => 1,
            'pass_threshold' => 70,
            'xp_reward' => 20,
            'content_json' => [
                'questions' => [
                    [
                        'text' => 'Lắng nghe chủ động là gì?',
                        'options' => ['Ngắt lời liên tục', 'Tập trung chú ý vào người nói', 'Không phản hồi', 'Nhìn đi chỗ khác'],
                        'correct' => 1,
                        'explanation' => 'Lắng nghe chủ động cần tập trung cao độ và thấu hiểu.',
                    ],
                ],
            ],
        ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('lessons', ['title' => 'Trắc nghiệm giao tiếp']);
    }

    public function test_admin_cannot_delete_lesson_with_existing_progress(): void
    {
        $lesson = Lesson::create([
            'section_id' => $this->section->id,
            'title' => 'Bài học quan trọng',
            'type' => LessonType::Theory,
            'sort_order' => 1,
        ]);

        $student = User::factory()->create();
        UserLessonProgress::create([
            'user_id' => $student->id,
            'lesson_id' => $lesson->id,
            'status' => 'passed',
        ]);

        $response = $this->actingAs($this->admin)->deleteJson("/api/v1/admin/lessons/{$lesson->id}");
        $response->assertStatus(422);
        $this->assertDatabaseHas('lessons', ['id' => $lesson->id]);
    }

    public function test_admin_cannot_delete_lesson_with_existing_attempts(): void
    {
        $lesson = Lesson::create([
            'section_id' => $this->section->id,
            'title' => 'Bài học thi thử',
            'type' => LessonType::Quiz,
            'sort_order' => 1,
        ]);

        $student = User::factory()->create();
        UserLessonAttempt::create([
            'user_id' => $student->id,
            'lesson_id' => $lesson->id,
            'attempt_number' => 1,
            'answers_json' => [0],
            'score' => 50,
            'passed' => false,
        ]);

        $response = $this->actingAs($this->admin)->deleteJson("/api/v1/admin/lessons/{$lesson->id}");
        $response->assertStatus(422);
        $this->assertDatabaseHas('lessons', ['id' => $lesson->id]);
    }

    public function test_admin_cannot_delete_section_with_child_lesson_progress(): void
    {
        $lesson = Lesson::create([
            'section_id' => $this->section->id,
            'title' => 'Bài học trong phần',
            'type' => LessonType::Theory,
            'sort_order' => 1,
        ]);

        $student = User::factory()->create();
        UserLessonProgress::create([
            'user_id' => $student->id,
            'lesson_id' => $lesson->id,
            'status' => 'passed',
        ]);

        $response = $this->actingAs($this->admin)->deleteJson("/api/v1/admin/sections/{$this->section->id}");
        $response->assertStatus(422);
        $this->assertDatabaseHas('sections', ['id' => $this->section->id]);
    }

    public function test_admin_can_reorder_lessons(): void
    {
        $lesson1 = Lesson::create(['section_id' => $this->section->id, 'title' => 'Bài 1', 'type' => LessonType::Theory, 'sort_order' => 1]);
        $lesson2 = Lesson::create(['section_id' => $this->section->id, 'title' => 'Bài 2', 'type' => LessonType::Theory, 'sort_order' => 2]);

        $response = $this->actingAs($this->admin)->patchJson('/api/v1/admin/lessons/reorder', [
            'orders' => [
                ['id' => $lesson1->id, 'sort_order' => 2],
                ['id' => $lesson2->id, 'sort_order' => 1],
            ],
        ]);

        $response->assertStatus(200);
        $this->assertEquals(2, $lesson1->fresh()->sort_order);
        $this->assertEquals(1, $lesson2->fresh()->sort_order);
    }

    public function test_quiz_lesson_validation_rejects_missing_correct_key(): void
    {
        $response = $this->actingAs($this->admin)->postJson("/api/v1/admin/sections/{$this->section->id}/lessons", [
            'title' => 'Trắc nghiệm không có đáp án đúng',
            'type' => 'quiz',
            'sort_order' => 1,
            'content_json' => [
                'questions' => [
                    [
                        'text' => 'Câu hỏi 1?',
                        'options' => ['Đáp án A', 'Đáp án B'],
                        // Missing 'correct'
                    ],
                ],
            ],
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['content_json.questions.0.correct']);
    }

    public function test_admin_can_crud_courses(): void
    {
        // Index
        $response = $this->actingAs($this->admin)->getJson('/api/v1/admin/courses');
        $response->assertStatus(200);

        // Store
        $storeResponse = $this->actingAs($this->admin)->postJson('/api/v1/admin/courses', [
            'title' => 'Khóa học mới',
            'subtitle' => 'Mô tả ngắn',
            'description' => 'Mô tả chi tiết khóa học',
            'icon' => 'psychology',
            'sort_order' => 2,
            'cover_image_url' => 'https://cdn.example.com/cover.png',
            'audience' => 'Sinh viên năm cuối',
            'level' => 'Cơ bản',
            'duration' => '4 tuần',
            'objectives' => 'Tự tin giao tiếp',
        ]);
        $storeResponse->assertStatus(201)
            ->assertJsonPath('data.cover_image_url', 'https://cdn.example.com/cover.png')
            ->assertJsonPath('data.audience', 'Sinh viên năm cuối')
            ->assertJsonPath('data.level', 'Cơ bản')
            ->assertJsonPath('data.duration', '4 tuần')
            ->assertJsonPath('data.objectives', 'Tự tin giao tiếp');
        $newCourseId = $storeResponse->json('data.id');

        // Show
        $showResponse = $this->actingAs($this->admin)->getJson("/api/v1/admin/courses/{$newCourseId}");
        $showResponse->assertStatus(200);
        $showResponse->assertJsonPath('data.title', 'Khóa học mới');

        // Update
        $updateResponse = $this->actingAs($this->admin)->putJson("/api/v1/admin/courses/{$newCourseId}", [
            'title' => 'Khóa học cập nhật',
            'subtitle' => 'Mô tả cập nhật',
            'sort_order' => 3,
        ]);
        $updateResponse->assertStatus(200);
        $this->assertDatabaseHas('courses', ['id' => $newCourseId, 'title' => 'Khóa học cập nhật']);

        // Delete (without any student progress)
        $deleteResponse = $this->actingAs($this->admin)->deleteJson("/api/v1/admin/courses/{$newCourseId}");
        $deleteResponse->assertStatus(200);
        $this->assertDatabaseMissing('courses', ['id' => $newCourseId]);
    }

    public function test_admin_can_list_and_search_lessons(): void
    {
        Lesson::create([
            'section_id' => $this->section->id,
            'title' => 'Thuyết trình ấn tượng',
            'type' => LessonType::Writing,
            'sort_order' => 1,
            'content_json' => ['prompt' => 'Viết bài thuyết trình'],
        ]);

        Lesson::create([
            'section_id' => $this->section->id,
            'title' => 'Đàm phán cơ bản',
            'type' => LessonType::Theory,
            'sort_order' => 2,
            'content_json' => ['markdown' => '# Đàm phán'],
        ]);

        $response = $this->actingAs($this->admin)->getJson('/api/v1/admin/lessons?search=Thuyết trình');
        $response->assertStatus(200);
        $response->assertJsonFragment(['title' => 'Thuyết trình ấn tượng']);
        $response->assertJsonMissing(['title' => 'Đàm phán cơ bản']);
        $legacyPathRelation = 'learning_'.'path';
        expect($response->json('data.0.section.course.id'))->toBe($this->course->id)
            ->and($response->json('data.0.section'))->not->toHaveKey($legacyPathRelation);

        $courseFilterResponse = $this->actingAs($this->admin)
            ->getJson("/api/v1/admin/lessons?course_id={$this->course->id}");
        $courseFilterResponse->assertStatus(200);
        expect($courseFilterResponse->json('data'))->toHaveCount(2);

        $typeFilterResponse = $this->actingAs($this->admin)->getJson('/api/v1/admin/lessons?type=theory');
        $typeFilterResponse->assertStatus(200);
        $typeFilterResponse->assertJsonFragment(['title' => 'Đàm phán cơ bản']);
        $typeFilterResponse->assertJsonMissing(['title' => 'Thuyết trình ấn tượng']);
    }

    public function test_admin_can_crud_sections(): void
    {
        // Create section
        $storeResponse = $this->actingAs($this->admin)->postJson("/api/v1/admin/courses/{$this->course->id}/sections", [
            'title' => 'Phần 2: Nâng cao',
            'subtitle' => 'Chuyên sâu kỹ năng',
            'icon' => 'star',
            'sort_order' => 2,
        ]);
        $legacyPathKey = 'learning_'.'path_id';
        $storeResponse->assertStatus(201)
            ->assertJsonPath('data.course_id', $this->course->id);
        expect($storeResponse->json('data'))->not->toHaveKey($legacyPathKey);
        $sectionId = $storeResponse->json('data.id');

        // Update section
        $updateResponse = $this->actingAs($this->admin)->putJson("/api/v1/admin/sections/{$sectionId}", [
            'title' => 'Phần 2: Nâng cao (Đã cập nhật)',
            'sort_order' => 5,
        ]);
        $updateResponse->assertStatus(200);
        $this->assertDatabaseHas('sections', ['id' => $sectionId, 'title' => 'Phần 2: Nâng cao (Đã cập nhật)']);

        // Delete section (no progress)
        $deleteResponse = $this->actingAs($this->admin)->deleteJson("/api/v1/admin/sections/{$sectionId}");
        $deleteResponse->assertStatus(200);
        $this->assertDatabaseMissing('sections', ['id' => $sectionId]);
    }

    public function test_admin_can_crud_lessons(): void
    {
        $lesson = Lesson::create([
            'section_id' => $this->section->id,
            'title' => 'Bài học lý thuyết',
            'type' => LessonType::Theory,
            'sort_order' => 1,
            'content_json' => ['markdown' => '# Nội dung bài học'],
        ]);

        // Show lesson
        $showResponse = $this->actingAs($this->admin)->getJson("/api/v1/admin/lessons/{$lesson->id}");
        $showResponse->assertStatus(200);
        $showResponse->assertJsonPath('data.id', $lesson->id);
        $legacyPathRelation = 'learning_'.'path';
        expect($showResponse->json('data.section.course.id'))->toBe($this->course->id)
            ->and($showResponse->json('data.section'))->not->toHaveKey($legacyPathRelation);

        // Update lesson
        $updateResponse = $this->actingAs($this->admin)->putJson("/api/v1/admin/lessons/{$lesson->id}", [
            'title' => 'Bài học lý thuyết cập nhật',
            'pass_threshold' => 80,
            'content_json' => ['markdown' => '# Nội dung cập nhật'],
        ]);
        $updateResponse->assertStatus(200);
        $this->assertDatabaseHas('lessons', ['id' => $lesson->id, 'title' => 'Bài học lý thuyết cập nhật']);

        // Delete lesson (without progress)
        $deleteResponse = $this->actingAs($this->admin)->deleteJson("/api/v1/admin/lessons/{$lesson->id}");
        $deleteResponse->assertStatus(200);
        $this->assertDatabaseMissing('lessons', ['id' => $lesson->id]);
    }

    public function test_admin_can_create_theory_and_writing_lessons(): void
    {
        // Theory
        $theoryResponse = $this->actingAs($this->admin)->postJson("/api/v1/admin/sections/{$this->section->id}/lessons", [
            'title' => 'Bài lý thuyết mới',
            'type' => 'theory',
            'sort_order' => 1,
            'content_json' => ['markdown' => 'Markdown content here'],
        ]);
        $theoryResponse->assertStatus(201);

        // Writing
        $writingResponse = $this->actingAs($this->admin)->postJson("/api/v1/admin/sections/{$this->section->id}/lessons", [
            'title' => 'Bài viết mới',
            'type' => 'writing',
            'sort_order' => 2,
            'content_json' => ['prompt' => 'Prompt here', 'rubric' => 'Rubric'],
        ]);
        $writingResponse->assertStatus(201);
    }

    public function test_admin_cannot_delete_course_with_child_lesson_progress(): void
    {
        $lesson = Lesson::create([
            'section_id' => $this->section->id,
            'title' => 'Bài học trong khóa học',
            'type' => LessonType::Theory,
            'sort_order' => 1,
        ]);

        $student = User::factory()->create();
        UserLessonProgress::create([
            'user_id' => $student->id,
            'lesson_id' => $lesson->id,
            'status' => 'passed',
        ]);

        $response = $this->actingAs($this->admin)->deleteJson("/api/v1/admin/courses/{$this->course->id}");
        $response->assertStatus(422);
        $this->assertDatabaseHas('courses', ['id' => $this->course->id]);
    }

    public function test_curriculum_rejects_null_for_non_nullable_columns_and_normalizes_slug(): void
    {
        $this->actingAs($this->admin)->patchJson("/api/v1/admin/courses/{$this->course->id}", [
            'slug' => null,
            'is_active' => null,
            'icon' => null,
            'sort_order' => null,
            'status' => null,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['slug', 'is_active', 'icon', 'sort_order', 'status']);

        // Duplicate slug generated from title must fail with 422 instead of DB constraint 500
        $this->actingAs($this->admin)->postJson('/api/v1/admin/courses', [
            'title' => 'Giao tiếp cơ bản',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);

        // Punctuation-only title yielding empty slug must fail with 422
        $this->actingAs($this->admin)->postJson('/api/v1/admin/courses', [
            'title' => '!!!',
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['slug']);

        // Patching only title must preserve existing slug
        $this->actingAs($this->admin)->patchJson("/api/v1/admin/courses/{$this->course->id}", [
            'title' => 'Tiêu đề mới không đổi slug',
        ])->assertOk();
        $this->assertSame('giao-tiep-co-ban', $this->course->fresh()->slug);

        // Passing unformatted slug normalizes it before unique check
        $this->actingAs($this->admin)->patchJson("/api/v1/admin/courses/{$this->course->id}", [
            'slug' => 'Custom New Slug',
        ])->assertOk();
        $this->assertSame('custom-new-slug', $this->course->fresh()->slug);

        // Section PATCH and NOT NULL validation
        $this->actingAs($this->admin)->patchJson("/api/v1/admin/sections/{$this->section->id}", [
            'icon' => null,
            'sort_order' => null,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['icon', 'sort_order']);

        $this->actingAs($this->admin)->patchJson("/api/v1/admin/sections/{$this->section->id}", [
            'title' => 'Section Patched',
        ])->assertOk();

        // Lesson PATCH and NOT NULL validation
        $lesson = Lesson::create([
            'section_id' => $this->section->id,
            'title' => 'Bài học test',
            'type' => LessonType::Theory,
            'sort_order' => 1,
            'content_json' => ['markdown' => 'Hello'],
        ]);

        $this->actingAs($this->admin)->patchJson("/api/v1/admin/lessons/{$lesson->id}", [
            'section_id' => null,
            'sort_order' => null,
            'pass_threshold' => null,
            'xp_reward' => null,
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['section_id', 'sort_order', 'pass_threshold', 'xp_reward']);

        $this->actingAs($this->admin)->patchJson("/api/v1/admin/lessons/{$lesson->id}", [
            'title' => 'Lesson Patched',
        ])->assertOk();
    }

    public function test_quiz_requires_list_arrays_and_reorder_enforces_distinct_and_same_course(): void
    {
        // Associative array for questions/options must be rejected by list rule
        $this->actingAs($this->admin)->postJson("/api/v1/admin/sections/{$this->section->id}/lessons", [
            'title' => 'Quiz sai cấu trúc list',
            'type' => 'quiz',
            'content_json' => [
                'questions' => [
                    'q1' => [
                        'text' => 'Câu hỏi?',
                        'options' => ['a' => 'A', 'b' => 'B'],
                        'correct' => 0,
                    ],
                ],
            ],
        ])->assertUnprocessable()
            ->assertJsonValidationErrors(['content_json.questions']);

        $lesson1 = Lesson::create([
            'section_id' => $this->section->id,
            'title' => 'L1',
            'type' => LessonType::Theory,
            'sort_order' => 1,
        ]);

        $otherCourse = Course::create(['title' => 'Other', 'slug' => 'other']);
        $otherSection = Section::create(['course_id' => $otherCourse->id, 'title' => 'Other Sec', 'sort_order' => 1]);
        $otherLesson = Lesson::create([
            'section_id' => $otherSection->id,
            'title' => 'L Other',
            'type' => LessonType::Theory,
            'sort_order' => 1,
        ]);

        // Duplicate IDs rejected
        $this->actingAs($this->admin)->patchJson('/api/v1/admin/lessons/reorder', [
            'orders' => [
                ['id' => $lesson1->id, 'sort_order' => 1],
                ['id' => $lesson1->id, 'sort_order' => 2],
            ],
        ])->assertUnprocessable();

        // Cross-course reorder rejected
        $this->actingAs($this->admin)->patchJson('/api/v1/admin/lessons/reorder', [
            'orders' => [
                ['id' => $lesson1->id, 'sort_order' => 1],
                ['id' => $otherLesson->id, 'sort_order' => 2],
            ],
        ])->assertUnprocessable();

        // Pagination and LIKE wildcard escaping
        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/courses?per_page=0')
            ->assertOk()
            ->assertJsonPath('per_page', 1)
            ->assertJsonCount(1, 'data');

        Lesson::create([
            'section_id' => $this->section->id,
            'title' => '100% Thực hành',
            'type' => LessonType::Theory,
            'sort_order' => 2,
        ]);

        $searchRes = $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/lessons?search='.urlencode('100%'))
            ->assertOk();
        $this->assertCount(1, $searchRes->json('data'));
        $this->assertSame('100% Thực hành', $searchRes->json('data.0.title'));
    }
}
