<?php

use App\Enums\LessonProgressStatus;
use App\Enums\LessonType;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\LessonExerciseAnswer;
use App\Models\LessonExerciseAttempt;
use App\Models\Section;
use App\Models\User;
use App\Models\UserGamification;
use App\Models\UserLessonProgress;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

function createExerciseLesson(array $contentJson = [], int $xpReward = 20): array
{
    $course = Course::create([
        'title' => 'Khóa học bài tập',
        'slug' => 'khoa-hoc-bai-tap-'.uniqid(),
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
        'title' => 'Bài học có bài tập',
        'type' => LessonType::Video,
        'sort_order' => 1,
        'pass_threshold' => 0,
        'xp_reward' => $xpReward,
        'content_json' => array_merge([
            'url' => '/videos/bai-hoc.mp4',
            'exercise_enabled' => true,
            'exercise_pass_threshold' => 50,
            'review_game' => [
                [
                    'type' => 'choice',
                    'question' => '2 + 2 bằng mấy?',
                    'options' => ['3', '4'],
                    'correct' => 1,
                    'explanation' => '2 + 2 = 4.',
                ],
                [
                    'type' => 'true_false',
                    'question' => 'Bầu trời màu xanh.',
                    'correct' => true,
                    'explanation' => 'Đúng.',
                ],
            ],
        ], $contentJson),
    ]);

    return [$course, $section, $lesson];
}

it('forbids starting, answering, or finishing an exercise until the lesson is passed', function () {
    [$course, $section, $lesson] = createExerciseLesson();
    $user = User::factory()->create();

    $progress = UserLessonProgress::create([
        'user_id' => $user->id,
        'lesson_id' => $lesson->id,
        'status' => LessonProgressStatus::Unlocked,
    ]);

    $attempt = LessonExerciseAttempt::create([
        'user_id' => $user->id,
        'lesson_id' => $lesson->id,
        'status' => LessonExerciseAttempt::STATUS_IN_PROGRESS,
        'total_questions' => 2,
    ]);

    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/exercise/start")
        ->assertForbidden()
        ->assertJsonPath('message', 'Bạn cần hoàn thành bài học trước khi làm bài tập.');

    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/exercise/answer", [
            'attempt_id' => $attempt->id,
            'question_index' => 0,
            'answer' => 1,
        ])
        ->assertForbidden()
        ->assertJsonPath('message', 'Bạn cần hoàn thành bài học trước khi làm bài tập.');

    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/exercise/finish", [
            'attempt_id' => $attempt->id,
        ])
        ->assertForbidden()
        ->assertJsonPath('message', 'Bạn cần hoàn thành bài học trước khi làm bài tập.');

    expect($progress->refresh()->status)->toBe(LessonProgressStatus::Unlocked);

    foreach ([LessonProgressStatus::InProgress, LessonProgressStatus::Failed] as $status) {
        $progress->update(['status' => $status]);

        $this->actingAs($user)
            ->postJson("/api/v1/learning/lessons/{$lesson->id}/exercise/start")
            ->assertForbidden()
            ->assertJsonPath('message', 'Bạn cần hoàn thành bài học trước khi làm bài tập.');
    }

    $progress->update(['status' => LessonProgressStatus::Passed]);

    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/exercise/start")
        ->assertOk();
});

