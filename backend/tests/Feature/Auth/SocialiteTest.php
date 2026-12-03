<?php

use App\Auth\AuthTokenService;
use App\Http\Controllers\Api\V1\Auth\OAuthState;
use App\Models\User;
use Illuminate\Cookie\CookieValuePrefix;
use Illuminate\Support\Facades\Hash;
use Laravel\Socialite\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;

beforeEach(function () {
    config([
        'services.google.client_id' => 'test-client-id',
        'services.google.client_secret' => 'test-client-secret',
        'services.google.redirect' => 'http://localhost/api/v1/auth/social/google/callback',
    ]);
});

it('returns the Google authorization url with a one time state', function () {
    Socialite::fake('google');

    $response = $this->getJson('/api/v1/auth/social/google/redirect?device_name=pixel-8');

    $response->assertOk()
        ->assertJsonStructure(['data' => ['url', 'state', 'expires_in']])
        ->assertJsonPath('data.expires_in', 600);

    expect($response->json('data.url'))->toContain('socialite.fake');
    expect($response->json('data.state'))->toBeString()->not->toBeEmpty();
});

it('requires Google credentials to be configured', function () {
    config(['services.google.client_id' => null]);

    $this->getJson('/api/v1/auth/social/google/redirect')->assertStatus(503);
});

it('creates an account from the Google callback for a mobile client', function () {
    Socialite::fake('google', SocialiteUser::fake([
        'id' => 'google-123',
        'name' => 'Nguyen Van G',
        'email' => 'G@Example.com',
        'avatar' => 'https://example.com/g.png',
        'email_verified' => true,
    ]));

    $state = $this->getJson('/api/v1/auth/social/google/redirect?device_name=pixel-8')
        ->json('data.state');

    $response = $this->getJson('/api/v1/auth/social/google/callback?code=fake-code&state='.$state);

    $response->assertOk()
        ->assertJsonStructure(['data' => ['user', 'token', 'refresh_token', 'token_type', 'expires_in']])
        ->assertJsonPath('data.user.email', 'g@example.com')
        ->assertJsonPath('data.user.roles', ['student'])
        ->assertJsonPath('data.token_type', 'Bearer');

    $user = User::query()->firstOrFail();

    expect($user->google_id)->toBe('google-123')
        ->and($user->avatar_url)->toBe('https://example.com/g.png')
        ->and($user->hasVerifiedEmail())->toBeTrue()
        ->and($user->tokens()->count())->toBe(1);
});

it('links an existing account by email', function () {
    $user = User::factory()->unverified()->create(['email' => 'link@example.com']);

    Socialite::fake('google', SocialiteUser::fake([
        'id' => 'google-999',
        'name' => 'Link User',
        'email' => 'Link@Example.com',
        'email_verified' => true,
    ]));

    $state = $this->getJson('/api/v1/auth/social/google/redirect?device_name=pixel-8')
        ->json('data.state');

    $this->getJson('/api/v1/auth/social/google/callback?code=fake-code&state='.$state)
        ->assertOk();

    expect($user->fresh()->google_id)->toBe('google-999')
        ->and($user->fresh()->hasVerifiedEmail())->toBeTrue()
        ->and(User::query()->count())->toBe(1);
});

it('updates the avatar when an existing Google user logs in with a new avatar', function () {
    $user = User::factory()->create([
        'email' => 'existing@example.com',
        'google_id' => 'google-existing',
        'avatar_url' => 'https://example.com/old.png',
    ]);

    Socialite::fake('google', SocialiteUser::fake([
        'id' => 'google-existing',
        'name' => 'Existing User',
        'email' => 'existing@example.com',
        'avatar' => 'https://example.com/new.png',
        'email_verified' => true,
    ]));

    $state = $this->withHeader('Origin', 'http://localhost:5173')
        ->getJson('/api/v1/auth/social/google/redirect')
        ->json('data.state');

    $this->get('/api/v1/auth/social/google/callback?code=fake-code&state='.$state)
        ->assertRedirect();

    expect($user->fresh()->avatar_url)->toBe('https://example.com/new.png');
});

