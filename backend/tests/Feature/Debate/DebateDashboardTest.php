<?php

use App\Models\DebateSession;
use App\Models\DebateTurn;
use App\Models\User;
use Carbon\CarbonImmutable;

it('counts completed debate sessions with submitted learner turns in today activity', function () {
    $timezone = (string) config('app.learning_timezone', 'Asia/Ho_Chi_Minh');
    $now = CarbonImmutable::parse('2026-12-28 12:00:00', $timezone);
    $this->travelTo($now);

    $user = User::factory()->create();

    $todayCounted = DebateSession::factory()->create([
        'user_id' => $user->id,
        'status' => 'completed',
        'created_at' => $now->utc(),
        'updated_at' => $now->utc(),
    ]);

    DebateTurn::factory()->create([
        'debate_session_id' => $todayCounted->id,
        'turn_index' => 1,
        'phase' => 'opening',
        'side' => 'pro',
        'speaker' => 'learner',
        'status' => 'completed',
        'content' => 'Lập luận của tôi có nội dung rõ ràng.',
    ]);

    $todayAllSkipped = DebateSession::factory()->create([
        'user_id' => $user->id,
        'status' => 'completed',
        'created_at' => $now->utc(),
        'updated_at' => $now->utc(),
    ]);

    DebateTurn::factory()->create([
        'debate_session_id' => $todayAllSkipped->id,
        'turn_index' => 1,
        'phase' => 'opening',
        'side' => 'pro',
        'speaker' => 'learner',
        'status' => 'skipped',
        'content' => null,
    ]);

    $todayCancelled = DebateSession::factory()->create([
        'user_id' => $user->id,
        'status' => 'cancelled',
        'created_at' => $now->utc(),
        'updated_at' => $now->utc(),
    ]);

    DebateTurn::factory()->create([
        'debate_session_id' => $todayCancelled->id,
        'turn_index' => 1,
        'phase' => 'opening',
        'side' => 'pro',
        'speaker' => 'learner',
        'status' => 'completed',
        'content' => 'Nội dung nhưng phiên đã hủy.',
    ]);

    $yesterday = $now->subDay();

    $yesterdayCounted = DebateSession::factory()->create([
        'user_id' => $user->id,
        'status' => 'completed',
        'created_at' => $yesterday->utc(),
        'updated_at' => $yesterday->utc(),
    ]);

    DebateTurn::factory()->create([
        'debate_session_id' => $yesterdayCounted->id,
        'turn_index' => 1,
        'phase' => 'opening',
        'side' => 'pro',
        'speaker' => 'learner',
        'status' => 'completed',
        'content' => 'Nội dung của ngày hôm qua.',
    ]);

    $response = $this->actingAs($user)
        ->getJson('/api/v1/learning/dashboard?days=7')
        ->assertOk();

    $series = collect($response->json('data.activity_series'));

    $todayPoint = $series->last();
    $yesterdayPoint = $series->get(count($series) - 2);

    expect($todayPoint['date'])->toBe($now->toDateString())
        ->and($todayPoint['debates_count'])->toBe(1)
        ->and($todayPoint['presentations_count'])->toBe(0)
        ->and($todayPoint['lessons_completed'])->toBe(0)
        ->and($todayPoint['completed'])->toBeTrue()
        ->and($yesterdayPoint['date'])->toBe($yesterday->toDateString())
        ->and($yesterdayPoint['debates_count'])->toBe(1)
        ->and($yesterdayPoint['completed'])->toBeTrue()
        ->and($response->json('data.overview.lessons_completed_total'))->toBe(0)
        ->and($response->json('data.overview.current_streak'))->toBe(0);
});
