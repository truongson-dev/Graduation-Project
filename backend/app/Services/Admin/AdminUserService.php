<?php

namespace App\Services\Admin;

use App\Models\PresentationSession;
use App\Models\User;
use App\Models\UserDailyStreak;
use App\Models\UserGamification;
use App\Models\UserLessonProgress;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Symfony\Component\HttpKernel\Exception\UnprocessableEntityHttpException;

class AdminUserService
{
    public function createUser(array $data): User
    {
        $user = User::create([
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'status' => 'active',
        ]);

        $user->forceFill(['email_verified_at' => now()])->save();
        $user->syncRoles([$data['role']]);

        return $user;
    }

    public function updateUser(User $user, array $data, User $actor): User
    {
        if ($user->is($actor) && isset($data['role']) && $data['role'] !== 'admin') {
            throw new UnprocessableEntityHttpException('Bạn không thể tự hạ quyền Admin của chính mình.');
        }

        $user->update([
            'name' => $data['name'] ?? $user->name,
            'email' => $data['email'] ?? $user->email,
        ]);

        if (isset($data['role'])) {
            $user->syncRoles([$data['role']]);
        }

        return $user;
    }

    public function resetPassword(User $user, ?string $newPassword = null): string
    {
        $password = $newPassword ?: Str::password(10, letters: true, numbers: true, symbols: false);

        $user->forceFill([
            'password' => Hash::make($password),
        ])->save();

        $user->refreshTokens()->delete();

        return $password;
    }

    public function getUserAnalytics(User $user): array
    {
        $completedSessions = PresentationSession::where('user_id', $user->id)->where('status', 'completed');
        $streak = UserDailyStreak::where('user_id', $user->id)->first();
        $gamification = UserGamification::where('user_id', $user->id)->first();

        return [
            'total_sessions' => $completedSessions->count(),
            'average_score' => round((float) ($completedSessions->avg('overall_score') ?? 0), 1),
            'completed_lessons' => UserLessonProgress::where('user_id', $user->id)->where('status', 'passed')->count(),
            'current_streak' => $gamification?->current_streak ?? $streak?->current_streak ?? 0,
        ];
    }
}
