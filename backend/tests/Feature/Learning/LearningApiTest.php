<?php

use App\Ai\Agents\AnswerGrader;
use App\Enums\LessonProgressStatus;
use App\Enums\LessonType;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Section;
use App\Models\User;
use App\Models\UserDailyStreak;
use App\Models\UserGamification;
use App\Models\UserLessonAttempt;
use App\Models\UserLessonProgress;
use Database\Seeders\CourseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Ai\Classification;
use Laravel\Ai\Responses\Data\BooleanAnswer;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(CourseSeeder::class);
    $this->user = User::factory()->create();
});

it('lists public published courses without authentication and excludes drafts', function () {
    Course::create([
        'title' => 'Khóa học nháp',
        'slug' => 'khoa-hoc-nhap',
        'status' => 'draft',
        'is_active' => true,
        'sort_order' => 99,
    ]);

    $response = $this->getJson('/api/v1/courses')
        ->assertOk()
        ->assertJsonStructure([
            'data' => [
                '*' => [
                    'id',
                    'title',
                    'slug',
                    'sections_count',
                    'lessons_count',
                    'is_active',
                ],
            ],
        ]);

    $slugs = collect($response->json('data'))->pluck('slug')->all();
    expect($slugs)->toContain('ky-nang-mem')
        ->and($slugs)->not->toContain('khoa-hoc-nhap');
});

it('returns the authenticated learner’s recorded days for the requested month', function () {
    $otherUser = User::factory()->create();

    foreach ([
        [$this->user->id, '2026-11-30', 15, 1],
        [$this->user->id, '2026-12-01', 25, 2],
        [$this->user->id, '2026-12-12', 0, 0],
        [$this->user->id, '2026-12-31', 15, 1],
        [$otherUser->id, '2026-12-05', 50, 1],
    ] as [$userId, $date, $xp, $lessons]) {
        UserDailyStreak::create([
            'user_id' => $userId,
            'date' => $date,
            'xp_earned' => $xp,
            'lessons_completed' => $lessons,
        ]);
    }

    $this->actingAs($this->user)->getJson('/api/v1/learning/streak?month=2026-12')
        ->assertOk()
        ->assertJsonPath('data.calendar.month', '2026-12')
        ->assertJsonPath('data.calendar.completed_days', 2)
        ->assertJsonCount(31, 'data.calendar.days')
        ->assertJsonPath('data.calendar.days.0.completed', true)
        ->assertJsonPath('data.calendar.days.0.xp', 25)
        ->assertJsonPath('data.calendar.days.4.completed', false)
        ->assertJsonPath('data.calendar.days.11.completed', false)
        ->assertJsonPath('data.calendar.days.30.completed', true);

    $this->getJson('/api/v1/learning/streak?month=2026-11')
        ->assertOk()
        ->assertJsonPath('data.calendar.completed_days', 1)
        ->assertJsonCount(30, 'data.calendar.days');

    $this->getJson('/api/v1/learning/streak?month=2026-13')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('month');
});

it('requires authentication for all learning routes', function () {
    $this->getJson('/api/v1/learning/courses')->assertUnauthorized();
    $this->getJson('/api/v1/learning/courses/ky-nang-mem')->assertUnauthorized();
    $this->getJson('/api/v1/learning/sections/1')->assertUnauthorized();
    $this->getJson('/api/v1/learning/lessons/1')->assertUnauthorized();
    $this->getJson('/api/v1/learning/progress')->assertUnauthorized();
    $this->postJson('/api/v1/learning/lessons/1/attempt', [])->assertUnauthorized();
    $this->getJson('/api/v1/learning/gamification')->assertUnauthorized();
    $this->postJson('/api/v1/learning/lives/consume')->assertUnauthorized();
    $this->getJson('/api/v1/learning/leaderboard')->assertUnauthorized();
    $this->getJson('/api/v1/learning/streak')->assertUnauthorized();
});