it('rejects linking a second Google account to the same email', function () {
    User::factory()->create([
        'email' => 'conflict@example.com',
        'google_id' => 'google-first',
    ]);

    Socialite::fake('google', SocialiteUser::fake([
        'id' => 'google-second',
        'email' => 'conflict@example.com',
        'name' => 'Conflict',
    ]));

    $state = $this->withHeader('Origin', 'http://localhost:5173')
        ->getJson('/api/v1/auth/social/google/redirect')
        ->json('data.state');

    $this->getJson('/api/v1/auth/social/google/callback?code=fake-code&state='.$state)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('email');
});

it('redirects the browser to the frontend with an exchange code and completes session login', function () {
    Socialite::fake('google', SocialiteUser::fake([
        'id' => 'google-browser',
        'name' => 'Browser User',
        'email' => 'browser@example.com',
        'email_verified' => true,
    ]));

    $state = $this->withHeader('Origin', 'http://localhost:5173')
        ->getJson('/api/v1/auth/social/google/redirect')
        ->json('data.state');

    $response = $this->get('/api/v1/auth/social/google/callback?code=fake-code&state='.$state);

    $response->assertRedirect();

    $location = $response->headers->get('Location');
    expect($location)->toStartWith(config('app.frontend_url').'/auth/callback#code=');

    parse_str((string) parse_url((string) $location, PHP_URL_FRAGMENT), $fragment);
    $exchangeCode = $fragment['code'] ?? null;
    expect($exchangeCode)->toBeString()->toHaveLength(40);

    $nonceCookie = $response->getCookie(OAuthState::NONCE_COOKIE);
    expect($nonceCookie)->not->toBeNull();

    $exchangeResponse = $this->withCredentials()
        ->withCookie(OAuthState::NONCE_COOKIE, $nonceCookie->getValue())
        ->withHeader('Origin', 'http://localhost:5173')
        ->postJson('/api/v1/auth/social/exchange', [
            'code' => $exchangeCode,
        ]);

    $exchangeResponse->assertOk()
        ->assertJsonStructure(['data' => ['user']]);

    $this->assertAuthenticatedAs(User::where('email', 'browser@example.com')->first());
});

it('rejects an unknown or expired state', function () {
    Socialite::fake('google');

    $this->getJson('/api/v1/auth/social/google/callback?code=fake-code&state=unknown')
        ->assertUnprocessable()
        ->assertJsonValidationErrors('state');
});

it('handles a denied Google consent', function () {
    Socialite::fake('google');

    $state = $this->withHeader('Origin', 'http://localhost:5173')
        ->getJson('/api/v1/auth/social/google/redirect')
        ->json('data.state');

    $this->getJson('/api/v1/auth/social/google/callback?error=access_denied&state='.$state)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('state');
});

it('returns a cancelled Google login to the frontend with a readable message', function () {
    Socialite::fake('google');

    $state = $this->withHeader('Origin', 'http://localhost:5173')
        ->getJson('/api/v1/auth/social/google/redirect')
        ->json('data.state');
    $response = $this->get('/api/v1/auth/social/google/callback?error=access_denied&state='.$state);

    $response->assertRedirect();
    expect($response->headers->get('Location'))
        ->toContain(config('app.frontend_url').'/auth/callback#error=cancelled')
        ->toContain('message=');
});

it('refuses to link an account when Google did not verify the email', function () {
    $user = User::factory()->unverified()->create(['email' => 'squatted@example.com']);

    Socialite::fake('google', SocialiteUser::fake([
        'id' => 'google-unverified',
        'email' => 'squatted@example.com',
        'email_verified' => false,
    ]));

    $state = $this->getJson('/api/v1/auth/social/google/redirect?device_name=pixel-8')
        ->json('data.state');

    $this->getJson('/api/v1/auth/social/google/callback?code=fake-code&state='.$state)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('email');

    expect($user->fresh()->google_id)->toBeNull();
});

