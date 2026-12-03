<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Http\Controllers\Concerns\HandlesAuthentication;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\ValidationException;

class SocialiteExchangeController extends Controller
{
    use HandlesAuthentication;

    /**
     * Exchange a one-time OAuth code for a cookie session.
     *
     * The Google callback cannot create a session directly because the
     * redirect originates from Google, not from the SPA domain, so
     * Sanctum's stateful middleware is not active.  The frontend calls
     * this endpoint (from its own origin) after receiving the code,
     * which ensures the session middleware is in place.
     */
    public function __invoke(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'code' => ['required', 'string', 'min:40', 'max:40'],
        ]);

        $cacheKey = 'auth:oauth:exchange:'.hash('sha256', $validated['code']);
        $payload = Cache::pull($cacheKey);
        $userId = is_array($payload) ? ($payload['user_id'] ?? null) : $payload;

        if ($userId === null) {
            throw ValidationException::withMessages([
                'code' => 'Mã xác thực không hợp lệ hoặc đã hết hạn.',
            ]);
        }

        $user = User::findOrFail($userId);

        if (! $user->isActive()) {
            abort(403, 'Tài khoản của bạn đã bị tạm khóa.');
        }

        if (! $request->hasSession()) {
            abort(400, 'Phiên trình duyệt không hợp lệ.');
        }

        if (! $this->hasValidBrowserNonce($request, $payload)) {
            throw ValidationException::withMessages([
                'code' => 'Phiên đăng nhập Google không hợp lệ hoặc không khớp trình duyệt.',
            ]);
        }

        return $this->authenticatedResponse($request, $user)
            ->withoutCookie(
                OAuthState::NONCE_COOKIE,
                config('session.path', '/'),
                config('session.domain'),
            );
    }

    /**
     * Determine whether the browser nonce cookie matches the OAuth state and nonce for the exchange code.
     */
    private function hasValidBrowserNonce(Request $request, mixed $payload): bool
    {
        if (! is_array($payload)) {
            return false;
        }

        $expectedState = $payload['state'] ?? null;
        $expectedNonceHash = $payload['nonce_hash'] ?? null;
        $cookie = $request->cookie(OAuthState::NONCE_COOKIE);

        if (! is_string($expectedState) || ! is_string($expectedNonceHash) || ! is_string($cookie)) {
            return false;
        }

        $parts = explode('|', $cookie, 2);

        if (count($parts) !== 2) {
            return false;
        }

        [$cookieState, $cookieNonce] = $parts;

        return hash_equals($expectedState, $cookieState)
            && hash_equals($expectedNonceHash, hash('sha256', $cookieNonce));
    }
}