it('lists active courses with summary progress', function () {
    $response = $this->actingAs($this->user)
        ->getJson('/api/v1/learning/courses')
        ->assertOk()
        ->assertJsonStructure([
            'data' => [
                '*' => [
                    'id',
                    'title',
                    'slug',
                    'description',
                    'sections_count',
                    'user_progress' => ['completed_sections', 'total_sections', 'percentage'],
                ],
            ],
        ]);

    $courses = $response->json('data');

    expect($courses)->not->toBeEmpty()
        ->and(collect($courses)->pluck('slug')->all())->toContain('ky-nang-mem');
});

it('registers a learner once and includes an unstarted course in their dashboard', function () {
    $course = Course::create([
        'slug' => 'khoa-hoc-dang-ky-test',
        'title' => 'Khóa học đăng ký test',
        'status' => 'published',
        'is_active' => true,
    ]);
    $path = '/api/v1/learning/courses/'.$course->slug.'/enroll';

    $this->postJson($path)->assertUnauthorized();
    $this->actingAs($this->user)->postJson($path)
        ->assertOk()
        ->assertJsonPath('data.course_id', $course->id)
        ->assertJsonPath('data.is_enrolled', true);
    $this->postJson($path)->assertOk();
    $this->assertDatabaseCount('course_enrollments', 1);
    $this->assertDatabaseHas('course_enrollments', [
        'user_id' => $this->user->id,
        'course_id' => $course->id,
    ]);

    $progress = collect($this->getJson('/api/v1/learning/dashboard')->assertOk()
        ->json('data.courses_progress'))->firstWhere('slug', $course->slug);
    expect($progress['is_enrolled'])->toBeTrue()
        ->and($progress['completed_lessons'])->toBe(0);

    $otherUser = User::factory()->create();
    $otherProgress = collect($this->actingAs($otherUser)->getJson('/api/v1/learning/dashboard')->assertOk()
        ->json('data.courses_progress'))->firstWhere('slug', $course->slug);
    expect($otherProgress['is_enrolled'])->toBeFalse();

    $this->postJson('/api/v1/learning/courses/not-a-course/enroll')->assertNotFound();
});

it('returns full course details with 7 sections and lesson status', function () {
    $response = $this->actingAs($this->user)
        ->getJson('/api/v1/learning/courses/ky-nang-mem')
        ->assertOk()
        ->assertJsonStructure([
            'data' => [
                'id',
                'title',
                'slug',
                'sections' => [
                    '*' => [
                        'id',
                        'title',
                        'subtitle',
                        'icon',
                        'sort_order',
                        'lessons_count',
                        'status',
                        'progress' => ['completed', 'total'],
                    ],
                ],
                'summary' => [
                    'completed_sections',
                    'total_sections',
                    'completed_lessons',
                    'total_lessons',
                    'percentage',
                ],
            ],
        ]);

    $sections = $response->json('data.sections');
    expect($sections)->toHaveCount(7)
        ->and($sections[0]['status'])->toBe('current')
        ->and($sections[1]['status'])->toBe('locked');

    $lessonPayload = $sections[0]['lessons'][0];
    $legacyFlag = 'has_'.'check'.'points';
    $legacyCount = 'check'.'points_'.'count';
    expect($lessonPayload)->toHaveKey('review_game_count')
        ->toHaveKey('exercise_enabled')
        ->not->toHaveKey($legacyFlag)
        ->not->toHaveKey($legacyCount);
});

it('returns section detail with lesson user statuses', function () {
    $course = Course::where('slug', 'ky-nang-mem')->first();
    $firstSection = $course->sections()->first();

    $response = $this->actingAs($this->user)
        ->getJson("/api/v1/learning/sections/{$firstSection->id}")
        ->assertOk()
        ->assertJsonStructure([
            'data' => [
                'id',
                'course_id',
                'title',
                'subtitle',
                'lessons' => [
                    '*' => [
                        'id',
                        'title',
                        'type',
                        'sort_order',
                        'pass_threshold',
                        'xp_reward',
                        'status',
                    ],
                ],
            ],
        ]);

    $legacyPathKey = 'learning_'.'path_id';
    expect($response->json('data.lessons'))->not->toBeEmpty()
        ->and($response->json('data'))->not->toHaveKey($legacyPathKey);
});

