<?php

use App\Models\AiUsageLog;
use App\Models\User;
use Illuminate\Support\Carbon;
use Spatie\Permission\Models\Role;

beforeEach(function () {
    Role::findOrCreate('admin', 'web');
    Role::findOrCreate('student', 'web');
});

function createAdminUser(): User
{
    $admin = User::factory()->create();
    $admin->assignRole('admin');

    return $admin;
}

it('rejects unauthenticated and non-admin requests to admin ai usage endpoints', function () {
    $student = User::factory()->create();
    $student->assignRole('student');

    $this->getJson('/api/v1/admin/ai-usage')->assertUnauthorized();
    $this->getJson('/api/v1/admin/ai-usage/summary')->assertUnauthorized();

    $this->actingAs($student)->getJson('/api/v1/admin/ai-usage')->assertForbidden();
    $this->actingAs($student)->getJson('/api/v1/admin/ai-usage/summary')->assertForbidden();
});

it('aggregates usage, cost, cache and error metrics by feature and day', function () {
    $this->travelTo(Carbon::parse('2026-12-21 10:00:00'));

    $admin = createAdminUser();
    $student = User::factory()->create();

    AiUsageLog::factory()->create([
        'request_id' => 'req-chat-1',
        'feature' => 'chat',
        'component' => 'preflight',
        'provider' => 'gemini-decisions',
        'model' => 'gemini-decision-2',
        'user_id' => $student->id,
        'input_tokens' => 100,
        'output_tokens' => 0,
        'estimated_cost_usd' => 0.00001000,
        'latency_ms' => 50,
        'created_at' => now(),
    ]);

    AiUsageLog::factory()->create([
        'request_id' => 'req-chat-1',
        'feature' => 'chat',
        'component' => 'chat_reply',
        'provider' => 'gemini',
        'model' => 'gemini-3.1-flash-lite',
        'user_id' => $student->id,
        'input_tokens' => 1000,
        'output_tokens' => 250,
        'estimated_cost_usd' => 0.00062500,
        'latency_ms' => 800,
        'created_at' => now(),
    ]);

    AiUsageLog::factory()->create([
        'request_id' => 'req-chat-2',
        'feature' => 'chat',
        'component' => 'chat_response_cache',
        'provider' => 'cache',
        'model' => null,
        'user_id' => $student->id,
        'input_tokens' => 0,
        'output_tokens' => 0,
        'estimated_cost_usd' => 0.0,
        'latency_ms' => 5,
        'created_at' => now(),
    ]);

    AiUsageLog::factory()->create([
        'request_id' => 'req-grade-1',
        'feature' => 'answer_grading',
        'component' => 'answer_grader',
        'provider' => 'gemini',
        'model' => 'gemini-3.1-flash-lite',
        'user_id' => $student->id,
        'input_tokens' => 800,
        'output_tokens' => 200,
        'estimated_cost_usd' => 0.00050000,
        'latency_ms' => 1200,
        'status' => 'error',
        'created_at' => now(),
    ]);

    AiUsageLog::factory()->create([
        'request_id' => 'req-old',
        'feature' => 'chat',
        'component' => 'chat_reply',
        'user_id' => $student->id,
        'input_tokens' => 5000,
        'output_tokens' => 5000,
        'estimated_cost_usd' => 1.0,
        'created_at' => now()->subDays(10),
    ]);

    $response = $this->actingAs($admin)->getJson('/api/v1/admin/ai-usage/summary?days=7');

    $response->assertOk()
        ->assertJsonPath('data.days', 7)
        ->assertJsonPath('data.totals.calls', 4)
        ->assertJsonPath('data.totals.errors', 1)
        ->assertJsonPath('data.totals.input_tokens', 1900)
        ->assertJsonPath('data.totals.output_tokens', 450)
        ->assertJsonPath('data.totals.total_tokens', 2350)
        ->assertJsonPath('data.totals.cache_hits', 1)
        ->assertJsonPath('data.totals.cache_hit_rate', 0.25)
        ->assertJsonPath('data.totals.error_rate', 0.25)
        ->assertJsonPath('data.totals.total_cost_usd', 0.001135)
        ->assertJsonPath('data.totals.average_chat_cost_usd', 0.000635)
        ->assertJsonPath('data.totals.estimated_cache_savings_usd', 0.000635);

    $features = collect($response->json('data.features'))->keyBy('feature');

    expect($features->keys()->all())->toContain('chat', 'answer_grading')
        ->and($features['chat']['calls'])->toBe(3)
        ->and($features['chat']['cache_hits'])->toBe(1)
        ->and($features['answer_grading']['calls'])->toBe(1)
        ->and($features['answer_grading']['errors'])->toBe(1)
        ->and((float) $features['chat']['total_cost_usd'])->toBe(0.000635);

    $trend = collect($response->json('data.trend'))->keyBy('date');

    expect($trend)->toHaveCount(7)
        ->and($trend['2026-12-21']['calls'])->toBe(4)
        ->and($trend['2026-12-21']['cache_hits'])->toBe(1)
        ->and((float) $trend['2026-12-21']['total_cost_usd'])->toBe(0.001135);
});

it('lists and filters ai usage logs with pagination', function () {
    $this->travelTo(Carbon::parse('2026-12-21 10:00:00'));

    $admin = createAdminUser();
    $student = User::factory()->create(['name' => 'Học viên A']);
    $other = User::factory()->create(['name' => 'Học viên B']);

    AiUsageLog::factory()->create([
        'feature' => 'answer_grading',
        'component' => 'answer_grader',
        'status' => 'error',
        'user_id' => $student->id,
        'created_at' => now()->subHour(),
    ]);
    AiUsageLog::factory()->create([
        'feature' => 'chat',
        'component' => 'chat_reply',
        'status' => 'success',
        'user_id' => $other->id,
        'created_at' => now(),
    ]);

    $response = $this->actingAs($admin)
        ->getJson('/api/v1/admin/ai-usage?feature=answer_grading&status=error&per_page=10');

    $response->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.feature', 'answer_grading')
        ->assertJsonPath('data.0.component', 'answer_grader')
        ->assertJsonPath('data.0.user.name', 'Học viên A')
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('meta.days', 7);

    $this->actingAs($admin)
        ->getJson('/api/v1/admin/ai-usage?days=5')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('days');

    $this->actingAs($admin)
        ->getJson('/api/v1/admin/ai-usage?status=unknown')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('status');
});

it('prunes old ai usage logs according to the configured retention', function () {
    $this->travelTo(Carbon::parse('2026-12-21 10:00:00'));

    $old = AiUsageLog::factory()->create(['created_at' => now()->subDays(95)]);
    $recent = AiUsageLog::factory()->create(['created_at' => now()->subDays(10)]);

    $this->artisan('ai:prune-usage')
        ->assertSuccessful();

    $this->assertModelMissing($old);
    $this->assertModelExists($recent);
});
