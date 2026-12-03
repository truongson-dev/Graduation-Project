<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Auth\AuthTokenService;
use App\Data\Auth\AuthTokenData;
use App\Data\Auth\OAuthIntentData;
use App\Http\Controllers\Controller;
use App\Http\Resources\UserResource;
use App\Models\User;
use App\Notifications\VerifyEmailNotification;
use Dedoc\Scramble\Attributes\QueryParameter;
use GuzzleHttp\Exception\GuzzleException;
use Illuminate\Cookie\CookieValuePrefix;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;
use Laravel\Socialite\Socialite;
use Laravel\Socialite\Two\AbstractProvider;
use Laravel\Socialite\Two\InvalidStateException;
use Laravel\Socialite\Two\User as SocialiteUser;

class SocialiteCallbackController extends Controller
{
    /**
     * Authenticate the user returned by the Google callback.
     */
    #[QueryParameter('state', description: 'OAuth state token.', type: 'string')]
    #[QueryParameter('error', description: 'OAuth error code returned by Google.', type: 'string')]
    public function __invoke(Request $request): JsonResponse|RedirectResponse
    {
        $intent = OAuthState::pull($request->query('state'), $request);

        if ($intent === null) {
            return $this->failedAuth(
                $request,
                'invalid_state',
                'Phiên đăng nhập Google không hợp lệ hoặc đã hết hạn.',
            );
        }

        if ($request->query('error') !== null) {
            return $this->failedAuth($request, 'cancelled', 'Bạn đã huỷ đăng nhập Google.', $intent);
        }

        try {
            /** @var AbstractProvider $provider */
            $provider = Socialite::driver('google');
            $googleUser = $provider->stateless()->user();
        } catch (GuzzleException|InvalidStateException|\Exception $exception) {
            report($exception);

            return $this->failedAuth($request, 'provider_error', 'Không thể xác thực với Google.', $intent);
        }

        if (! $googleUser instanceof SocialiteUser) {
            return $this->failedAuth($request, 'provider_error', 'Không thể xác thực với Google.', $intent);
        }

        $email = $googleUser->getEmail();
        $googleId = $googleUser->getId();

        if (blank($googleId)) {
            return $this->failedAuth(
                $request,
                'provider_error',
                'Tài khoản Google không cung cấp đủ thông tin.',
                $intent,
            );
        }

        if (blank($email)) {
            return $this->failedAuth(
                $request,
                'provider_error',
                'Tài khoản Google không cung cấp email.',
                $intent,
            );
        }

        try {
            $user = $this->resolveUser($googleUser, $googleId, Str::lower(trim($email)));
        } catch (ValidationException $exception) {
            if ($request->expectsJson() || filled($intent->device_name)) {
                throw $exception;
            }

            $message = collect($exception->errors())->flatten()->first();

            return $this->failedAuth(
                $request,
                'provider_error',
                is_string($message) ? $message : 'Không thể xác thực với Google.',
                $intent,
            );
        }

        return $this->oauthResponse($request, $user, $intent);
    }

    /**
     * Find, link or create the local account behind the Google identity.
     */
    private function resolveUser(SocialiteUser $googleUser, string $googleId, string $email): User
    {
        return DB::transaction(function () use ($googleUser, $googleId, $email): User {
            $avatar = $googleUser->getAvatar();
            $avatarUrl = is_string($avatar) && $avatar !== '' ? $avatar : null;
            $providerVerified = $this->isProviderVerified($googleUser);

            $user = User::query()->where('google_id', $googleId)->lockForUpdate()->first();

            if ($user instanceof User) {
                if (! $user->isActive()) {
                    abort(403, 'Tài khoản của bạn đã bị tạm khóa.');
                }

                $user->forceFill(['avatar_url' => $avatarUrl ?? $user->avatar_url])->save();

                return $user;
            }

            $existing = User::query()->where('email', $email)->lockForUpdate()->first();

            if ($existing instanceof User) {
                // Only an address Google has verified may take over the account
                // that already owns it; otherwise the identity could be used to
                // sign in as somebody else.
                if (! $providerVerified) {
                    throw ValidationException::withMessages([
                        'email' => 'Tài khoản Google chưa xác minh email này.',
                    ]);
                }

                if ($existing->google_id !== null && $existing->google_id !== $googleId) {
                    throw ValidationException::withMessages([
                        'email' => 'Email đã được liên kết với một tài khoản Google khác.',
                    ]);
                }

                if (! $existing->isActive()) {
                    abort(403, 'Tài khoản của bạn đã bị tạm khóa.');
                }

                $existing->forceFill([
                    'google_id' => $googleId,
                    'avatar_url' => $avatarUrl ?? $existing->avatar_url,
                ]);

                if (! $existing->hasVerifiedEmail()) {
                    $existing->email_verified_at = now();
                    $existing->password = Hash::make(Str::random(40));
                    app(AuthTokenService::class)->revokeAllForUser($existing);
                }

                $existing->save();

                return $existing;
            }

            $name = $googleUser->getName();
            $name = is_string($name) && $name !== '' ? $name : Str::before($email, '@');

            $user = new User([
                'name' => $name,
                'email' => $email,
                'password' => Str::random(40),
                'avatar_url' => $avatarUrl,
            ]);
            $user->forceFill(['google_id' => $googleId, 'status' => 'active'])->save();

            $user->assignDefaultRole();

            if ($providerVerified) {
                $user->forceFill(['email_verified_at' => now()])->save();
            } else {
                $user->notify((new VerifyEmailNotification)->afterCommit());
            }

            return $user;
        });
    }

