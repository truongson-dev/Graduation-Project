<?php

use App\Models\User;

it('returns debate configuration, script, and rubric for authenticated learners', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->getJson('/api/v1/debate/config')->assertOk();

    $response
        ->assertJsonPath('data.timer.text.prep_seconds', 60)
        ->assertJsonPath('data.timer.text.turn_seconds.opening', 180)
        ->assertJsonPath('data.timer.text.turn_seconds.rebuttal', 180)
        ->assertJsonPath('data.timer.text.turn_seconds.closing', 120)
        ->assertJsonPath('data.timer.text.inactivity_cancel_minutes', 30)
        ->assertJsonPath('data.timer.voice.prep_seconds', 30)
        ->assertJsonPath('data.timer.voice.turn_seconds.opening', 60)
        ->assertJsonPath('data.timer.voice.turn_seconds.closing', 45)
        ->assertJsonPath('data.xp.completion', 20)
        ->assertJsonPath('data.xp.bonus', 10)
        ->assertJsonPath('data.xp.bonus_threshold', 80)
        ->assertJsonPath('data.xp.daily_max_sessions', 2)
        ->assertJsonPath('data.xp.min_valid_turn_chars', 80)
        ->assertJsonPath('data.limits.min_topic_chars', 10)
        ->assertJsonPath('data.limits.max_topic_chars', 200)
        ->assertJsonPath('data.limits.max_input_chars', 2000)
        ->assertJsonPath('data.limits.max_sessions_per_day', 15)
        ->assertJsonPath('data.rubric.max_criterion_score', 25)
        ->assertJsonPath('data.rubric.bands.0.min', 0)
        ->assertJsonPath('data.rubric.bands.0.max', 39)
        ->assertJsonPath('data.rubric.bands.4.min', 90)
        ->assertJsonPath('data.rubric.bands.4.max', 100);

    $script = $response->json('data.script');

    expect($script)->toHaveCount(6)
        ->and(array_column($script, 'phase'))->toBe(['opening', 'opening', 'rebuttal', 'rebuttal', 'closing', 'closing'])
        ->and(array_column($script, 'side'))->toBe(['pro', 'con', 'pro', 'con', 'pro', 'con'])
        ->and(array_column($script, 'duration_seconds'))->toBe([180, 180, 180, 180, 120, 120]);

    $criteria = $response->json('data.rubric.criteria');

    expect(array_column($criteria, 'key'))->toBe(['logic_structure', 'evidence', 'rebuttal', 'expression'])
        ->and($criteria[0]['levels'])->toHaveCount(4);
});

it('requires authentication to read debate configuration', function () {
    $this->getJson('/api/v1/debate/config')->assertUnauthorized();
});
