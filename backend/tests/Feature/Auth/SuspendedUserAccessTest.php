<?php

use App\Auth\AuthTokenService;
use App\Models\PresentationSession;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Laravel\Socialite\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;
use Spatie\Permission\Models\Role;

it('blocks suspended users across login, refresh token, and sanctum api calls, and revokes tokens on suspend', function () {
    Role::findOrCreate('admin', 'web');
    Role::findOrCreate('student', 'web');

    $admin = User::factory()->create();
    $admin->assignRole('admin');

    $student = User::factory()->create(['status' => 'active', 'password' => 'Secret@123']);
    $student->assignRole('student');

    $pair = app(AuthTokenService::class)->issue($student, 'mobile');

    // Admin suspends student -> existing tokens immediately revoked
    $this->actingAs($admin)->patchJson("/api/v1/admin/users/{$student->id}/status", [
        'status' => 'suspended',
    ])->assertOk();

    // Clear the in-memory web guard from actingAs($admin) before testing student credentials/tokens.
    auth()->forgetGuards();

    $this->postJson('/api/v1/auth/login', [
        'email' => $student->email,
        'password' => 'Secret@123',
        'device_name' => 'mobile',
    ])->assertStatus(403);

    $this->postJson('/api/v1/auth/refresh', [
        'refresh_token' => $pair->refresh_token,
    ])->assertUnauthorized();

    $this->withToken($pair->token)->getJson('/api/v1/auth/me')->assertUnauthorized();
});

it('rejects sanctum personal access tokens and active sessions when user is suspended', function () {
    $student = User::factory()->create(['status' => 'active']);
    $pair = app(AuthTokenService::class)->issue($student, 'mobile');

    // Simulate direct status flip without prior token deletion
    $student->forceFill(['status' => 'suspended'])->save();

    $this->withToken($pair->token)->getJson('/api/v1/auth/me')->assertUnauthorized();

    $this->actingAs($student)->getJson('/api/v1/profile/me')
        ->assertStatus(403)
        ->assertJsonPath('message', 'Tài khoản của bạn đã bị tạm khóa.');
});

it('blocks suspended users on email verification, password reset, and google oauth', function () {
    config([
        'services.google.client_id' => 'test-client-id',
        'services.google.client_secret' => 'test-client-secret',
        'services.google.redirect' => 'http://localhost/api/v1/auth/social/google/callback',
    ]);

    $student = User::factory()->unverified()->create([
        'status' => 'suspended',
        'email' => 'suspended@example.com',
        'password' => 'OldPass1!',
        'google_id' => 'google-suspended',
        'avatar_url' => 'https://example.com/old.png',
    ]);

    // Email verification blocked
    $verifyUrl = URL::temporarySignedRoute('verification.verify', now()->addMinutes(60), [
        'id' => $student->id,
        'hash' => sha1($student->email),
    ]);
    $this->getJson($verifyUrl)->assertStatus(403);
    expect($student->fresh()->hasVerifiedEmail())->toBeFalse();

    // Password reset blocked
    $resetToken = Password::broker()->createToken($student);
    $this->postJson('/api/v1/auth/reset-password', [
        'token' => $resetToken,
        'email' => $student->email,
        'password' => 'NewPass123!',
        'password_confirmation' => 'NewPass123!',
    ])->assertStatus(403);
    expect(Hash::check('OldPass1!', $student->fresh()->password))->toBeTrue();

    // Google OAuth callback blocked without mutating avatar_url
    Socialite::fake('google', SocialiteUser::fake([
        'id' => 'google-suspended',
        'name' => 'Suspended User',
        'email' => 'suspended@example.com',
        'avatar' => 'https://example.com/new.png',
        'email_verified' => true,
    ]));

    $state = $this->getJson('/api/v1/auth/social/google/redirect?device_name=pixel-8')
        ->json('data.state');

    $this->getJson('/api/v1/auth/social/google/callback?code=fake-code&state='.$state)
        ->assertStatus(403);
    expect($student->fresh()->avatar_url)->toBe('https://example.com/old.png');

    // Google OAuth exchange blocked if user was suspended after callback issued code
    $code = Str::random(40);
    Cache::put('auth:oauth:exchange:'.hash('sha256', $code), $student->id, now()->addMinutes(2));
    $this->postJson('/api/v1/auth/social/exchange', ['code' => $code])
        ->assertStatus(403);
});

it('revokes tokens, refresh tokens, and db sessions on password update, admin demotion, and revokeAllForUser', function () {
    Role::findOrCreate('admin', 'web');
    Role::findOrCreate('student', 'web');

    $admin = User::factory()->create();
    $admin->assignRole('admin');

    $user = User::factory()->create(['password' => 'OldPass@123']);
    $user->assignRole('admin');
    $pair = app(AuthTokenService::class)->issue($user, 'mobile');

    config(['session.driver' => 'database']);
    DB::table(config('session.table', 'sessions'))->insert([
        'id' => Str::random(40),
        'user_id' => $user->id,
        'ip_address' => '127.0.0.1',
        'user_agent' => 'phpunit',
        'payload' => base64_encode('test'),
        'last_activity' => time(),
    ]);

    // Demote admin -> revokes all tokens and DB sessions
    $this->actingAs($admin)->putJson("/api/v1/admin/users/{$user->id}", [
        'role' => 'student',
    ])->assertOk();

    auth()->forgetGuards();

    expect($user->tokens()->count())->toBe(0)
        ->and($user->refreshTokens()->whereNull('revoked_at')->count())->toBe(0)
        ->and(DB::table(config('session.table', 'sessions'))->where('user_id', $user->id)->count())->toBe(0);

    // Issue new pair + DB session, then update password via profile
    $pair2 = app(AuthTokenService::class)->issue($user, 'mobile');
    DB::table(config('session.table', 'sessions'))->insert([
        'id' => Str::random(40),
        'user_id' => $user->id,
        'ip_address' => '127.0.0.1',
        'user_agent' => 'phpunit',
        'payload' => base64_encode('test'),
        'last_activity' => time(),
    ]);

    $this->withToken($pair2->token)->putJson('/api/v1/profile/password', [
        'current_password' => 'OldPass@123',
        'new_password' => 'NewPass@123',
        'new_password_confirmation' => 'NewPass@123',
    ])->assertOk();

    expect($user->tokens()->count())->toBe(0)
        ->and($user->refreshTokens()->whereNull('revoked_at')->count())->toBe(0)
        ->and(DB::table(config('session.table', 'sessions'))->where('user_id', $user->id)->count())->toBe(0);
});

it('cleans roles, tokens, and presentation audio files when deleting user', function () {
    Storage::fake('local');
    Role::findOrCreate('admin', 'web');
    Role::findOrCreate('student', 'web');

    $admin = User::factory()->create();
    $admin->assignRole('admin');

    $target = User::factory()->create();
    $target->assignRole('student');
    app(AuthTokenService::class)->issue($target, 'mobile');

    Storage::disk('local')->put('presentations/audio/sample.webm', 'audio-bytes');
    PresentationSession::create([
        'id' => (string) Str::uuid(),
        'user_id' => $target->id,
        'status' => 'completed',
        'audio_path' => 'presentations/audio/sample.webm',
    ]);

    $this->actingAs($admin)->deleteJson("/api/v1/admin/users/{$target->id}")->assertOk();

    expect(DB::table('model_has_roles')->where('model_id', $target->id)->count())->toBe(0)
        ->and(DB::table('personal_access_tokens')->where('tokenable_id', $target->id)->count())->toBe(0)
        ->and(Storage::disk('local')->exists('presentations/audio/sample.webm'))->toBeFalse();
});