it('rejects a callback coming from another client', function () {
    Socialite::fake('google');

    $state = $this->getJson('/api/v1/auth/social/google/redirect?device_name=pixel-8')
        ->json('data.state');

    $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.9'])
        ->getJson('/api/v1/auth/social/google/callback?code=fake-code&state='.$state)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('state');
});

it('redirects cleanly on browser callback validation exception instead of throwing TypeError', function () {
    $existing = User::factory()->create(['email' => 'victim@example.com', 'google_id' => null]);

    Socialite::fake('google', SocialiteUser::fake([
        'id' => 'google-unverified',
        'name' => 'Attacker',
        'email' => 'victim@example.com',
        'email_verified' => false,
    ]));

    $state = $this->get('/api/v1/auth/social/google/redirect')->json('data.state');

    $response = $this->get('/api/v1/auth/social/google/callback?code=fake&state='.$state);

    $response->assertRedirect();
    expect($response->headers->get('Location'))->toContain('#error=provider_error');
});

it('revokes pre-existing tokens and invalidates password when linking unverified account via verified google login', function () {
    $preExisting = User::factory()->create([
        'email' => 'target@example.com',
        'email_verified_at' => null,
        'password' => 'AttackerPassword@123',
    ]);
    $token = app(AuthTokenService::class)->issue($preExisting, 'attacker-cli');

    Socialite::fake('google', SocialiteUser::fake([
        'id' => 'google-real-owner',
        'name' => 'Real Owner',
        'email' => 'target@example.com',
        'email_verified' => true,
    ]));

    $state = $this->getJson('/api/v1/auth/social/google/redirect?device_name=pixel')->json('data.state');
    $this->getJson('/api/v1/auth/social/google/callback?code=fake&state='.$state)->assertOk();

    $this->postJson('/api/v1/auth/refresh', ['refresh_token' => $token->refresh_token])->assertUnauthorized();
    expect(Hash::check('AttackerPassword@123', $preExisting->fresh()->password))->toBeFalse();
});

it('prevents SPA downgrade to bearer token when callback receives Accept json header', function () {
    Socialite::fake('google', SocialiteUser::fake([
        'id' => 'google-spa-downgrade',
        'name' => 'SPA User',
        'email' => 'spadowngrade@example.com',
        'email_verified' => true,
    ]));

    $state = $this->withHeader('Origin', 'http://localhost:5173')
        ->getJson('/api/v1/auth/social/google/redirect')
        ->json('data.state');

    $response = $this->getJson('/api/v1/auth/social/google/callback?code=fake-code&state='.$state);

    $response->assertRedirect();
    expect($response->headers->get('Location'))->toStartWith(config('app.frontend_url').'/auth/callback#code=');
    expect(User::query()->where('email', 'spadowngrade@example.com')->firstOrFail()->tokens()->count())->toBe(0);
});

it('rejects stateless exchange requests without a browser session', function () {
    Socialite::fake('google', SocialiteUser::fake([
        'id' => 'google-stateless-exchange',
        'name' => 'Stateless Exchange',
        'email' => 'statelessexchange@example.com',
        'email_verified' => true,
    ]));

    $state = $this->getJson('/api/v1/auth/social/google/redirect')
        ->json('data.state');

    $response = $this->get('/api/v1/auth/social/google/callback?code=fake-code&state='.$state);
    parse_str((string) parse_url((string) $response->headers->get('Location'), PHP_URL_FRAGMENT), $fragment);
    $nonceCookie = $response->getCookie(OAuthState::NONCE_COOKIE);

    $this->withCredentials()
        ->withCookie(OAuthState::NONCE_COOKIE, $nonceCookie->getValue())
        ->postJson('/api/v1/auth/social/exchange', [
            'code' => $fragment['code'],
        ])
        ->assertStatus(400);
});

