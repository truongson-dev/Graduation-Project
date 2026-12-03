<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Concerns\HandlesAuthentication;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class LoginController extends Controller
{
    use HandlesAuthentication;

    private const MAX_ATTEMPTS = 5;

    private const DECAY_SECONDS = 900;

    private const DUMMY_BCRYPT_HASH = '$2y$12$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi';

    /**
     * Authenticate a first-party or token client.
     */
    public function __invoke(LoginRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $email = $validated['email'];
        $throttleKey = self::throttleKey($email, $request->ip() ?? 'unknown');

        if (RateLimiter::tooManyAttempts($throttleKey, self::MAX_ATTEMPTS)) {
            return $this->lockedResponse(RateLimiter::availableIn($throttleKey));
        }

        $user = User::query()->where('email', $email)->first();

        // Check against a constant dummy bcrypt hash when the account is missing,
        // so both paths execute a single Hash::check() with comparable timing.
        $passwordHash = $user instanceof User ? $user->password : self::DUMMY_BCRYPT_HASH;
        $passwordIsValid = Hash::check($validated['password'], $passwordHash);

        if (! $user instanceof User || ! $passwordIsValid) {
            $hits = RateLimiter::hit($throttleKey, self::DECAY_SECONDS);

            if ($hits >= self::MAX_ATTEMPTS) {
                return $this->lockedResponse(RateLimiter::availableIn($throttleKey));
            }

            throw ValidationException::withMessages([
                'email' => 'Thông tin đăng nhập không chính xác.',
            ]);
        }

        RateLimiter::clear($throttleKey);

        if (! $user->isActive()) {
            abort(403, 'Tài khoản của bạn đã bị tạm khóa.');
        }

        if (Hash::needsRehash($user->password)) {
            $user->forceFill(['password' => $validated['password']])->save();
        }

        $deviceName = $validated['device_name'] ?? null;

        return $this->authenticatedResponse($request, $user, is_string($deviceName) ? $deviceName : null);
    }

    /**
     * Return a lockout response with the remaining wait time.
     */
    private function lockedResponse(int $retryAfterSeconds = 900): JsonResponse
    {
        $minutes = (int) ceil($retryAfterSeconds / 60);
        $message = $minutes === 15
            ? 'Tài khoản đã bị khóa tạm thời. Vui lòng thử lại sau 15 phút.'
            : 'Tài khoản đã bị khóa tạm thời. Vui lòng thử lại sau '.$minutes.' phút.';

        return response()->json([
            'message' => $message,
            'errors' => ['email' => [$message]],
            'retry_after_seconds' => $retryAfterSeconds,
        ], 423)->header('Retry-After', (string) $retryAfterSeconds);
    }

    /**
     * Build the IP-scoped rate limiter key for a login email and client IP.
     */
    public static function throttleKey(string $email, string $ip): string
    {
        return 'auth:login:throttle:'.hash('sha256', Str::lower(trim($email)).'|'.$ip);
    }
}
