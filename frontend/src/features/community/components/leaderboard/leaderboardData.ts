import type { LeaderboardData, LeaderboardPeriodApi } from '@/features/learning/types';
import { TOURNAMENT_TIERS, type TournamentTier } from '../../api/tournament';

export type LeaderboardPeriod = 'Tuần này' | 'Tháng này' | 'Tất cả';

export type ZoneStatus = 'promotion' | 'safe' | 'relegation';

export interface LeaderboardEntry {
  key: string;
  userId?: number;
  username?: string | null;
  rank: number;
  name: string;
  subtitle: string;
  xp: number;
  avatarUrl?: string | null;
  initials: string;
  avatarColor: string;
  isCurrentUser: boolean;
}

export { TOURNAMENT_TIERS, type TournamentTier };

export const LEADERBOARD_PERIODS: LeaderboardPeriod[] = ['Tuần này', 'Tháng này', 'Tất cả'];

export const PERIOD_TO_API: Record<LeaderboardPeriod, LeaderboardPeriodApi> = {
  'Tuần này': 'week',
  'Tháng này': 'month',
  'Tất cả': 'all',
};

const AVATAR_TONES = [
  'bg-blue-100 text-blue-700',
  'bg-sky-100 text-sky-700',
  'bg-emerald-100 text-emerald-700',
  'bg-amber-100 text-amber-700',
  'bg-indigo-100 text-indigo-700',
  'bg-teal-100 text-teal-700',
  'bg-rose-100 text-rose-700',
  'bg-violet-100 text-violet-700',
];

export function getInitials(name?: string | null): string {
  const cleaned = (name ?? '').trim();
  if (!cleaned) return 'HV';
  const parts = cleaned.split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return parts
    .slice(-2)
    .map((part) => part[0])
    .join('')
    .toUpperCase();
}

export function getZoneStatus(place: number): ZoneStatus {
  if (place <= 3) return 'promotion';
  if (place >= 8) return 'relegation';
  return 'safe';
}

export function getZoneLabel(zone: ZoneStatus): string {
  switch (zone) {
    case 'promotion':
      return 'Thăng hạng';
    case 'relegation':
      return 'Nguy cơ';
    default:
      return 'An toàn';
  }
}

export function formatWeekStartLabel(weekStart?: string | null): string {
  if (!weekStart) return 'Cập nhật theo tuần';
  const parsed = new Date(`${weekStart}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return 'Cập nhật theo tuần';
  return `Tuần từ ${parsed.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
  })}`;
}

export function buildLeaderboardEntries({
  leaderboard,
  currentUserId,
  currentUserName,
}: {
  leaderboard?: LeaderboardData;
  currentUserId?: number;
  currentUserName: string;
}): LeaderboardEntry[] {
  if (!leaderboard?.rankings?.length) {
    return [];
  }

  return leaderboard.rankings.map((row, index) => {
    const isCurrent =
      (currentUserId !== undefined && row.user_id === currentUserId) ||
      row.user_name === currentUserName;
    const displayName = isCurrent && currentUserName ? currentUserName : row.user_name;
    const tierLabel = row.tier ? `Hạng ${row.tier}` : 'Học viên SoftSkill AI';

    return {
      key: `user-${row.user_id}-${index}`,
      userId: row.user_id,
      username: row.username ?? null,
      rank: row.rank || index + 1,
      name: displayName,
      subtitle: isCurrent ? `${tierLabel} · Bạn` : tierLabel,
      xp: row.xp ?? row.xp_this_week,
      avatarUrl: row.avatar_url,
      initials: getInitials(displayName),
      avatarColor: isCurrent
        ? 'bg-blue-100 text-blue-700'
        : AVATAR_TONES[index % AVATAR_TONES.length],
      isCurrentUser: isCurrent,
    };
  });
}