    /**
     * Determine whether Google already verified the e-mail address.
     */
    private function isProviderVerified(SocialiteUser $googleUser): bool
    {
        $raw = $googleUser->getRaw();
        $verified = $raw['verified_email'] ?? $raw['email_verified'] ?? false;

        return $verified === true || $verified === 'true' || $verified === 1;
    }

    /**
     * Issue a token for API clients, or redirect the SPA with an exchange code.
     */
    private function oauthResponse(Request $request, User $user, OAuthIntentData $intent): JsonResponse|RedirectResponse
    {
        $user->loadMissing('roles');

        // Token mode for mobile / API clients — strictly bound to the intent
        // recorded at redirect time so an attacker cannot downgrade a SPA flow
        // into a bearer token by sending Accept: application/json.
        if (filled($intent->device_name)) {
            $pair = app(AuthTokenService::class)->issue($user, $intent->device_name);

            return $this->tokenResponse($user, $pair);
        }

        $frontend = rtrim((string) config('app.frontend_url'), '/');

        if ($frontend === '') {
            $pair = app(AuthTokenService::class)->issue($user, 'google');

            return $this->tokenResponse($user, $pair);
        }

        // SPA mode: generate a short-lived one-time exchange code and bind it
        // to an HttpOnly browser nonce cookie so the frontend can POST it back
        // from its own origin where Sanctum's stateful middleware is active.
        $code = Str::random(40);
        $nonce = Str::random(40);
        $state = $intent->state;

        Cache::put(
            'auth:oauth:exchange:'.hash('sha256', $code),
            [
                'user_id' => $user->getKey(),
                'state' => $state,
                'nonce_hash' => hash('sha256', $nonce),
            ],
            now()->addMinutes(2),
        );

        $cookieValue = ($state ?? '').'|'.$nonce;

        if (! EnsureFrontendRequestsAreStateful::fromFrontend($request)) {
            $encrypter = app('encrypter');
            $cookieValue = $encrypter->encrypt(
                CookieValuePrefix::create(OAuthState::NONCE_COOKIE, $encrypter->getKey()).$cookieValue,
                false,
            );
        }

        return redirect()
            ->away($frontend.'/auth/callback#'.http_build_query(['code' => $code]))
            ->withCookie(cookie(
                name: OAuthState::NONCE_COOKIE,
                value: $cookieValue,
                minutes: 2,
                path: config('session.path', '/'),
                domain: config('session.domain'),
                secure: config('session.secure'),
                httpOnly: true,
                raw: false,
                sameSite: config('session.same_site', 'lax'),
            ));
    }

    /**
     * Build the JSON payload returned to token clients.
     */
    private function tokenResponse(User $user, AuthTokenData $pair): JsonResponse
    {
        return response()->json([
            'data' => [
                'user' => UserResource::make($user),
                ...$pair->toArray(),
            ],
        ]);
    }

    /**
     * Return a browser callback error to the frontend or preserve the JSON API error.
     */
    private function failedAuth(
        Request $request,
        string $code,
        string $message,
        ?OAuthIntentData $intent = null,
    ): RedirectResponse {
        if (! $request->expectsJson() && ! filled($intent?->device_name)) {
            $frontend = rtrim((string) config('app.frontend_url'), '/');

            if ($frontend !== '') {
                return redirect()->away($frontend.'/auth/callback#'.http_build_query([
                    'error' => $code,
                    'message' => $message,
                ]));
            }
        }

        throw ValidationException::withMessages(['state' => $message]);
    }
}