it('hides correct answers when fetching a quiz lesson', function () {
    $course = Course::where('slug', 'ky-nang-mem')->first();
    $quizLesson = $course->sections()->first()->lessons()->where('type', LessonType::Quiz)->first();

    UserLessonProgress::updateOrCreate(
        ['user_id' => $this->user->id, 'lesson_id' => $quizLesson->id],
        ['status' => LessonProgressStatus::Unlocked]
    );

    $response = $this->actingAs($this->user)
        ->getJson("/api/v1/learning/lessons/{$quizLesson->id}")
        ->assertOk()
        ->assertJsonStructure([
            'data' => [
                'id',
                'title',
                'type',
                'content' => [
                    'questions' => [
                        '*' => ['text', 'options'],
                    ],
                ],
            ],
        ]);

    $questions = $response->json('data.content.questions');
    foreach ($questions as $q) {
        expect($q)->not->toHaveKey('correct')
            ->and($q)->not->toHaveKey('explanation');
    }
});

it('submits a theory attempt, passes, awards XP and unlocks next lesson', function () {
    $course = Course::where('slug', 'ky-nang-mem')->first();
    $theoryLesson = $course->sections()->first()->lessons()->where('type', LessonType::Theory)->first();

    // Ensure theory lesson is unlocked
    UserLessonProgress::updateOrCreate(
        ['user_id' => $this->user->id, 'lesson_id' => $theoryLesson->id],
        ['status' => LessonProgressStatus::Unlocked]
    );

    $response = $this->actingAs($this->user)
        ->postJson("/api/v1/learning/lessons/{$theoryLesson->id}/attempt", [
            'completed' => true,
        ])
        ->assertOk()
        ->assertJsonStructure([
            'data' => [
                'attempt_id',
                'score',
                'passed',
                'xp_earned',
                'next_lesson',
            ],
        ]);

    expect($response->json('data.passed'))->toBeTrue()
        ->and($response->json('data.score'))->toBe(100)
        ->and($response->json('data.xp_earned'))->toBe($theoryLesson->xp_reward)
        ->and($response->json('data.next_lesson'))->not->toBeNull();

    // Check attempts index
    $attemptsResponse = $this->actingAs($this->user)
        ->getJson("/api/v1/learning/lessons/{$theoryLesson->id}/attempts")
        ->assertOk();

    expect($attemptsResponse->json('data'))->toHaveCount(1);
});

