<?php

use App\Models\LearningPath;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Database\Seeders\LearningPathSeeder;
use Illuminate\Support\Facades\Hash;

it('throws a RuntimeException when seeding in production without admin config', function () {
    config([
        'app.seed_admin_email' => null,
        'app.seed_admin_password' => null,
    ]);

    $originalEnv = app()->environment();
    app()->detectEnvironment(fn (): string => 'production');

    try {
        expect(fn () => $this->artisan('db:seed', ['--force' => true]))
            ->toThrow(RuntimeException::class);
    } finally {
        app()->detectEnvironment(fn (): string => $originalEnv);
    }
});

it('seeds configured admin credentials in production', function () {
    config([
        'app.seed_admin_email' => 'prod-admin@example.com',
        'app.seed_admin_password' => 'ProdSecret!123',
    ]);

    $originalEnv = app()->environment();
    app()->detectEnvironment(fn (): string => 'production');

    try {
        $this->artisan('db:seed', ['--force' => true])->assertSuccessful();
    } finally {
        app()->detectEnvironment(fn (): string => $originalEnv);
    }

    $admin = User::where('email', 'prod-admin@example.com')->first();

    expect($admin)->not->toBeNull()
        ->and($admin->email_verified_at)->not->toBeNull()
        ->and($admin->status)->toBe('active')
        ->and($admin->hasRole('admin'))->toBeTrue()
        ->and(Hash::check('ProdSecret!123', $admin->password))->toBeTrue()
        ->and(User::where('email', 'admin@softskill.test')->exists())->toBeFalse();
});

it('uses seed_admin config in non-production and falls back safely when unset', function () {
    config([
        'app.seed_admin_email' => 'custom-dev@example.com',
        'app.seed_admin_password' => 'CustomDev!123',
    ]);

    $this->seed(DatabaseSeeder::class);

    $customAdmin = User::where('email', 'custom-dev@example.com')->first();
    expect($customAdmin)->not->toBeNull()
        ->and($customAdmin->hasRole('admin'))->toBeTrue()
        ->and(Hash::check('CustomDev!123', $customAdmin->password))->toBeTrue();

    config([
        'app.seed_admin_email' => null,
        'app.seed_admin_password' => null,
    ]);

    $this->seed(DatabaseSeeder::class);

    $fallbackAdmin = User::where('email', 'admin@softskill.test')->first();
    expect($fallbackAdmin)->not->toBeNull()
        ->and($fallbackAdmin->hasRole('admin'))->toBeTrue()
        ->and(Hash::check('AdminPassword123!', $fallbackAdmin->password))->toBeTrue();
});

it('explicitly sets published status in LearningPathSeeder', function () {
    LearningPath::create([
        'title' => 'Old Draft',
        'slug' => 'ky-nang-mem',
        'description' => 'Draft description',
        'sort_order' => 99,
        'status' => 'draft',
        'is_active' => false,
    ]);

    $this->seed(LearningPathSeeder::class);

    $path = LearningPath::where('slug', 'ky-nang-mem')->first();

    expect($path)->not->toBeNull()
        ->and($path->status)->toBe('published')
        ->and($path->is_active)->toBeTrue();
});

it('includes active status in UserFactory definition', function () {
    $raw = User::factory()->raw();
    $user = User::factory()->create();

    expect($raw)->toHaveKey('status', 'active')
        ->and($user->status)->toBe('active');
});
