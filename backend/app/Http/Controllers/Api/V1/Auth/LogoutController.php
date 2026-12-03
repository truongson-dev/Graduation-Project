<?php

namespace App\Http\Controllers\Api\V1\Auth;

use App\Auth\AuthTokenService;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Laravel\Sanctum\PersonalAccessToken;
use Laravel\Sanctum\TransientToken;

class LogoutController extends Controller
{
    /**
     * Revoke the current access token, refresh token family, or invalidate the current session.
     */
    public function __invoke(Request $request, AuthTokenService $tokens): Response
    {
        $user = $request->user('sanctum') ?? $request->user();
        $refreshToken = $request->input('refresh_token');
        $hasRevokedRefreshToken = false;

        if (is_string($refreshToken) && filled($refreshToken)) {
            $hasRevokedRefreshToken = $tokens->revokeByRefreshToken($refreshToken);
        }

        if ($user instanceof User) {
            $bearerToken = $request->bearerToken();
            $bearerAccessToken = is_string($bearerToken) && filled($bearerToken)
                ? PersonalAccessToken::findToken($bearerToken)
                : null;

            if ($bearerAccessToken instanceof PersonalAccessToken) {
                $this->revokeAccessToken($tokens, $bearerAccessToken);
            }

            /** @var PersonalAccessToken|TransientToken|null $accessToken */
            $accessToken = $user->currentAccessToken();

            if ($accessToken instanceof PersonalAccessToken && ! $accessToken->is($bearerAccessToken)) {
                $this->revokeAccessToken($tokens, $accessToken, $user);
            }

            if ($request->hasSession()) {
                Auth::guard('web')->logout();
                $request->session()->invalidate();
                $request->session()->regenerateToken();
            }

            return response()->noContent();
        }

        if ($hasRevokedRefreshToken) {
            return response()->noContent();
        }

        abort(401);
    }

    /**
     * Revoke the refresh token family linked to a personal access token and delete it.
     */
    private function revokeAccessToken(
        AuthTokenService $tokens,
        PersonalAccessToken $accessToken,
        ?User $user = null,
    ): void {
        if ($user === null) {
            $accessToken->loadMissing('tokenable');
            $tokenable = $accessToken->tokenable;
            $user = $tokenable instanceof User ? $tokenable : null;
        }

        if ($user instanceof User) {
            $tokens->revokeForAccessToken($user, $accessToken);
        }

        $accessToken->delete();
    }
}