it('shows and completes a video lesson, awarding XP and unlocking next lesson', function () {
    $course = Course::where('slug', 'ky-nang-mem')->first();
    $firstSection = $course->sections()->orderBy('sort_order')->first();

    $videoLesson = Lesson::create([
        'section_id' => $firstSection->id,
        'title' => 'Video kỹ năng lắng nghe',
        'type' => LessonType::Video,
        'sort_order' => 0,
        'pass_threshold' => 0,
        'xp_reward' => 25,
        'content_json' => [
            'url' => 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            'description' => 'Hướng dẫn thực hành lắng nghe chủ động.',
        ],
    ]);

    UserLessonProgress::updateOrCreate(
        ['user_id' => $this->user->id, 'lesson_id' => $videoLesson->id],
        ['status' => LessonProgressStatus::Unlocked]
    );

    $showResponse = $this->actingAs($this->user)
        ->getJson("/api/v1/learning/lessons/{$videoLesson->id}")
        ->assertOk();

    expect($showResponse->json('data.type'))->toBe('video')
        ->and($showResponse->json('data.content.url'))->toBe('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
        ->and($showResponse->json('data.content.description'))->toBe('Hướng dẫn thực hành lắng nghe chủ động.');

    $attemptResponse = $this->actingAs($this->user)
        ->postJson("/api/v1/learning/lessons/{$videoLesson->id}/attempt", [
            'completed' => true,
        ])
        ->assertOk();

    expect($attemptResponse->json('data.passed'))->toBeTrue()
        ->and($attemptResponse->json('data.score'))->toBe(100)
        ->and($attemptResponse->json('data.xp_earned'))->toBe(25)
        ->and($attemptResponse->json('data.next_lesson'))->not->toBeNull();
});

it('resolves relative backend storage video URLs to the public disk URL', function () {
    $course = Course::where('slug', 'ky-nang-mem')->first();
    $section = $course->sections()->orderBy('sort_order')->first();

    $videoLesson = Lesson::create([
        'section_id' => $section->id,
        'title' => 'Video lưu trên backend storage',
        'type' => LessonType::Video,
        'sort_order' => 0,
        'pass_threshold' => 0,
        'xp_reward' => 15,
        'content_json' => [
            'url' => '/storage/videos/critical-thinking/01%20-%20Gioi%20thieu.mp4',
            'description' => 'Video bài giảng.',
        ],
    ]);

    UserLessonProgress::updateOrCreate(
        ['user_id' => $this->user->id, 'lesson_id' => $videoLesson->id],
        ['status' => LessonProgressStatus::Unlocked]
    );

    $expectedBase = rtrim((string) config('filesystems.disks.public.url'), '/');

    $this->actingAs($this->user)
        ->getJson("/api/v1/learning/lessons/{$videoLesson->id}")
        ->assertOk()
        ->assertJsonPath(
            'data.content.url',
            $expectedBase.'/videos/critical-thinking/01%20-%20Gioi%20thieu.mp4'
        );
});

it('consumes life on lives/consume endpoint', function () {
    $response = $this->actingAs($this->user)
        ->postJson('/api/v1/learning/lives/consume')
        ->assertOk();

    expect($response->json('data.lives_count'))->toBe(4);
});

it('returns user gamification and streak profiles', function () {
    $gamification = $this->actingAs($this->user)
        ->getJson('/api/v1/learning/gamification')
        ->assertOk()
        ->assertJsonStructure([
            'data' => [
                'total_xp',
                'current_streak',
                'longest_streak',
                'lives_count',
                'lives_max',
                'tournament_tier',
            ],
        ]);

    expect($gamification->json('data.lives_count'))->toBe(5);

    $streak = $this->actingAs($this->user)
        ->getJson('/api/v1/learning/streak')
        ->assertOk()
        ->assertJsonStructure([
            'data' => [
                'current_streak',
                'longest_streak',
                'this_week',
                'completed_today',
            ],
        ]);

    expect($streak->json('data.this_week'))->toHaveCount(7);

    $leaderboard = $this->actingAs($this->user)
        ->getJson('/api/v1/learning/leaderboard')
        ->assertOk()
        ->assertJsonStructure([
            'data' => [
                'tier',
                'week_start',
                'rankings',
                'user_rank',
                'user_xp_this_week',
            ],
        ]);

    expect($leaderboard->json('data.tier'))->toBe('Đồng');
});

it('forbids viewing locked lessons, hides writing sample_answer until passed, and hides draft or inactive courses', function () {
    config([
        'ai.providers.gemini.key' => 'test-key',
        'ai.preflight.enabled' => true,
    ]);

    Classification::fake(fn () => [
        'is_prompt_injection' => new BooleanAnswer(0.05),
        'is_spam_or_nonsense' => new BooleanAnswer(0.05),
    ]);

    AnswerGrader::fake([[
        'score' => 90,
        'summary' => 'Tốt',
        'strengths' => ['Rõ ràng'],
        'improvements' => ['Tiếp tục phát huy'],
    ]]);

    $course = Course::create(['title' => 'Draft', 'slug' => 'draft-course', 'is_active' => true, 'status' => 'draft']);
    $section = Section::create(['course_id' => $course->id, 'title' => 'S', 'sort_order' => 1]);
    $lesson = Lesson::create([
        'section_id' => $section->id,
        'title' => 'Writing 1',
        'type' => LessonType::Writing,
        'sort_order' => 1,
        'pass_threshold' => 70,
        'content_json' => ['prompt' => 'Prompt', 'sample_answer' => 'Secret sample'],
    ]);

    // Draft course is hidden everywhere
    $coursesResponse = $this->actingAs($this->user)->getJson('/api/v1/learning/courses')->assertOk();
    expect(collect($coursesResponse->json('data'))->pluck('slug'))->not->toContain('draft-course');
    $this->actingAs($this->user)->getJson('/api/v1/learning/courses/draft-course')->assertNotFound();
    $this->actingAs($this->user)->getJson("/api/v1/learning/sections/{$section->id}")->assertNotFound();
    $this->actingAs($this->user)->getJson("/api/v1/learning/lessons/{$lesson->id}")->assertNotFound();
    $this->actingAs($this->user)->getJson("/api/v1/learning/lessons/{$lesson->id}/attempts")->assertNotFound();
    $this->actingAs($this->user)->postJson("/api/v1/learning/lessons/{$lesson->id}/attempt", ['content' => str_repeat('a', 30)])->assertNotFound();

    // Published course: locked lesson returns 403
    $course->update(['status' => 'published']);
    $this->actingAs($this->user)->getJson("/api/v1/learning/lessons/{$lesson->id}")->assertForbidden();

    // Unlocked writing lesson: sample_answer is stripped
    UserLessonProgress::create([
        'user_id' => $this->user->id,
        'lesson_id' => $lesson->id,
        'status' => LessonProgressStatus::Unlocked,
    ]);

    $unlockedRes = $this->actingAs($this->user)
        ->getJson("/api/v1/learning/lessons/{$lesson->id}")
        ->assertOk();
    expect($unlockedRes->json('data.content'))->toHaveKey('prompt')
        ->and($unlockedRes->json('data.content'))->not->toHaveKey('sample_answer');

    // Passed writing lesson: sample_answer is visible
    $this->actingAs($this->user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/attempt", [
            'content' => 'Đây là bài viết đủ dài để kiểm tra đáp án mẫu.',
        ])
        ->assertOk();

    $passedRes = $this->actingAs($this->user)
        ->getJson("/api/v1/learning/lessons/{$lesson->id}")
        ->assertOk();
    expect($passedRes->json('data.content.sample_answer'))->toBe('Secret sample');

    // Inactive published course is also hidden
    $course->update(['is_active' => false]);
    $this->actingAs($this->user)->getJson('/api/v1/learning/courses/draft-course')->assertNotFound();
});

