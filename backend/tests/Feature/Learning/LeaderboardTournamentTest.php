<?php

use App\Models\CommunityProfile;
use App\Models\User;
use App\Models\UserDailyStreak;
use App\Models\UserGamification;
use App\Support\CommunityTextHelper;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;

uses(RefreshDatabase::class);

it('filters weekly leaderboard by tier and supports month and all periods', function () {
    config(['app.learning_timezone' => 'Asia/Ho_Chi_Minh']);
    $now = CarbonImmutable::parse('2026-11-18 14:00:00', 'Asia/Ho_Chi_Minh');
    $this->travelTo($now);

    $dongUser1 = User::factory()->create(['name' => 'Dong One']);
    $dongUser2 = User::factory()->create(['name' => 'Dong Two']);
    $bacUser = User::factory()->create(['name' => 'Bac Star']);

    CommunityProfile::create([
        'user_id' => $dongUser1->id,
        'username' => 'dong_one_custom',
    ]);

    UserGamification::create([
        'user_id' => $dongUser1->id,
        'total_xp' => 400,
        'tournament_tier' => 'Đồng',
    ]);
    UserGamification::create([
        'user_id' => $dongUser2->id,
        'total_xp' => 1500,
        'tournament_tier' => 'Đồng',
    ]);
    UserGamification::create([
        'user_id' => $bacUser->id,
        'total_xp' => 950,
        'tournament_tier' => 'Bạc',
    ]);

    // Current week (week starts 2026-11-16)
    UserDailyStreak::create([
        'user_id' => $dongUser1->id,
        'date' => '2026-11-17',
        'xp_earned' => 250,
        'lessons_completed' => 2,
    ]);
    UserDailyStreak::create([
        'user_id' => $dongUser2->id,
        'date' => '2026-11-18',
        'xp_earned' => 120,
        'lessons_completed' => 1,
    ]);
    UserDailyStreak::create([
        'user_id' => $bacUser->id,
        'date' => '2026-11-18',
        'xp_earned' => 500,
        'lessons_completed' => 3,
    ]);

    // Earlier in same month (2026-11-05)
    UserDailyStreak::create([
        'user_id' => $dongUser2->id,
        'date' => '2026-11-05',
        'xp_earned' => 600,
        'lessons_completed' => 4,
    ]);

    // Week period: only 'Đồng' users appear, ordered by weekly XP
    $weekRes = $this->actingAs($dongUser2)
        ->getJson('/api/v1/learning/leaderboard?period=week')
        ->assertOk()
        ->assertJsonPath('data.tier', 'Đồng')
        ->assertJsonPath('data.period', 'week')
        ->assertJsonPath('data.user_rank', 2)
        ->assertJsonPath('data.user_xp', 120)
        ->assertJsonPath('data.user_xp_this_week', 120);

    expect($weekRes->json('data.days_remaining'))->toBeGreaterThanOrEqual(1)
        ->and($weekRes->json('data.season_ends_at'))->not->toBeNull()
        ->and($weekRes->json('data.user_username'))->toBe(CommunityTextHelper::defaultUsernameFor($dongUser2))
        ->and(collect($weekRes->json('data.rankings'))->pluck('user_id')->all())
        ->toBe([$dongUser1->id, $dongUser2->id])
        ->and(collect($weekRes->json('data.rankings'))->pluck('username')->all())
        ->toBe(['dong_one_custom', CommunityTextHelper::defaultUsernameFor($dongUser2)]);

    // Month period: global monthly XP (dongUser2 = 720, bacUser = 500, dongUser1 = 250)
    $monthRes = $this->actingAs($dongUser2)
        ->getJson('/api/v1/learning/leaderboard?period=month')
        ->assertOk()
        ->assertJsonPath('data.period', 'month')
        ->assertJsonPath('data.user_rank', 1)
        ->assertJsonPath('data.user_xp', 720);

    expect(collect($monthRes->json('data.rankings'))->pluck('user_id')->all())
        ->toBe([$dongUser2->id, $bacUser->id, $dongUser1->id]);

    // All-time period: ordered by total_xp (dongUser2 = 1500, bacUser = 950, dongUser1 = 400)
    $allRes = $this->actingAs($dongUser1)
        ->getJson('/api/v1/learning/leaderboard?period=all')
        ->assertOk()
        ->assertJsonPath('data.period', 'all')
        ->assertJsonPath('data.user_rank', 3)
        ->assertJsonPath('data.user_xp', 400);

    expect(collect($allRes->json('data.rankings'))->pluck('user_id')->all())
        ->toBe([$dongUser2->id, $bacUser->id, $dongUser1->id]);

    // Invalid period
    $this->actingAs($dongUser1)
        ->getJson('/api/v1/learning/leaderboard?period=invalid')
        ->assertUnprocessable();
});

