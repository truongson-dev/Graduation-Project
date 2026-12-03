<?php

namespace App\Auth;

use App\Data\Auth\AuthTokenData;
use App\Models\AuthRefreshToken;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;

class AuthTokenService
{
    private const ACCESS_TOKEN_MINUTES = 15;

    private const REFRESH_TOKEN_DAYS = 30;

    /**
     * Issue an access and refresh token pair for a new sign-in session.
     */
    public function issue(User $user, string $deviceName): AuthTokenData
    {
        return DB::transaction(function () use ($user, $deviceName): AuthTokenData {
            return $this->issuePair($user, $deviceName, (string) Str::uuid());
        });
    }

    /**
     * Rotate a refresh token and revoke the previous access token in its family.
     */
    public function rotate(string $plainTextToken): ?AuthTokenData
    {
        return DB::transaction(function () use ($plainTextToken): ?AuthTokenData {
            $locked = $this->lockUserAndRefreshToken($plainTextToken);

            if ($locked === null) {
                return null;
            }

            [$user, $refreshToken] = $locked;

            if (! $user->isActive()) {
                $this->revokeAllForUser($user);

                return null;
            }

            if ($refreshToken->revoked_at !== null) {
                $this->revokeFamily($user, $refreshToken->family_id);

                return null;
            }

            if ($refreshToken->expires_at->isPast()) {
                $refreshToken->forceFill(['revoked_at' => now()])->save();

                return null;
            }

            $refreshToken->forceFill(['revoked_at' => now()])->save();
            $this->revokeFamilyAccessTokens($user, $refreshToken->family_id);

            return $this->issuePair($user, $refreshToken->device_name, $refreshToken->family_id);
        });
    }

    /**
     * Revoke the refresh token family identified by a plain-text refresh token.
     */
    public function revokeByRefreshToken(string $plainTextToken): bool
    {
        return DB::transaction(function () use ($plainTextToken): bool {
            $locked = $this->lockUserAndRefreshToken($plainTextToken);

            if ($locked === null) {
                return false;
            }

            [$user, $refreshToken] = $locked;
            $this->revokeFamily($user, $refreshToken->family_id);

            return true;
        });
    }

    /**
     * Revoke the refresh token family associated with a Sanctum access token.
     */
    public function revokeForAccessToken(User $user, ?PersonalAccessToken $accessToken): void
    {
        if (! $accessToken instanceof PersonalAccessToken || ! preg_match('/\|([0-9a-f-]{36})$/i', $accessToken->name, $matches)) {
            return;
        }

        $familyId = $matches[1];

        DB::transaction(function () use ($user, $familyId): void {
            $lockedUser = User::query()->whereKey($user->getKey())->lockForUpdate()->first();

            if (! $lockedUser instanceof User) {
                return;
            }

            $this->revokeFamily($lockedUser, $familyId);
        });
    }

    /**
     * Revoke every refresh token, access token, and database session belonging to a user.
     */
    public function revokeAllForUser(User $user): void
    {
        DB::transaction(function () use ($user): void {
            $lockedUser = User::query()->whereKey($user->getKey())->lockForUpdate()->first();

            if (! $lockedUser instanceof User) {
                return;
            }

            AuthRefreshToken::query()
                ->where('user_id', $lockedUser->getKey())
                ->whereNull('revoked_at')
                ->update(['revoked_at' => now()]);

            $lockedUser->tokens()->delete();

            $sessionTable = config('session.table', 'sessions');
            if (config('session.driver') === 'database' && is_string($sessionTable) && $sessionTable !== '') {
                DB::table($sessionTable)
                    ->where('user_id', $lockedUser->getKey())
                    ->delete();
            }
        });
    }

    /**
     * Lock the owning user row before locking the refresh token row so concurrent
     * rotations and revocations serialize in a consistent lock order.
     *
     * @return array{0: User, 1: AuthRefreshToken}|null
     */
    private function lockUserAndRefreshToken(string $plainTextToken): ?array
    {
        $tokenHash = hash('sha256', $plainTextToken);
        $userId = AuthRefreshToken::query()
            ->where('token_hash', $tokenHash)
            ->value('user_id');

        if ($userId === null) {
            return null;
        }

        $user = User::query()->whereKey($userId)->lockForUpdate()->first();

        if (! $user instanceof User) {
            return null;
        }

        $refreshToken = AuthRefreshToken::query()
            ->where('token_hash', $tokenHash)
            ->lockForUpdate()
            ->first();

        if (! $refreshToken instanceof AuthRefreshToken) {
            return null;
        }

        return [$user, $refreshToken];
    }

    /**
     * Create a fresh pair of opaque credentials for an existing token family.
     */
    private function issuePair(User $user, string $deviceName, string $familyId): AuthTokenData
    {
        $plainTextRefreshToken = Str::random(80);
        $minutes = (int) (config('sanctum.expiration') ?: self::ACCESS_TOKEN_MINUTES);

        AuthRefreshToken::query()->create([
            'user_id' => $user->getKey(),
            'family_id' => $familyId,
            'device_name' => $deviceName,
            'token_hash' => hash('sha256', $plainTextRefreshToken),
            'expires_at' => now()->addDays(self::REFRESH_TOKEN_DAYS),
        ]);

        $accessToken = $user->createToken(
            $deviceName.'|'.$familyId,
            ['*'],
            now()->addMinutes($minutes),
        );

        return new AuthTokenData(
            token: (string) $accessToken->plainTextToken,
            refresh_token: $plainTextRefreshToken,
            token_type: 'Bearer',
            expires_in: $minutes * 60,
        );
    }

    /**
     * Revoke a complete sign-in session and all of its refresh tokens.
     */
    private function revokeFamily(User $user, string $familyId): void
    {
        AuthRefreshToken::query()
            ->where('user_id', $user->getKey())
            ->where('family_id', $familyId)
            ->whereNull('revoked_at')
            ->update(['revoked_at' => now()]);

        $this->revokeFamilyAccessTokens($user, $familyId);
    }

    /**
     * Revoke all access tokens belonging to a sign-in session.
     */
    private function revokeFamilyAccessTokens(User $user, string $familyId): void
    {
        $user->tokens()
            ->where('name', 'like', '%|'.$familyId)
            ->delete();
    }
}
