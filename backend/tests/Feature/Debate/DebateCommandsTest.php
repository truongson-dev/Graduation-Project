<?php

use App\Models\DebateSession;
use App\Models\DebateTurn;
use App\Models\User;
use Illuminate\Support\Carbon;

beforeEach(function () {
    $this->user = User::factory()->create();
});

it('closes stale preparing and in-progress debate sessions', function () {
    $this->travelTo(Carbon::parse('2026-12-28 10:00:00'));

    $oldInProgress = DebateSession::factory()->create([
        'user_id' => $this->user->id,
        'status' => 'in_progress',
        'last_activity_at' => now()->subMinutes(31),
    ]);

    $oldPreparing = DebateSession::factory()->create([
        'user_id' => $this->user->id,
        'status' => 'preparing',
        'last_activity_at' => null,
    ]);
    $oldPreparing->forceFill([
        'created_at' => now()->subMinutes(35),
        'updated_at' => now()->subMinutes(35),
    ])->save();

    $recent = DebateSession::factory()->create([
        'user_id' => $this->user->id,
        'status' => 'in_progress',
        'last_activity_at' => now()->subMinutes(10),
    ]);

    $oldCompleted = DebateSession::factory()->create([
        'user_id' => $this->user->id,
        'status' => 'completed',
        'last_activity_at' => now()->subHours(2),
    ]);

    $this->artisan('debate:close-stale')->assertSuccessful();

    expect($oldInProgress->fresh()->status)->toBe('cancelled')
        ->and($oldInProgress->fresh()->error_message)->not->toBeNull()
        ->and($oldPreparing->fresh()->status)->toBe('cancelled')
        ->and($recent->fresh()->status)->toBe('in_progress')
        ->and($oldCompleted->fresh()->status)->toBe('completed');
});

it('marks stuck AI turns and stuck judging sessions as failed', function () {
    $this->travelTo(Carbon::parse('2026-12-28 10:00:00'));

    $stuckSession = DebateSession::factory()->create([
        'user_id' => $this->user->id,
        'status' => 'in_progress',
        'current_turn_index' => 2,
    ]);

    $stuckTurn = DebateTurn::factory()->create([
        'debate_session_id' => $stuckSession->id,
        'turn_index' => 2,
        'phase' => 'opening',
        'side' => 'con',
        'speaker' => 'ai',
        'status' => 'generating',
        'started_at' => now()->subMinutes(6),
    ]);

    $recentTurn = DebateTurn::factory()->create([
        'debate_session_id' => $stuckSession->id,
        'turn_index' => 4,
        'phase' => 'rebuttal',
        'side' => 'con',
        'speaker' => 'ai',
        'status' => 'generating',
        'started_at' => now()->subMinutes(2),
    ]);

    $stuckJudging = DebateSession::factory()->create([
        'user_id' => $this->user->id,
        'status' => 'judging',
        'judging_started_at' => now()->subMinutes(21),
        'last_activity_at' => now()->subMinutes(21),
    ]);

    $recentJudging = DebateSession::factory()->create([
        'user_id' => $this->user->id,
        'status' => 'judging',
        'judging_started_at' => now()->subMinutes(10),
        'last_activity_at' => now()->subMinutes(10),
    ]);

    $this->artisan('debate:check-stuck')->assertSuccessful();

    expect($stuckTurn->fresh()->status)->toBe('failed')
        ->and($stuckTurn->fresh()->error_message)->not->toBeNull()
        ->and($recentTurn->fresh()->status)->toBe('generating')
        ->and($stuckJudging->fresh()->status)->toBe('failed')
        ->and($stuckJudging->fresh()->error_message)->not->toBeNull()
        ->and($recentJudging->fresh()->status)->toBe('judging')
        ->and($stuckSession->fresh()->status)->toBe('in_progress');
});
