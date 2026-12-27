<?php

use App\Enums\LessonProgressStatus;
use App\Enums\LessonType;
use App\Models\Course;
use App\Models\PresentationSession;
use App\Models\User;
use App\Models\UserDailyStreak;
use App\Models\UserGamification;
use App\Models\UserLessonProgress;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;

uses(RefreshDatabase::class);

beforeEach(function () {
    Course::query()->delete();
});

it('requires authentication for student dashboard endpoint', function () {
    $this->getJson('/api/v1/learning/dashboard')->assertUnauthorized();
});

it('validates allowed days parameter for student dashboard', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->getJson('/api/v1/learning/dashboard?days=10')
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['days']);
});

it('returns clean zeroed dashboard data for a new student without presentations', function () {
    $user = User::factory()->create();

    $path = Course::create([
        'title' => 'Tư duy phản biện',
        'slug' => 'tu-duy-phan-bien',
        'status' => 'published',
        'is_active' => true,
        'sort_order' => 1,
    ]);
    $section = $path->sections()->create([
        'title' => 'Giới thiệu',
        'sort_order' => 1,
    ]);
    $lesson = $section->lessons()->create([
        'title' => 'Bài mở đầu',
        'type' => LessonType::Theory,
        'sort_order' => 1,
        'xp_reward' => 15,
    ]);

    $response = $this->actingAs($user)
        ->getJson('/api/v1/learning/dashboard')
        ->assertOk()
        ->assertJsonPath('data.days', 14)
        ->assertJsonPath('data.overview.total_xp', 0)
        ->assertJsonPath('data.overview.current_streak', 0)
        ->assertJsonPath('data.overview.lessons_completed_total', 0)
        ->assertJsonPath('data.overview.lessons_total', 1)
        ->assertJsonPath('data.overview.overall_percentage', 0)
        ->assertJsonPath('data.overview.next_lesson.lesson_id', $lesson->id)
        ->assertJsonPath('data.overview.next_lesson.course_slug', 'tu-duy-phan-bien')
        ->assertJsonPath('data.presentation_analytics.completed_sessions', 0)
        ->assertJsonPath('data.presentation_analytics.average_score', 0)
        ->assertJsonCount(14, 'data.activity_series')
        ->assertJsonCount(7, 'data.this_week')
        ->assertJsonCount(3, 'data.daily_goals')
        ->assertJsonCount(0, 'data.presentation_analytics.trend')
        ->assertJsonCount(0, 'data.presentation_analytics.recent_sessions');

    expect($response->json('data.daily_goals.0.completed'))->toBeFalse()
        ->and($response->json('data.daily_goals.1.completed'))->toBeFalse()
        ->and($response->json('data.daily_goals.2.completed'))->toBeFalse();
});

