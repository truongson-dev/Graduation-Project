<?php

namespace App\Services\Admin;

use App\Auth\AuthTokenService;
use App\Models\PresentationSession;
use App\Models\User;
use App\Models\UserGamification;
use App\Models\UserLessonProgress;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;

class AdminUserService
{
    /**
     * Create a new user account with an assigned role.
     *
     * @param  array{name: string, email: string, password: string, role: string}  $data
     */
    public function createUser(array $data): User
    {
        $user = new User([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
        ]);

        $user->forceFill(['status' => 'active', 'email_verified_at' => now()])->save();
        $user->syncRoles([$data['role']]);

        return $user;
    }

    /**
     * Update an existing user's profile fields and optional role assignment.
     *
     * @param  array{name?: string, email?: string, role?: string}  $data
     */
    public function updateUser(User $user, array $data, User $actor): User
    {
        if ($user->is($actor) && isset($data['role']) && $data['role'] !== 'admin') {
            throw new UnprocessableEntityHttpException('Bạn không thể tự hạ quyền Admin của chính mình.');
        }

        $wasAdmin = $user->hasRole('admin');

        $user->update([
            'name' => $data['name'] ?? $user->name,
            'email' => $data['email'] ?? $user->email,
        ]);

        if (isset($data['role'])) {
            $user->syncRoles([$data['role']]);

            if ($wasAdmin && $data['role'] !== 'admin') {
                app(AuthTokenService::class)->revokeAllForUser($user);
            }
        }

        return $user;
    }

    /**
     * Reset a user's password inside a transaction and revoke active sessions/tokens.
     *
     * Returns the generated one-time password only when no explicit password was supplied,
     * so caller-supplied plaintext passwords are never echoed back.
     */
    public function resetPassword(User $user, ?string $newPassword = null): ?string
    {
        $isGenerated = $newPassword === null || $newPassword === '';
        $password = $isGenerated
            ? Str::password(16, letters: true, numbers: true, symbols: true)
            : $newPassword;

        DB::transaction(function () use ($user, $password): void {
            $user->forceFill([
                'password' => Hash::make($password),
            ])->save();

            app(AuthTokenService::class)->revokeAllForUser($user);
            $user->refreshTokens()->delete();
        });

        return $isGenerated ? $password : null;
    }

    /**
     * Aggregate presentation and learning analytics for a user.
     *
     * @return array{total_sessions: int, average_score: float, completed_lessons: int, current_streak: int}
     */
    public function getUserAnalytics(User $user): array
    {
        $sessionStats = PresentationSession::query()
            ->where('user_id', $user->id)
            ->where('status', 'completed')
            ->selectRaw('COUNT(*) as total_sessions, AVG(overall_score) as average_score')
            ->first();
        $gamification = UserGamification::where('user_id', $user->id)->first();

        return [
            'total_sessions' => (int) ($sessionStats->total_sessions ?? 0),
            'average_score' => round((float) ($sessionStats->average_score ?? 0), 1),
            'completed_lessons' => UserLessonProgress::where('user_id', $user->id)->where('status', 'passed')->count(),
            'current_streak' => $gamification !== null ? $gamification->current_streak : 0,
        ];
    }
}