it('returns 422 when consuming a life with zero lives left', function () {
    UserGamification::create([
        'user_id' => $this->user->id,
        'total_xp' => 0,
        'current_streak' => 0,
        'longest_streak' => 0,
        'lives_count' => 0,
        'lives_refill_at' => now()->addHours(12),
        'tournament_tier' => 'Đồng',
    ]);

    $this->actingAs($this->user)
        ->postJson('/api/v1/learning/lives/consume')
        ->assertUnprocessable();
});

it('paginates lesson attempts at 20 per page and clamps per_page between 1 and 100', function () {
    $course = Course::where('slug', 'ky-nang-mem')->first();
    $theoryLesson = $course->sections()->first()->lessons()->where('type', LessonType::Theory)->first();

    for ($attemptNumber = 1; $attemptNumber <= 3; $attemptNumber++) {
        UserLessonAttempt::create([
            'user_id' => $this->user->id,
            'lesson_id' => $theoryLesson->id,
            'attempt_number' => $attemptNumber,
            'answers_json' => ['completed' => true],
            'score' => 100,
            'passed' => true,
        ]);
    }

    $response = $this->actingAs($this->user)
        ->getJson("/api/v1/learning/lessons/{$theoryLesson->id}/attempts")
        ->assertOk();

    expect($response->json('per_page'))->toBe(20);

    $this->actingAs($this->user)
        ->getJson("/api/v1/learning/lessons/{$theoryLesson->id}/attempts?per_page=0")
        ->assertOk()
        ->assertJsonPath('per_page', 1);

    $this->actingAs($this->user)
        ->getJson("/api/v1/learning/lessons/{$theoryLesson->id}/attempts?per_page=999")
        ->assertOk()
        ->assertJsonPath('per_page', 100);

    $page2 = $this->actingAs($this->user)
        ->getJson("/api/v1/learning/lessons/{$theoryLesson->id}/attempts?page=2&per_page=2")
        ->assertOk()
        ->assertJsonPath('current_page', 2)
        ->assertJsonPath('last_page', 2)
        ->assertJsonPath('total', 3);

    expect($page2->json('data'))->toHaveCount(1)
        ->and($page2->json('data.0.attempt_number'))->toBe(1);
});