it('aggregates learning progress, multi-day activity, presentation analytics, and prefers non-retired courses', function () {
    $timezone = (string) config('app.learning_timezone', 'Asia/Ho_Chi_Minh');
    $now = CarbonImmutable::parse('2026-12-20 12:00:00', $timezone);
    $this->travelTo($now);
    $todayStr = $now->toDateString();
    $yesterdayStr = $now->subDay()->toDateString();

    $user = User::factory()->create();

    // Legacy mock slug should be ignored when a real visible published course exists
    $retiredPath = Course::create([
        'title' => 'Kỹ năng mềm',
        'slug' => 'ky-nang-mem',
        'status' => 'published',
        'is_active' => true,
        'sort_order' => 1,
    ]);
    $retiredSection = $retiredPath->sections()->create(['title' => 'Cũ', 'sort_order' => 1]);
    $retiredSection->lessons()->create(['title' => 'Bài cũ', 'type' => LessonType::Theory, 'sort_order' => 1]);

    // Real published course
    $realPath = Course::create([
        'title' => 'Tư duy phản biện',
        'slug' => 'tu-duy-phan-bien',
        'status' => 'published',
        'is_active' => true,
        'sort_order' => 2,
    ]);
    $sec1 = $realPath->sections()->create(['title' => 'Nền tảng', 'sort_order' => 1]);
    $l1 = $sec1->lessons()->create(['title' => 'Bài 1', 'type' => LessonType::Theory, 'sort_order' => 1, 'xp_reward' => 20]);
    $l2 = $sec1->lessons()->create(['title' => 'Bài 2', 'type' => LessonType::Quiz, 'sort_order' => 2, 'xp_reward' => 30]);

    UserLessonProgress::create([
        'user_id' => $user->id,
        'lesson_id' => $l1->id,
        'status' => LessonProgressStatus::Passed,
        'best_score' => 92,
        'xp_earned' => 20,
        'completed_at' => now(),
    ]);
    UserLessonProgress::create([
        'user_id' => $user->id,
        'lesson_id' => $l2->id,
        'status' => LessonProgressStatus::Unlocked,
    ]);

    UserGamification::create([
        'user_id' => $user->id,
        'total_xp' => 240,
        'xp_multiplier' => 1.5,
        'current_streak' => 2,
        'longest_streak' => 5,
        'lives_count' => 4,
        'tournament_tier' => 'Bạc',
    ]);

    UserDailyStreak::create([
        'user_id' => $user->id,
        'date' => $yesterdayStr,
        'xp_earned' => 25,
        'lessons_completed' => 1,
    ]);
    UserDailyStreak::create([
        'user_id' => $user->id,
        'date' => $todayStr,
        'xp_earned' => 40,
        'lessons_completed' => 1,
    ]);

    $olderSession = PresentationSession::create([
        'id' => (string) Str::uuid(),
        'user_id' => $user->id,
        'title' => 'Bài pitch tuần trước',
        'status' => 'completed',
        'duration_seconds' => 120,
        'overall_score' => 76,
        'words_per_minute' => 110,
        'fillers_count' => 4,
        'eye_contact_percent' => 70,
        'posture_score' => 80,
        'slide_coverage_score' => 75,
        'improvements' => ['Tăng giao tiếp mắt với người nghe.'],
    ]);
    $olderSession->forceFill([
        'created_at' => $now->subDays(2)->utc(),
        'updated_at' => $now->subDays(2)->utc(),
    ])->save();

    $latestSession = PresentationSession::create([
        'id' => (string) Str::uuid(),
        'user_id' => $user->id,
        'title' => 'Thuyết trình bảo vệ đồ án',
        'status' => 'completed',
        'duration_seconds' => 180,
        'overall_score' => 88,
        'words_per_minute' => 125,
        'fillers_count' => 1,
        'eye_contact_percent' => 90,
        'posture_score' => 92,
        'slide_coverage_score' => 85,
        'improvements' => ['Giảm nhịp nói ở phần chuyển slide cuối.'],
    ]);
    $latestSession->forceFill([
        'created_at' => $now->subHour()->utc(),
        'updated_at' => $now->subHour()->utc(),
    ])->save();

    $response = $this->actingAs($user)
        ->getJson('/api/v1/learning/dashboard?days=30')
        ->assertOk()
        ->assertJsonPath('data.days', 30)
        ->assertJsonCount(30, 'data.activity_series')
        ->assertJsonCount(1, 'data.courses_progress')
        ->assertJsonPath('data.courses_progress.0.slug', 'tu-duy-phan-bien')
        ->assertJsonPath('data.overview.lessons_completed_total', 1)
        ->assertJsonPath('data.overview.lessons_total', 2)
        ->assertJsonPath('data.overview.overall_percentage', 50)
        ->assertJsonPath('data.overview.xp_today', 40)
        ->assertJsonPath('data.overview.next_lesson.lesson_id', $l2->id)
        ->assertJsonPath('data.presentation_analytics.completed_sessions', 2)
        ->assertJsonPath('data.presentation_analytics.average_score', 82)
        ->assertJsonPath('data.presentation_analytics.latest_score', 88)
        ->assertJsonPath('data.presentation_analytics.score_delta', 12)
        ->assertJsonPath('data.presentation_analytics.practice_duration_minutes', 5)
        ->assertJsonPath('data.presentation_analytics.radar.latest.speech_pace_score', 95)
        ->assertJsonPath('data.presentation_analytics.radar.latest.fluency_score', 92)
        ->assertJsonPath('data.presentation_analytics.top_improvement_tip', 'Giảm nhịp nói ở phần chuyển slide cuối.')
        ->assertJsonCount(2, 'data.presentation_analytics.trend')
        ->assertJsonCount(2, 'data.presentation_analytics.recent_sessions');

    $trendIds = collect($response->json('data.presentation_analytics.trend'))->pluck('id')->all();
    expect($trendIds)->toBe([$olderSession->id, $latestSession->id]);

    $todayPoint = collect($response->json('data.activity_series'))->last();
    expect($todayPoint['date'])->toBe($todayStr)
        ->and($todayPoint['xp'])->toBe(40)
        ->and($todayPoint['lessons_completed'])->toBe(1)
        ->and($todayPoint['presentations_count'])->toBe(1)
        ->and($todayPoint['completed'])->toBeTrue();

    $goals = collect($response->json('data.daily_goals'))->keyBy('id');
    expect($goals['xp_today']['completed'])->toBeTrue()
        ->and($goals['lesson_today']['completed'])->toBeTrue()
        ->and($goals['presentation_today']['completed'])->toBeTrue();

    $achievementIds = collect($response->json('data.achievements'))->pluck('id')->all();
    expect($achievementIds)->toContain('starter', 'top_speaker');
});
