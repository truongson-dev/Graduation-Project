<?php

use App\Enums\LessonProgressStatus;
use App\Enums\LessonType;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\LessonQuizAnswer;
use App\Models\Section;
use App\Models\User;
use App\Models\UserGamification;
use App\Models\UserLessonProgress;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

function createQuizLessonWithLives(User $user, int $lives = 5): array
{
    $course = Course::create([
        'title' => 'Khóa học trắc nghiệm',
        'slug' => 'khoa-hoc-trac-nghiem-'.uniqid(),
        'status' => 'published',
        'is_active' => true,
        'sort_order' => 1,
    ]);

    $section = Section::create([
        'course_id' => $course->id,
        'title' => 'Phần 1',
        'sort_order' => 1,
    ]);

    $lesson = Lesson::create([
        'section_id' => $section->id,
        'title' => 'Trắc nghiệm',
        'type' => LessonType::Quiz,
        'sort_order' => 1,
        'pass_threshold' => 70,
        'xp_reward' => 10,
        'content_json' => [
            'questions' => [
                [
                    'text' => 'Câu 1',
                    'options' => ['Đúng', 'Sai'],
                    'correct' => 0,
                    'explanation' => 'Đáp án là A.',
                ],
                [
                    'text' => 'Câu 2',
                    'options' => ['Sai', 'Đúng'],
                    'correct' => 1,
                    'explanation' => 'Đáp án là B.',
                ],
            ],
        ],
    ]);

    UserLessonProgress::create([
        'user_id' => $user->id,
        'lesson_id' => $lesson->id,
        'status' => LessonProgressStatus::Unlocked,
    ]);

    UserGamification::create([
        'user_id' => $user->id,
        'total_xp' => 0,
        'current_streak' => 0,
        'longest_streak' => 0,
        'lives_count' => $lives,
        'lives_refill_at' => $lives === 0 ? now()->addHours(12) : null,
        'tournament_tier' => 'Đồng',
    ]);

    return [$course, $section, $lesson];
}

it('deducts one life per wrong checked answer and keeps check-answer idempotent per session', function () {
    $user = User::factory()->create();
    [$course, $section, $lesson] = createQuizLessonWithLives($user);

    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/check-answer", [
            'question_index' => 0,
            'answer' => 1,
            'session_id' => 'session-a',
        ])
        ->assertOk()
        ->assertJsonPath('data.correct', false)
        ->assertJsonPath('data.correct_answer', 0)
        ->assertJsonPath('data.lives_count', 4)
        ->assertJsonPath('data.is_out_of_lives', false);

    // Re-checking the same question in the same session must not deduct another life.
    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/check-answer", [
            'question_index' => 0,
            'answer' => 1,
            'session_id' => 'session-a',
        ])
        ->assertOk()
        ->assertJsonPath('data.lives_count', 4);

    expect(UserGamification::where('user_id', $user->id)->firstOrFail()->lives_count)->toBe(4)
        ->and(LessonQuizAnswer::where('lesson_id', $lesson->id)->count())->toBe(1);

    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/check-answer", [
            'question_index' => 1,
            'answer' => 1,
            'session_id' => 'session-a',
        ])
        ->assertOk()
        ->assertJsonPath('data.correct', true)
        ->assertJsonPath('data.lives_count', 4);

    // Submitting with the same session must not re-deduct lives for already checked answers.
    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/attempt", [
            'answers' => [1, 1],
            'session_id' => 'session-a',
        ])
        ->assertOk()
        ->assertJsonPath('data.passed', false)
        ->assertJsonPath('data.lives_count', 4);
});

it('deducts lives for wrong answers on direct quiz submission', function () {
    $user = User::factory()->create();
    [$course, $section, $lesson] = createQuizLessonWithLives($user);

    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/attempt", [
            'answers' => [1, 0],
            'session_id' => 'direct-session',
        ])
        ->assertOk()
        ->assertJsonPath('data.passed', false)
        ->assertJsonPath('data.lives_count', 3);

    expect(UserGamification::where('user_id', $user->id)->firstOrFail()->lives_count)->toBe(3)
        ->and(LessonQuizAnswer::where('lesson_id', $lesson->id)->where('life_consumed', true)->count())->toBe(2);
});

it('blocks check-answer with zero lives but still allows submitting a quiz with all answers', function () {
    $user = User::factory()->create();
    [$course, $section, $lesson] = createQuizLessonWithLives($user, 0);

    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/check-answer", [
            'question_index' => 0,
            'answer' => 0,
            'session_id' => 'session-b',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('lives');

    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/attempt", [
            'answers' => [0, 1],
            'session_id' => 'session-b',
        ])
        ->assertOk()
        ->assertJsonPath('data.passed', true)
        ->assertJsonPath('data.score', 100)
        ->assertJsonPath('data.lives_count', 0);

    expect(UserGamification::where('user_id', $user->id)->firstOrFail()->lives_count)->toBe(0);
});
