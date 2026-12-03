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
import { LeaderboardPodium } from '../components/leaderboard/LeaderboardPodium';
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
  const totalXp = gamification?.total_xp ?? personalPeriodXp;
  const totalLearners = Math.max(
    leaderboard?.total_participants ?? 0,
    entries.length,
    personalRank ?? 0,
  );
  const isInitialLoading = leaderboardQuery.isPending && !leaderboard;

  return (
    <StudentPageLayout active="/achievements" title="Thành tích & Vinh danh">
      <div className="mx-auto w-full max-w-5xl space-y-6 pb-10">
        <TournamentHero
          activeTier={activeTier}
          daysRemaining={daysRemaining}
          weekStart={leaderboard?.week_start}
        />

        {isInitialLoading ? (
          <LeaderboardListSkeleton />
        ) : (
          <>
            <PersonalRankSummary
              rank={personalRank}
              weeklyXp={personalPeriodXp}
              totalLearners={totalLearners}
              thirdPlaceXp={thirdPlaceXp}
              leaderXp={leaderXp}
              currentStreak={currentStreak}
              totalXp={totalXp}
            />

            <LeaderboardPodium entries={entries} />

            <LeaderboardList
              entries={entries}
              period={period}
              onPeriodChange={setPeriod}
              isRefreshing={leaderboardQuery.isFetching && leaderboardQuery.isPlaceholderData}
              pinnedCurrentUser={pinnedCurrentUser}
            />
          </>
        )}
      </div>
    </StudentPageLayout>
  );
}