it('rejects exchange requests when the browser nonce cookie is missing', function () {
    Socialite::fake('google', SocialiteUser::fake([
        'id' => 'google-login-csrf-missing',
        'name' => 'CSRF Victim',
        'email' => 'logincsrf-missing@example.com',
        'email_verified' => true,
    ]));

    $state = $this->withHeader('Origin', 'http://localhost:5173')
        ->getJson('/api/v1/auth/social/google/redirect')
        ->json('data.state');

    $response = $this->get('/api/v1/auth/social/google/callback?code=fake-code&state='.$state);
    parse_str((string) parse_url((string) $response->headers->get('Location'), PHP_URL_FRAGMENT), $fragment);

    $this->withHeader('Origin', 'http://localhost:5173')
        ->postJson('/api/v1/auth/social/exchange', [
            'code' => $fragment['code'],
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('code');

    $this->assertGuest();
});

it('rejects exchange requests when a validly encrypted nonce cookie has a mismatched nonce', function () {
    Socialite::fake('google', SocialiteUser::fake([
        'id' => 'google-login-csrf-nonce',
        'name' => 'CSRF Victim',
        'email' => 'logincsrf-nonce@example.com',
        'email_verified' => true,
    ]));

    $state = $this->withHeader('Origin', 'http://localhost:5173')
        ->getJson('/api/v1/auth/social/google/redirect')
        ->json('data.state');

    $response = $this->get('/api/v1/auth/social/google/callback?code=fake-code&state='.$state);
    parse_str((string) parse_url((string) $response->headers->get('Location'), PHP_URL_FRAGMENT), $fragment);

    $encrypter = app('encrypter');
    $encryptedWrongNonce = $encrypter->encrypt(
        CookieValuePrefix::create(OAuthState::NONCE_COOKIE, $encrypter->getKey()).$state.'|wrong-nonce',
        false,
    );

    $this->withCredentials()
        ->withUnencryptedCookie(OAuthState::NONCE_COOKIE, $encryptedWrongNonce)
        ->withHeader('Origin', 'http://localhost:5173')
        ->postJson('/api/v1/auth/social/exchange', [
            'code' => $fragment['code'],
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('code');

    $this->assertGuest();
});

it('rejects exchange requests using another callback session nonce cookie', function () {
    Socialite::fake('google', SocialiteUser::fake([
        'id' => 'google-login-csrf-cross',
        'name' => 'CSRF Victim',
        'email' => 'logincsrf-cross@example.com',
        'email_verified' => true,
    ]));

    $attackerState = $this->withHeader('Origin', 'http://localhost:5173')
        ->getJson('/api/v1/auth/social/google/redirect')
        ->json('data.state');
    $attackerResponse = $this->get('/api/v1/auth/social/google/callback?code=fake-code&state='.$attackerState);
    parse_str((string) parse_url((string) $attackerResponse->headers->get('Location'), PHP_URL_FRAGMENT), $attackerFragment);

    $victimState = $this->withHeader('Origin', 'http://localhost:5173')
        ->getJson('/api/v1/auth/social/google/redirect')
        ->json('data.state');
    $victimResponse = $this->get('/api/v1/auth/social/google/callback?code=fake-code&state='.$victimState);
    $victimEncryptedCookie = $victimResponse->getCookie(OAuthState::NONCE_COOKIE, decrypt: false);
    expect($victimEncryptedCookie)->not->toBeNull();

    $this->withCredentials()
        ->withUnencryptedCookie(OAuthState::NONCE_COOKIE, $victimEncryptedCookie->getValue())
        ->withHeader('Origin', 'http://localhost:5173')
        ->postJson('/api/v1/auth/social/exchange', [
            'code' => $attackerFragment['code'],
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('code');

    $this->assertGuest();
});

it('treats string false email_verified claim as unverified', function () {
    $user = User::factory()->unverified()->create(['email' => 'stringfalse@example.com']);

    Socialite::fake('google', SocialiteUser::fake([
        'id' => 'google-string-false',
        'email' => 'stringfalse@example.com',
        'email_verified' => 'false',
    ]));

    $state = $this->getJson('/api/v1/auth/social/google/redirect?device_name=pixel-8')
        ->json('data.state');

    $this->getJson('/api/v1/auth/social/google/callback?code=fake-code&state='.$state)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('email');

    expect($user->fresh()->google_id)->toBeNull();
});