it('throttles lesson attempt submissions with ai-feedback rate limiter', function () {
    $course = Course::where('slug', 'ky-nang-mem')->first();
    $theoryLesson = $course->sections()->first()->lessons()->where('type', LessonType::Theory)->first();

    UserLessonProgress::updateOrCreate(
        ['user_id' => $this->user->id, 'lesson_id' => $theoryLesson->id],
        ['status' => LessonProgressStatus::Unlocked]
    );

    for ($i = 0; $i < 5; $i++) {
        $this->actingAs($this->user)
            ->postJson("/api/v1/learning/lessons/{$theoryLesson->id}/attempt", ['completed' => true])
            ->assertOk();
    }

    $this->actingAs($this->user)
        ->postJson("/api/v1/learning/lessons/{$theoryLesson->id}/attempt", ['completed' => true])
        ->assertStatus(429);
});

it('allows writing attempts with keyless ollama provider when url is configured and returns 503 when url is missing', function () {
    config([
        'ai.default' => 'ollama',
        'ai.providers.ollama.key' => '',
        'ai.providers.ollama.url' => 'http://localhost:11434',
        'ai.preflight.enabled' => true,
    ]);

    Classification::fake(fn () => [
        'is_prompt_injection' => new BooleanAnswer(0.05),
        'is_spam_or_nonsense' => new BooleanAnswer(0.05),
    ]);

    AnswerGrader::fake([[
        'score' => 88,
        'summary' => 'Trả lời rõ ràng',
        'strengths' => ['Cấu trúc mạch lạc'],
        'improvements' => ['Thêm ví dụ cụ thể'],
    ]]);

    $course = Course::create(['title' => 'Ollama Course', 'slug' => 'ollama-course', 'is_active' => true, 'status' => 'published']);
    $section = Section::create(['course_id' => $course->id, 'title' => 'Giao tiếp', 'sort_order' => 1]);
    $lesson = Lesson::create([
        'section_id' => $section->id,
        'title' => 'Writing Ollama',
        'type' => LessonType::Writing,
        'sort_order' => 1,
        'pass_threshold' => 70,
        'content_json' => ['prompt' => 'Viết phản hồi chuyên nghiệp'],
    ]);

    UserLessonProgress::create([
        'user_id' => $this->user->id,
        'lesson_id' => $lesson->id,
        'status' => LessonProgressStatus::Unlocked,
    ]);

    $this->actingAs($this->user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/attempt", [
            'content' => 'Đây là câu trả lời lịch sự và mang tính xây dựng cho đồng nghiệp.',
        ])
        ->assertOk()
        ->assertJsonPath('data.score', 88)
        ->assertJsonPath('data.passed', true);

    config(['ai.providers.ollama.url' => null]);

    $this->actingAs($this->user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/attempt", [
            'content' => 'Đây là câu trả lời thứ hai khi ollama url bị thiếu.',
        ])
        ->assertStatus(503);
});
