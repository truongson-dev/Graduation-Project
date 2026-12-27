<?php

namespace App\Services\Learning;

use App\Models\User;
use App\Models\UserDailyStreak;
use App\Models\UserGamification;
use App\Support\CommunityTextHelper;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class GamificationService
{
    public const MAX_LIVES = 5;

    public const PROMOTION_TOP_COUNT = 3;

    public const RELEGATION_RANK_THRESHOLD = 8;

    /**
     * @var list<string>
     */
    public const TOURNAMENT_TIERS = [
        'Đồng',
        'Bạc',
        'Vàng',
        'Lam Ngọc',
        'Hồng Ngọc',
        'Ngọc Lục Bảo',
        'Thạch Anh Tím',
        'Ngọc Trai',
        'Hắc Diệu Thạch',
        'Kim Cương',
    ];

    /**
     * Get or create the user's gamification profile, checking lazy life refills and broken streaks.
     */
    public function getGamification(User $user): UserGamification
    {
        $gamification = $this->findOrCreateGamification($user);

        $this->checkAndRefillLives($gamification);
        $this->syncBrokenStreak($user, $gamification);

        return $gamification;
    }

    /**
     * Ensure the user's gamification row exists, lock it for update inside a transaction,
     * and apply any due life refill.
     */
    public function lockUserGamification(User $user): UserGamification
    {
        $this->findOrCreateGamification($user);

        $locked = UserGamification::where('user_id', $user->id)
            ->lockForUpdate()
            ->firstOrFail();

        $this->refillLivesIfDue($locked);

        return $locked;
    }

    /**
     * Check if 24 hours have passed to refill lives to max.
     */
    public function checkAndRefillLives(UserGamification $gamification): void
    {
        if ($gamification->lives_count > 0 || $gamification->lives_refill_at === null) {
            return;
        }

        if (now()->lessThan($gamification->lives_refill_at)) {
            return;
        }

        DB::transaction(function () use ($gamification): void {
            $locked = UserGamification::where('id', $gamification->id)
                ->lockForUpdate()
                ->first();

            if ($locked) {
                $this->refillLivesIfDue($locked);
            }
        });

        $gamification->refresh();
    }

    /**
     * Consume one life when an attempt fails or manually requested. Returns updated gamification.
     */
    public function consumeLife(User $user): UserGamification
    {
        return DB::transaction(function () use ($user): UserGamification {
            $gamification = $this->lockUserGamification($user);

            return $this->consumeLifeLocked($gamification);
        });
    }

    /**
     * Consume one life from an already locked gamification row.
     */
    public function consumeLifeLocked(UserGamification $gamification): UserGamification
    {
        if ($gamification->lives_count <= 0) {
            throw ValidationException::withMessages([
                'lives' => ['Bạn đã hết năng lượng. Vui lòng đợi thời gian hồi phục hoặc quay lại sau.'],
            ]);
        }

        $newCount = $gamification->lives_count - 1;

        $gamification->update([
            'lives_count' => $newCount,
            'lives_refill_at' => $newCount === 0 ? now()->addHours(24) : null,
        ]);

        return $gamification;
    }

    /**
     * Award XP to user (applying multiplier) and log it for today's daily streak.
     */
    public function awardXp(User $user, int $amount): int
    {
        if ($amount <= 0) {
            return 0;
        }

        return DB::transaction(function () use ($user, $amount): int {
            $gamification = $this->lockUserGamification($user);
            $multiplier = max(1.0, min(3.0, (float) ($gamification->xp_multiplier ?? 1.0)));
            $awarded = (int) round($amount * $multiplier);
            $gamification->increment('total_xp', $awarded);

            $today = $this->learningNow()->toDateString();
            $streak = UserDailyStreak::firstOrCreate(
                ['user_id' => $user->id, 'date' => $today],
                ['xp_earned' => 0, 'lessons_completed' => 0]
            );

            $lockedStreak = UserDailyStreak::where('id', $streak->id)
                ->lockForUpdate()
                ->firstOrFail();
            $lockedStreak->increment('xp_earned', $awarded);

            return $awarded;
        });
    }

    /**
     * Record a completed lesson for today and recalculate streak.
     */
    public function recordActivity(User $user): void
    {
        DB::transaction(function () use ($user): void {
            $gamification = $this->lockUserGamification($user);
            $today = $this->learningNow()->toDateString();

            $streak = UserDailyStreak::firstOrCreate(
                ['user_id' => $user->id, 'date' => $today],
                ['xp_earned' => 0, 'lessons_completed' => 0]
            );

            $lockedStreak = UserDailyStreak::where('id', $streak->id)
                ->lockForUpdate()
                ->firstOrFail();
            $lockedStreak->increment('lessons_completed');

            $this->recalculateStreakLocked($user, $gamification);
        });
    }

    /**
     * Get current weekly tournament season metadata.
     *
     * @return array{week_start: string, season_ends_at: string, days_remaining: int}
     */
    public function getSeasonMeta(): array
    {
        $now = $this->learningNow();
        $weekStart = $now->startOfWeek();
        $seasonEndsAt = $now->endOfWeek();
        $daysRemaining = max(1, (int) ceil($now->diffInSeconds($seasonEndsAt, false) / 86400));

        return [
            'week_start' => $weekStart->toDateString(),
            'season_ends_at' => $seasonEndsAt->toIso8601String(),
            'days_remaining' => $daysRemaining,
        ];
    }

    /**
     * Compute the user's live weekly rank within their current tournament tier.
     */
    public function getWeeklyTournamentRank(User $user, ?UserGamification $gamification = null): int
    {
        $gamification ??= $this->getGamification($user);
        $weekStart = $this->learningNow()->startOfWeek()->toDateString();

        $userWeeklyXp = (int) UserDailyStreak::where('user_id', $user->id)
            ->where('date', '>=', $weekStart)
            ->sum('xp_earned');

        $aheadQuery = UserDailyStreak::query()
            ->leftJoin('user_gamification', 'user_gamification.user_id', '=', 'user_daily_streaks.user_id')
            ->select('user_daily_streaks.user_id')
            ->where('user_daily_streaks.date', '>=', $weekStart)
            ->whereRaw('COALESCE(user_gamification.tournament_tier, ?) = ?', ['Đồng', $gamification->tournament_tier])
            ->groupBy('user_daily_streaks.user_id')
            ->havingRaw('SUM(user_daily_streaks.xp_earned) > ?', [$userWeeklyXp]);

        return 1 + DB::query()
            ->fromSub($aheadQuery, 'ahead')
            ->count();
    }

    /**
     * Get leaderboard rankings for week (tier-scoped), month (global), or all time (global).
     *
     * @return array<string, mixed>
     */
    public function getLeaderboard(User $user, string $period = 'week'): array
    {
        $gamification = $this->getGamification($user);
        $user->loadMissing('communityProfile');
        $currentUserUsername = $this->resolveUsername($user);
        $now = $this->learningNow();
        $seasonMeta = $this->getSeasonMeta();
        $weekStart = $seasonMeta['week_start'];

        $userWeeklyXp = (int) UserDailyStreak::where('user_id', $user->id)
            ->where('date', '>=', $weekStart)
            ->sum('xp_earned');

        if ($period === 'all') {
            $rankings = UserGamification::query()
                ->where('total_xp', '>', 0)
                ->orderByDesc('total_xp')
                ->orderBy('user_id')
                ->limit(20)
                ->with(['user.media', 'user.communityProfile'])
                ->get()
                ->values()
                ->map(function (UserGamification $row, int $index): array {
                    return [
                        'rank' => $index + 1,
                        'user_id' => $row->user_id,
                        'user_name' => $row->user->name ?? 'Người dùng',
                        'username' => $this->resolveUsername($row->user),
                        'avatar_url' => $row->user->avatar_url ?? null,
                        'tier' => $row->tournament_tier,
                        'xp' => (int) $row->total_xp,
                        'xp_this_week' => (int) $row->total_xp,
                    ];
                });

            $userPeriodXp = (int) $gamification->total_xp;
            $userRank = 1 + UserGamification::where('total_xp', '>', $userPeriodXp)->count();
            $totalParticipants = max(
                $rankings->count(),
                UserGamification::where('total_xp', '>', 0)->count(),
                $userRank,
            );

            return [
                'tier' => $gamification->tournament_tier,
                'period' => 'all',
                'week_start' => $weekStart,
                'period_start' => null,
                'season_ends_at' => $seasonMeta['season_ends_at'],
                'days_remaining' => $seasonMeta['days_remaining'],
                'total_participants' => $totalParticipants,
                'rankings' => $rankings->all(),
                'user_rank' => $userRank,
                'user_username' => $currentUserUsername,
                'user_xp' => $userPeriodXp,
                'user_xp_this_week' => $userWeeklyXp,
            ];
        }

        $isMonthly = $period === 'month';
        $periodStart = $isMonthly ? $now->startOfMonth()->toDateString() : $weekStart;

        $rankingsQuery = UserDailyStreak::query()
            ->select('user_daily_streaks.user_id', DB::raw('SUM(user_daily_streaks.xp_earned) as total_xp'))
            ->where('user_daily_streaks.date', '>=', $periodStart)
            ->groupBy('user_daily_streaks.user_id')
            ->orderByDesc('total_xp')
            ->orderBy('user_daily_streaks.user_id')
            ->limit(20)
            ->with(['user.media', 'user.gamification', 'user.communityProfile']);

        if (! $isMonthly) {
            $rankingsQuery
                ->leftJoin('user_gamification', 'user_gamification.user_id', '=', 'user_daily_streaks.user_id')
                ->whereRaw('COALESCE(user_gamification.tournament_tier, ?) = ?', ['Đồng', $gamification->tournament_tier]);
        }

        $rankings = $rankingsQuery
            ->get()
            ->values()
            ->map(function ($row, int $index): array {
                $xp = (int) $row->getAttribute('total_xp');

                return [
                    'rank' => $index + 1,
                    'user_id' => $row->user_id,
                    'user_name' => $row->user->name ?? 'Người dùng',
                    'username' => $this->resolveUsername($row->user),
                    'avatar_url' => $row->user->avatar_url ?? null,
                    'tier' => $row->user?->gamification->tournament_tier ?? 'Đồng',
                    'xp' => $xp,
                    'xp_this_week' => $xp,
                ];
            });

        $userPeriodXp = $isMonthly
            ? (int) UserDailyStreak::where('user_id', $user->id)
                ->where('date', '>=', $periodStart)
                ->sum('xp_earned')
            : $userWeeklyXp;

        $aheadQuery = UserDailyStreak::query()
            ->select('user_daily_streaks.user_id')
            ->where('user_daily_streaks.date', '>=', $periodStart)
            ->groupBy('user_daily_streaks.user_id')
            ->havingRaw('SUM(user_daily_streaks.xp_earned) > ?', [$userPeriodXp]);

        $participantsQuery = UserDailyStreak::query()
            ->select('user_daily_streaks.user_id')
            ->where('user_daily_streaks.date', '>=', $periodStart)
            ->groupBy('user_daily_streaks.user_id');

        if (! $isMonthly) {
            $aheadQuery
                ->leftJoin('user_gamification', 'user_gamification.user_id', '=', 'user_daily_streaks.user_id')
                ->whereRaw('COALESCE(user_gamification.tournament_tier, ?) = ?', ['Đồng', $gamification->tournament_tier]);

            $participantsQuery
                ->leftJoin('user_gamification', 'user_gamification.user_id', '=', 'user_daily_streaks.user_id')
                ->whereRaw('COALESCE(user_gamification.tournament_tier, ?) = ?', ['Đồng', $gamification->tournament_tier]);
        }

        $userRank = 1 + DB::query()->fromSub($aheadQuery, 'ahead')->count();
        $totalParticipants = max(
            $rankings->count(),
            DB::query()->fromSub($participantsQuery, 'participants')->count(),
            $userRank,
        );

        return [
            'tier' => $gamification->tournament_tier,
            'period' => $isMonthly ? 'month' : 'week',
            'week_start' => $weekStart,
            'period_start' => $periodStart,
            'season_ends_at' => $seasonMeta['season_ends_at'],
            'days_remaining' => $seasonMeta['days_remaining'],
            'total_participants' => $totalParticipants,
            'rankings' => $rankings->all(),
            'user_rank' => $userRank,
            'user_username' => $currentUserUsername,
            'user_xp' => $userPeriodXp,
            'user_xp_this_week' => $userWeeklyXp,
        ];
    }

    /**
     * Resolve a user's public username, falling back to their deterministic default handle.
     */
    private function resolveUsername(?User $user): ?string
    {
        if ($user === null) {
            return null;
        }

        return $user->communityProfile?->username ?? CommunityTextHelper::defaultUsernameFor($user);
    }

    /**
     * Settle a weekly tournament cycle: assign final ranks, promote top 3, and relegate rank 8+.
     *
     * @return array{week_start: string, already_settled: bool, processed: int, promoted: int, relegated: int}
     */
    public function settleWeeklyTournament(?CarbonImmutable $weekDate = null): array
    {
        $targetStart = ($weekDate ?? $this->learningNow()->subWeek())->startOfWeek();
        $targetEnd = $targetStart->endOfWeek();
        $weekKey = $targetStart->toDateString();
        $endKey = $targetEnd->toDateString();
        $cacheKey = "tournament:settled:{$weekKey}";

        if (! Cache::add($cacheKey, now()->toIso8601String(), now()->addDays(90))) {
            return [
                'week_start' => $weekKey,
                'already_settled' => true,
                'processed' => 0,
                'promoted' => 0,
                'relegated' => 0,
            ];
        }

        try {
            return DB::transaction(function () use ($weekKey, $endKey): array {
                $weeklyXpByUser = UserDailyStreak::query()
                    ->whereBetween('date', [$weekKey, $endKey])
                    ->select('user_id', DB::raw('SUM(xp_earned) as weekly_xp'))
                    ->groupBy('user_id')
                    ->pluck('weekly_xp', 'user_id');

                $processed = 0;
                $promoted = 0;
                $relegated = 0;
                $maxTierIndex = count(self::TOURNAMENT_TIERS) - 1;

                $rowsByTier = UserGamification::query()
                    ->lockForUpdate()
                    ->get()
                    ->groupBy('tournament_tier');

                foreach (self::TOURNAMENT_TIERS as $tierIndex => $tierName) {
                    $tierRows = $rowsByTier->get($tierName, collect());

                    if ($tierRows->isEmpty()) {
                        continue;
                    }

                    $sorted = $tierRows
                        ->sort(function (UserGamification $a, UserGamification $b) use ($weeklyXpByUser): int {
                            $xpA = (int) ($weeklyXpByUser[$a->user_id] ?? 0);
                            $xpB = (int) ($weeklyXpByUser[$b->user_id] ?? 0);

                            if ($xpA !== $xpB) {
                                return $xpB <=> $xpA;
                            }

                            if ($a->total_xp !== $b->total_xp) {
                                return $b->total_xp <=> $a->total_xp;
                            }

                            return $a->user_id <=> $b->user_id;
                        })
                        ->values();

                    foreach ($sorted as $index => $gamification) {
                        $rank = $index + 1;
                        $weeklyXp = (int) ($weeklyXpByUser[$gamification->user_id] ?? 0);
                        $newTier = $tierName;

                        if ($rank <= self::PROMOTION_TOP_COUNT && $weeklyXp > 0 && $tierIndex < $maxTierIndex) {
                            $newTier = self::TOURNAMENT_TIERS[$tierIndex + 1];
                            $promoted++;
                        } elseif ($rank >= self::RELEGATION_RANK_THRESHOLD && $tierIndex > 0) {
                            $newTier = self::TOURNAMENT_TIERS[$tierIndex - 1];
                            $relegated++;
                        }

                        $gamification->update([
                            'tournament_tier' => $newTier,
                            'tournament_rank' => $rank,
                        ]);

                        $processed++;
                    }
                }

                return [
                    'week_start' => $weekKey,
                    'already_settled' => false,
                    'processed' => $processed,
                    'promoted' => $promoted,
                    'relegated' => $relegated,
                ];
            });
        } catch (\Throwable $e) {
            Cache::forget($cacheKey);
            throw $e;
        }
    }

    /**
     * Get streak data for the current week.
     *
     * @return array{
     *     current_streak: int,
     *     longest_streak: int,
     *     this_week: list<array{day: string, date: string, completed: bool, xp: int}>,
     *     completed_today: bool
     * }
     *
     * @scramble-return array{
     *     current_streak: int,
     *     longest_streak: int,
     *     this_week: list<array{day: string, date: string, completed: bool, xp: int}>,
     *     completed_today: bool
     * }
     */
    public function getStreakData(User $user): array
    {
        $gamification = $this->getGamification($user);
        $now = $this->learningNow();
        $startOfWeek = $now->startOfWeek();
        $todayStr = $now->toDateString();
        $timezone = $this->learningTimezone();

        $streaksThisWeek = UserDailyStreak::where('user_id', $user->id)
            ->where('date', '>=', $startOfWeek->toDateString())
            ->get()
            ->keyBy(fn ($item): string => CarbonImmutable::parse($item->date, $timezone)->toDateString());

        $days = [];
        $dayLabels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

        for ($i = 0; $i < 7; $i++) {
            $date = $startOfWeek->addDays($i);
            $dStr = $date->toDateString();
            $record = $streaksThisWeek->get($dStr);

            $days[] = [
                'day' => $dayLabels[$i],
                'date' => $dStr,
                'completed' => $record ? ($record->lessons_completed > 0) : false,
                'xp' => $record ? (int) $record->xp_earned : 0,
            ];
        }

        return [
            'current_streak' => $gamification->current_streak,
            'longest_streak' => $gamification->longest_streak,
            'this_week' => $days,
            'completed_today' => isset($streaksThisWeek[$todayStr]) && $streaksThisWeek[$todayStr]->lessons_completed > 0,
        ];
    }

    /**
     * Get the learner's recorded activity for a calendar month.
     *
     * @return array{
     *     month: string,
     *     completed_days: int,
     *     days: list<array{date: string, completed: bool, xp: int}>
     * }
     */
    public function getMonthlyStreakData(User $user, string $month): array
    {
        $start = CarbonImmutable::createFromFormat('!Y-m', $month, $this->learningTimezone());
        $end = $start->endOfMonth();

        $records = UserDailyStreak::where('user_id', $user->id)
            ->whereBetween('date', [$start->toDateString(), $end->toDateString()])
            ->get(['date', 'lessons_completed', 'xp_earned'])
            ->keyBy('date');

        $days = [];
        $completedDays = 0;

        for ($date = $start; $date->lessThanOrEqualTo($end); $date = $date->addDay()) {
            $dateString = $date->toDateString();
            $record = $records->get($dateString);
            $completed = $record !== null && $record->lessons_completed > 0;

            if ($completed) {
                $completedDays++;
            }

            $days[] = [
                'date' => $dateString,
                'completed' => $completed,
                'xp' => (int) ($record?->xp_earned ?? 0),
            ];
        }

        return [
            'month' => $month,
            'completed_days' => $completedDays,
            'days' => $days,
        ];
    }

    private function findOrCreateGamification(User $user): UserGamification
    {
        return UserGamification::firstOrCreate(
            ['user_id' => $user->id],
            [
                'total_xp' => 0,
                'current_streak' => 0,
                'longest_streak' => 0,
                'lives_count' => self::MAX_LIVES,
                'tournament_tier' => 'Đồng',
            ]
        );
    }

    private function refillLivesIfDue(UserGamification $locked): void
    {
        if ($locked->lives_count === 0 && $locked->lives_refill_at !== null && now()->greaterThanOrEqualTo($locked->lives_refill_at)) {
            $locked->update([
                'lives_count' => self::MAX_LIVES,
                'lives_refill_at' => null,
            ]);
        }
    }

    private function syncBrokenStreak(User $user, UserGamification $gamification): void
    {
        if ($gamification->current_streak <= 0) {
            return;
        }

        $today = $this->learningNow()->startOfDay();
        $recentDates = [$today->toDateString(), $today->subDay()->toDateString()];

        $hasRecentActivity = UserDailyStreak::where('user_id', $user->id)
            ->where('lessons_completed', '>', 0)
            ->whereIn('date', $recentDates)
            ->exists();

        if ($hasRecentActivity) {
            return;
        }

        DB::transaction(function () use ($user, $gamification, $recentDates): void {
            $locked = UserGamification::where('id', $gamification->id)
                ->lockForUpdate()
                ->first();

            if (! $locked || $locked->current_streak <= 0) {
                return;
            }

            $stillMissing = ! UserDailyStreak::where('user_id', $user->id)
                ->where('lessons_completed', '>', 0)
                ->whereIn('date', $recentDates)
                ->exists();

            if ($stillMissing) {
                $locked->update(['current_streak' => 0]);
            }
        });

        $gamification->refresh();
    }

    private function recalculateStreakLocked(User $user, UserGamification $gamification): int
    {
        $timezone = $this->learningTimezone();
        $now = $this->learningNow();
        $todayStr = $now->toDateString();

        $activityDates = UserDailyStreak::where('user_id', $user->id)
            ->where('lessons_completed', '>', 0)
            ->orderByDesc('date')
            ->pluck('date')
            ->map(fn ($d): string => CarbonImmutable::parse($d, $timezone)->toDateString())
            ->flip()
            ->all();

        $currentStreak = 0;
        $checkDate = $now->startOfDay();

        // If no activity today, check if yesterday had activity (streak hasn't broken yet)
        if (! isset($activityDates[$todayStr])) {
            $checkDate = $checkDate->subDay();
        }

        while (isset($activityDates[$checkDate->toDateString()])) {
            $currentStreak++;
            $checkDate = $checkDate->subDay();
        }

        $longest = max($gamification->longest_streak, $currentStreak);

        $gamification->update([
            'current_streak' => $currentStreak,
            'longest_streak' => $longest,
        ]);

        return $currentStreak;
    }

    private function learningTimezone(): string
    {
        return (string) config('app.learning_timezone', 'Asia/Ho_Chi_Minh');
    }

    private function learningNow(): CarbonImmutable
    {
        return CarbonImmutable::now($this->learningTimezone());
    }
}
