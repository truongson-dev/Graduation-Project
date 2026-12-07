<?php

namespace App\Support;

use App\Enums\CommunityPostStatus;
use App\Models\User;
use Illuminate\Support\Carbon;

class StudentAchievementResolver
{
    /**
     * Resolve unlocked student achievements from presentation and community activity.
     *
     * @return list<array{id: string, name: string, icon: string, unlocked_at: string|null}>
     */
    public static function resolveForUser(
        User $user,
        int $presentationCount,
        float $rawAverageScoreOutOf100,
        ?string $firstSessionAt = null,
        ?string $firstTopSessionAt = null,
        ?Carbon $firstPostCreatedAt = null,
    ): array {
        $fallbackUnlockedAt = $user->created_at?->toISOString();
        $achievements = [];

        if ($presentationCount >= 1) {
            $achievements[] = [
                'id' => 'starter',
                'name' => 'Bước chân đầu tiên',
                'icon' => 'flag',
                'unlocked_at' => self::formatAggregateTimestamp($firstSessionAt) ?? $fallbackUnlockedAt,
            ];
        }

        if ($presentationCount >= 1 && $rawAverageScoreOutOf100 >= 80.0) {
            $achievements[] = [
                'id' => 'top_speaker',
                'name' => 'Diễn giả xuất sắc',
                'icon' => 'star',
                'unlocked_at' => self::formatAggregateTimestamp($firstTopSessionAt) ?? $fallbackUnlockedAt,
            ];
        }

        if ($presentationCount >= 5) {
            $fifthSession = $user->presentationSessions()
                ->where('status', 'completed')
                ->select('created_at')
                ->orderBy('created_at')
                ->skip(4)
                ->first();

            $achievements[] = [
                'id' => 'practice_master',
                'name' => 'Chăm chỉ luyện tập',
                'icon' => 'trophy',
                'unlocked_at' => $fifthSession?->created_at?->toISOString() ?? $fallbackUnlockedAt,
            ];
        }

        $resolvedFirstPost = $firstPostCreatedAt ?? $user->communityPosts()
            ->where('depth', 0)
            ->whereNull('repost_of_id')
            ->where('status', CommunityPostStatus::Published)
            ->where('is_hidden_by_author', false)
            ->orderBy('created_at')
            ->value('created_at');

        if ($resolvedFirstPost !== null) {
            $unlockedAt = $resolvedFirstPost instanceof Carbon
                ? $resolvedFirstPost->toISOString()
                : self::formatAggregateTimestamp((string) $resolvedFirstPost);

            $achievements[] = [
                'id' => 'community_voice',
                'name' => 'Thành viên năng nổ',
                'icon' => 'message-square',
                'unlocked_at' => $unlockedAt ?? $fallbackUnlockedAt,
            ];
        }

        return $achievements;
    }

    public static function formatAggregateTimestamp(mixed $value): ?string
    {
        if (! is_string($value) || $value === '') {
            return null;
        }

        return Carbon::parse($value, config('app.timezone'))->toISOString();
    }
}
