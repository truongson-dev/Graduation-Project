import { useMemo, useState } from 'react';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';
import { useMe } from '@/features/auth/api/auth';
import {
  useGamificationQuery,
  useLeaderboardQuery,
} from '@/features/learning/api/useGamification';
import { CURRENT_TOURNAMENT } from '../api/tournament';
import {
  buildLeaderboardEntries,
  getInitials,
  PERIOD_TO_API,
  type LeaderboardEntry,
  type LeaderboardPeriod,
} from '../components/leaderboard/leaderboardData';
import { TournamentHero } from '../components/leaderboard/TournamentHero';
import { PersonalRankSummary } from '../components/leaderboard/PersonalRankSummary';
import {
  LeaderboardList,
  LeaderboardListSkeleton,
} from '../components/leaderboard/LeaderboardList';

export function AchievementsPage() {
  const [period, setPeriod] = useState<LeaderboardPeriod>('Tuần này');

  const apiPeriod = PERIOD_TO_API[period];
  const { data: me } = useMe();
  const leaderboardQuery = useLeaderboardQuery(apiPeriod);
  const gamificationQuery = useGamificationQuery();

  const leaderboard = leaderboardQuery.data;
  const gamification = gamificationQuery.data;
  const currentUserName = me?.name ?? 'Bạn';

  const entries = useMemo(
    () =>
      buildLeaderboardEntries({
        leaderboard,
        currentUserId: me?.id,
        currentUserName,
      }),
    [leaderboard, me?.id, currentUserName],
  );

  const activeTier =
    leaderboard?.tier || gamification?.tournament_tier || CURRENT_TOURNAMENT.tier;
  const daysRemaining =
    leaderboard?.days_remaining ??
    gamification?.days_remaining ??
    CURRENT_TOURNAMENT.daysRemaining;

  const matchedUserEntry = entries.find((entry) => entry.isCurrentUser);
  const hasEntries = entries.length > 0;

  const personalRank =
    matchedUserEntry?.rank ??
    (hasEntries && leaderboard?.user_rank && leaderboard.user_rank > 0
      ? leaderboard.user_rank
      : null);

  const personalPeriodXp =
    matchedUserEntry?.xp ??
    leaderboard?.user_xp ??
    leaderboard?.user_xp_this_week ??
    0;

  const pinnedCurrentUser: LeaderboardEntry | null =
    hasEntries && !matchedUserEntry && leaderboard?.user_rank
      ? {
          key: `pinned-user-${me?.id ?? 'me'}`,
          userId: me?.id,
          username: leaderboard.user_username ?? null,
          rank: leaderboard.user_rank,
          name: currentUserName,
          subtitle: `Hạng ${activeTier} · Bạn`,
          xp: personalPeriodXp,
          avatarUrl: me?.avatar_url,
          initials: getInitials(currentUserName),
          avatarColor: 'bg-blue-100 text-blue-700',
          isCurrentUser: true,
        }
      : null;

  const leaderXp = entries[0]?.xp ?? 0;
  const thirdPlaceXp = entries[2]?.xp ?? leaderXp;
  const currentStreak = gamification?.current_streak ?? 0;
  const longestStreak = gamification?.longest_streak ?? 0;
  const totalXp = gamification?.total_xp ?? personalPeriodXp;
  const livesCount = gamification?.lives_count ?? 5;
  const livesMax = gamification?.lives_max ?? 5;
  const totalLearners = Math.max(
    leaderboard?.total_participants ?? 0,
    entries.length,
    personalRank ?? 0,
  );
  const isInitialLoading = leaderboardQuery.isPending && !leaderboard;

  return (
    <StudentPageLayout active="/achievements" title="Thành tích & Vinh danh" maxWidth="max-w-[1420px]">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_340px]">
        {/* Left Column: Fixed Rank Header + Fixed-Height Scrollable Leaderboard */}
        <section
          aria-label="Bảng xếp hạng giải đấu"
          className="flex h-[620px] min-w-0 flex-col overflow-hidden rounded-[20px] border border-slate-200/90 bg-white sm:h-[660px] lg:h-[calc(100vh-124px)] lg:min-h-[580px] lg:max-h-[780px]"
        >
          <TournamentHero
            activeTier={activeTier}
            daysRemaining={daysRemaining}
            weekStart={leaderboard?.week_start}
            period={period}
            onPeriodChange={setPeriod}
            totalParticipants={entries.length}
          />

          {isInitialLoading ? (
            <LeaderboardListSkeleton />
          ) : (
            <LeaderboardList
              entries={entries}
              period={period}
              isRefreshing={leaderboardQuery.isFetching && leaderboardQuery.isPlaceholderData}
              pinnedCurrentUser={pinnedCurrentUser}
            />
          )}
        </section>

        {/* Right Column: Fixed Score & Personal Rank Sidebar */}
        <PersonalRankSummary
          rank={personalRank}
          weeklyXp={personalPeriodXp}
          totalLearners={totalLearners}
          thirdPlaceXp={thirdPlaceXp}
          leaderXp={leaderXp}
          currentStreak={currentStreak}
          longestStreak={longestStreak}
          totalXp={totalXp}
          xpMultiplier={gamification?.xp_multiplier ?? 1}
          livesCount={livesCount}
          livesMax={livesMax}
          livesRefillAt={gamification?.lives_refill_at}
          userName={currentUserName}
          avatarUrl={me?.avatar_url}
        />
      </div>
    </StudentPageLayout>
  );
}