it('settles weekly tournament promotions and relegations idempotently', function () {
    config(['app.learning_timezone' => 'Asia/Ho_Chi_Minh']);
    // Current moment is Monday 2026-11-23 00:05; previous week is 2026-11-16..2026-11-22
    $now = CarbonImmutable::parse('2026-11-23 00:05:00', 'Asia/Ho_Chi_Minh');
    $this->travelTo($now);

    $bacUsers = [];
    foreach (range(1, 10) as $place) {
        $u = User::factory()->create(['name' => "Bac {$place}"]);
        UserGamification::create([
            'user_id' => $u->id,
            'total_xp' => (11 - $place) * 100,
            'tournament_tier' => 'Bạc',
        ]);
        UserDailyStreak::create([
            'user_id' => $u->id,
            'date' => '2026-11-20',
            'xp_earned' => (11 - $place) * 100,
            'lessons_completed' => 1,
        ]);
        $bacUsers[$place] = $u;
    }

    // Zero-XP user in 'Vàng' must NOT be promoted even if few people in 'Vàng'
    $inactiveGold = User::factory()->create(['name' => 'Inactive Gold']);
    UserGamification::create([
        'user_id' => $inactiveGold->id,
        'total_xp' => 0,
        'tournament_tier' => 'Vàng',
    ]);

    // Max tier user stays at Kim Cương
    $diamondTop = User::factory()->create(['name' => 'Diamond Top']);
    UserGamification::create([
        'user_id' => $diamondTop->id,
        'total_xp' => 5000,
        'tournament_tier' => 'Kim Cương',
    ]);
    UserDailyStreak::create([
        'user_id' => $diamondTop->id,
        'date' => '2026-11-20',
        'xp_earned' => 900,
        'lessons_completed' => 3,
    ]);

    Artisan::call('tournament:settle-weekly');

    // Top 3 promoted to Vàng
    foreach ([1, 2, 3] as $place) {
        $gam = UserGamification::where('user_id', $bacUsers[$place]->id)->firstOrFail();
        expect($gam->tournament_tier)->toBe('Vàng')
            ->and($gam->tournament_rank)->toBe($place);
    }

    // 4..7 stay in Bạc
    foreach ([4, 5, 6, 7] as $place) {
        $gam = UserGamification::where('user_id', $bacUsers[$place]->id)->firstOrFail();
        expect($gam->tournament_tier)->toBe('Bạc')
            ->and($gam->tournament_rank)->toBe($place);
    }

    // 8..10 relegated to Đồng
    foreach ([8, 9, 10] as $place) {
        $gam = UserGamification::where('user_id', $bacUsers[$place]->id)->firstOrFail();
        expect($gam->tournament_tier)->toBe('Đồng')
            ->and($gam->tournament_rank)->toBe($place);
    }

    expect(UserGamification::where('user_id', $inactiveGold->id)->value('tournament_tier'))->toBe('Vàng')
        ->and(UserGamification::where('user_id', $diamondTop->id)->value('tournament_tier'))->toBe('Kim Cương');

    // Re-running for the exact same week must be idempotent (no double promotion to Lam Ngọc)
    Artisan::call('tournament:settle-weekly');
    expect(UserGamification::where('user_id', $bacUsers[1]->id)->value('tournament_tier'))->toBe('Vàng')
        ->and(UserGamification::where('user_id', $bacUsers[8]->id)->value('tournament_tier'))->toBe('Đồng');
});

it('returns live tournament_rank from gamification endpoint', function () {
    config(['app.learning_timezone' => 'Asia/Ho_Chi_Minh']);
    $now = CarbonImmutable::parse('2026-11-18 14:00:00', 'Asia/Ho_Chi_Minh');
    $this->travelTo($now);

    $leader = User::factory()->create();
    $me = User::factory()->create();

    UserDailyStreak::create([
        'user_id' => $leader->id,
        'date' => '2026-11-17',
        'xp_earned' => 300,
        'lessons_completed' => 2,
    ]);
    UserDailyStreak::create([
        'user_id' => $me->id,
        'date' => '2026-11-18',
        'xp_earned' => 100,
        'lessons_completed' => 1,
    ]);

    $this->actingAs($me)
        ->getJson('/api/v1/learning/gamification')
        ->assertOk()
        ->assertJsonPath('data.tournament_tier', 'Đồng')
        ->assertJsonPath('data.tournament_rank', 2);
});