it('sanitizes exercise questions in lesson detail and grades answers with idempotent life deduction', function () {
    [$course, $section, $lesson] = createExerciseLesson();
    $user = User::factory()->create();

    UserLessonProgress::create([
        'user_id' => $user->id,
        'lesson_id' => $lesson->id,
        'status' => LessonProgressStatus::Unlocked,
    ]);

    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/attempt", [
            'completed' => true,
        ])
        ->assertOk();

    expect(UserLessonProgress::where('user_id', $user->id)->where('lesson_id', $lesson->id)->firstOrFail()->status)
        ->toBe(LessonProgressStatus::Passed)
        ->and(UserGamification::where('user_id', $user->id)->firstOrFail()->total_xp)->toBe(20);

    $showResponse = $this->actingAs($user)
        ->getJson("/api/v1/learning/lessons/{$lesson->id}")
        ->assertOk();

    expect($showResponse->json('data.content.exercise_enabled'))->toBeTrue()
        ->and($showResponse->json('data.content.exercisable'))->toBeTrue()
        ->and($showResponse->json('data.content.review_game.0'))->not->toHaveKey('correct')
        ->and($showResponse->json('data.content.review_game.0'))->not->toHaveKey('explanation')
        ->and($showResponse->json('data.content.review_game.0.options'))->toBe(['3', '4']);

    $startResponse = $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/exercise/start")
        ->assertOk()
        ->assertJsonStructure([
            'data' => [
                'attempt_id',
                'total_questions',
                'questions',
                'lives_count',
                'lives_max',
                'lives_refill_at',
            ],
        ]);

    expect($startResponse->json('data.questions.0'))->not->toHaveKey('correct')
        ->and($startResponse->json('data.lives_count'))->toBe(5)
        ->and($startResponse->json('data.total_questions'))->toBe(2);

    $attemptId = $startResponse->json('data.attempt_id');

    $wrongResponse = $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/exercise/answer", [
            'attempt_id' => $attemptId,
            'question_index' => 0,
            'answer' => 0,
        ])
        ->assertOk();

    expect($wrongResponse->json('data.correct'))->toBeFalse()
        ->and($wrongResponse->json('data.correct_answer'))->toBe(1)
        ->and($wrongResponse->json('data.lives_count'))->toBe(4)
        ->and($wrongResponse->json('data.is_out_of_lives'))->toBeFalse();

    // Retrying the same answered question must not deduct another life.
    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/exercise/answer", [
            'attempt_id' => $attemptId,
            'question_index' => 0,
            'answer' => 0,
        ])
        ->assertOk()
        ->assertJsonPath('data.lives_count', 4);

    expect(LessonExerciseAnswer::where('attempt_id', $attemptId)->count())->toBe(1)
        ->and(UserGamification::where('user_id', $user->id)->firstOrFail()->lives_count)->toBe(4);

    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/exercise/answer", [
            'attempt_id' => $attemptId,
            'question_index' => 1,
            'answer' => true,
        ])
        ->assertOk()
        ->assertJsonPath('data.correct', true)
        ->assertJsonPath('data.lives_count', 4);

    $finishResponse = $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/exercise/finish", [
            'attempt_id' => $attemptId,
        ])
        ->assertOk();

    expect($finishResponse->json('data.passed'))->toBeTrue()
        ->and($finishResponse->json('data.score'))->toBe(50)
        ->and($finishResponse->json('data.correct_count'))->toBe(1)
        ->and($finishResponse->json('data.wrong_count'))->toBe(1)
        ->and($finishResponse->json('data.xp_earned'))->toBe(0);

    $progress = UserLessonProgress::where('user_id', $user->id)
        ->where('lesson_id', $lesson->id)
        ->firstOrFail();
    expect($progress->status)->toBe(LessonProgressStatus::Passed);

    // Finishing again is idempotent and does not award XP twice.
    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/exercise/finish", [
            'attempt_id' => $attemptId,
        ])
        ->assertOk()
        ->assertJsonPath('data.xp_earned', 0)
        ->assertJsonPath('data.score', 50);

    expect(UserGamification::where('user_id', $user->id)->firstOrFail()->total_xp)->toBe(20);
});

it('stops an exercise when lives reach zero before the last question', function () {
    [$course, $section, $lesson] = createExerciseLesson();
    $user = User::factory()->create();

    UserLessonProgress::create([
        'user_id' => $user->id,
        'lesson_id' => $lesson->id,
        'status' => LessonProgressStatus::Passed,
    ]);
    UserGamification::create([
        'user_id' => $user->id,
        'total_xp' => 0,
        'current_streak' => 0,
        'longest_streak' => 0,
        'lives_count' => 1,
        'tournament_tier' => 'Đồng',
    ]);

    $startResponse = $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/exercise/start")
        ->assertOk();
    $attemptId = $startResponse->json('data.attempt_id');

    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/exercise/answer", [
            'attempt_id' => $attemptId,
            'question_index' => 0,
            'answer' => 0,
        ])
        ->assertOk()
        ->assertJsonPath('data.lives_count', 0)
        ->assertJsonPath('data.is_out_of_lives', true)
        ->assertJsonPath('data.attempt_status', LessonExerciseAttempt::STATUS_OUT_OF_LIVES);

    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/exercise/answer", [
            'attempt_id' => $attemptId,
            'question_index' => 1,
            'answer' => true,
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('lives');

    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/exercise/finish", [
            'attempt_id' => $attemptId,
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('lives');

    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/exercise/start")
        ->assertUnprocessable()
        ->assertJsonValidationErrors('lives');
});

it('allows finishing an exercise when the last answer uses the final life', function () {
    [$course, $section, $lesson] = createExerciseLesson([
        'review_game' => [
            [
                'type' => 'choice',
                'question' => 'Câu duy nhất',
                'options' => ['Sai', 'Đúng'],
                'correct' => 1,
            ],
        ],
    ]);
    $user = User::factory()->create();

    UserLessonProgress::create([
        'user_id' => $user->id,
        'lesson_id' => $lesson->id,
        'status' => LessonProgressStatus::Passed,
    ]);
    UserGamification::create([
        'user_id' => $user->id,
        'total_xp' => 0,
        'current_streak' => 0,
        'longest_streak' => 0,
        'lives_count' => 1,
        'tournament_tier' => 'Đồng',
    ]);

    $attemptId = $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/exercise/start")
        ->assertOk()
        ->json('data.attempt_id');

    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/exercise/answer", [
            'attempt_id' => $attemptId,
            'question_index' => 0,
            'answer' => 0,
        ])
        ->assertOk()
        ->assertJsonPath('data.lives_count', 0)
        ->assertJsonPath('data.is_out_of_lives', false)
        ->assertJsonPath('data.attempt_status', LessonExerciseAttempt::STATUS_IN_PROGRESS);

    $this->actingAs($user)
        ->postJson("/api/v1/learning/lessons/{$lesson->id}/exercise/finish", [
            'attempt_id' => $attemptId,
        ])
        ->assertOk()
        ->assertJsonPath('data.passed', false)
        ->assertJsonPath('data.score', 0);

    expect(UserLessonProgress::where('user_id', $user->id)->where('lesson_id', $lesson->id)->firstOrFail()->status)
        ->toBe(LessonProgressStatus::Passed);
});
