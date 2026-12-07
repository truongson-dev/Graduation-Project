import { Link } from 'react-router';
import { ArrowDown, ArrowRight, ArrowUp, Trophy } from 'lucide-react';
import { UserAvatar } from '@/components/layout/UserAvatar';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/core/utils/cn';
import {
  getZoneStatus,
  type LeaderboardEntry,
  type LeaderboardPeriod,
} from './leaderboardData';

const MEDAL_PALETTES = {
  1: {
    label: 'Huy chương vàng hạng 1',
    ribbonLeft: '#d97706',
    ribbonRight: '#b45309',
    outerFill: '#fbbf24',
    outerStroke: '#d97706',
    innerFill: '#fef08a',
    textFill: '#78350f',
  },
  2: {
    label: 'Huy chương bạc hạng 2',
    ribbonLeft: '#94a3b8',
    ribbonRight: '#64748b',
    outerFill: '#e2e8f0',
    outerStroke: '#94a3b8',
    innerFill: '#f8fafc',
    textFill: '#334155',
  },
  3: {
    label: 'Huy chương đồng hạng 3',
    ribbonLeft: '#d97706',
    ribbonRight: '#9a3412',
    outerFill: '#f59e0b',
    outerStroke: '#b45309',
    innerFill: '#fed7aa',
    textFill: '#7c2d12',
  },
} as const;

function RankMedal({ place }: { place: 1 | 2 | 3 }) {
  const palette = MEDAL_PALETTES[place];
  return (
    <span
      role="img"
      aria-label={palette.label}
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center"
    >
      <svg viewBox="0 0 36 40" className="h-9 w-9" aria-hidden="true">
        {/* Ribbon tails */}
        <path d="M11 23 L7 38 L14 34 L17 38 L17 24 Z" fill={palette.ribbonLeft} />
        <path d="M25 23 L29 38 L22 34 L19 38 L19 24 Z" fill={palette.ribbonRight} />
        {/* Medal body */}
        <circle
          cx="18"
          cy="16"
          r="13"
          fill={palette.outerFill}
          stroke={palette.outerStroke}
          strokeWidth="1.5"
        />
        <circle cx="18" cy="16" r="9.5" fill={palette.innerFill} opacity="0.7" />
        <text
          x="18"
          y="20.5"
          textAnchor="middle"
          fill={palette.textFill}
          fontSize="13"
          fontWeight="800"
          fontFamily="inherit"
        >
          {place}
        </text>
      </svg>
    </span>
  );
}

function getRankNumberClass(rank: number, isWeekly: boolean): string {
  if (rank <= 3) return 'text-[#16a34a]';
  if (isWeekly && rank >= 8) return 'text-rose-500';
  return 'text-[#16a34a]';
}

interface LeaderboardListProps {
  entries: LeaderboardEntry[];
  period: LeaderboardPeriod;
  isLoading?: boolean;
  isRefreshing?: boolean;
  pinnedCurrentUser?: LeaderboardEntry | null;
}

export function LeaderboardListSkeleton() {
  return (
    <div className="space-y-2.5 p-4 sm:p-5" aria-label="Đang tải bảng xếp hạng">
      {[1, 2, 3, 4, 5, 6, 7].map((row) => (
        <Skeleton key={row} className="h-14 w-full rounded-2xl" />
      ))}
    </div>
  );
}

function LeaderboardRow({
  entry,
  isWeeklyTournament,
}: {
  entry: LeaderboardEntry;
  isWeeklyTournament: boolean;
}) {
  const zone = getZoneStatus(entry.rank);
  const isRelegation = isWeeklyTournament && zone === 'relegation';
  const isTopThree = entry.rank >= 1 && entry.rank <= 3;

  return (
    <div
      className={cn(
        'group flex items-center gap-3.5 rounded-2xl px-3.5 py-2.5 transition-colors sm:px-4',
        entry.isCurrentUser
          ? isRelegation
            ? 'border border-rose-200 bg-rose-50/70'
            : 'border border-[#0055dd]/25 bg-[#eef4ff]'
          : 'border border-transparent hover:bg-slate-50',
      )}
    >
      {/* Medal for Top 1-3 or Rank Number */}
      <div className="flex w-9 shrink-0 items-center justify-center">
        {isTopThree ? (
          <RankMedal place={entry.rank as 1 | 2 | 3} />
        ) : (
          <span
            className={cn(
              'font-display text-[15px] font-bold tabular-nums',
              getRankNumberClass(entry.rank, isWeeklyTournament),
            )}
          >
            {entry.rank}
          </span>
        )}
      </div>

      {/* Avatar */}
      <UserAvatar
        avatarUrl={entry.avatarUrl}
        name={entry.name}
        initials={entry.initials}
        color={entry.avatarColor}
        size="h-11 w-11 shrink-0"
      />

      {/* Name + Subtle Meta */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          {entry.username || entry.isCurrentUser ? (
            <Link
              to={entry.username ? `/profile/${encodeURIComponent(entry.username)}` : '/profile'}
              className={cn(
                'truncate text-[15px] font-semibold transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0055dd]/40 rounded',
                entry.isCurrentUser && isRelegation
                  ? 'text-rose-600'
                  : 'text-slate-900 hover:text-[#0055dd]',
              )}
            >
              {entry.name}
            </Link>
          ) : (
            <p
              className={cn(
                'truncate text-[15px] font-semibold',
                entry.isCurrentUser && isRelegation ? 'text-rose-600' : 'text-slate-900',
              )}
            >
              {entry.name}
            </p>
          )}

          {entry.isCurrentUser && (
            <span className="shrink-0 rounded-full bg-[#0055dd] px-2 py-0.5 text-[11px] font-semibold text-white">
              Bạn
            </span>
          )}
        </div>
        {entry.subtitle && (
          <p className="mt-0.5 truncate text-xs text-slate-500">{entry.subtitle}</p>
        )}
      </div>

      {/* XP Score */}
      <div
        className={cn(
          'shrink-0 text-right font-display text-[15px] font-semibold tabular-nums',
          entry.isCurrentUser && isRelegation ? 'text-rose-600' : 'text-slate-700',
        )}
      >
        {entry.xp.toLocaleString('vi-VN')} XP
      </div>
    </div>
  );
}

export function LeaderboardList({
  entries,
  period,
  isLoading = false,
  isRefreshing = false,
  pinnedCurrentUser = null,
}: LeaderboardListProps) {
  if (isLoading) {
    return <LeaderboardListSkeleton />;
  }

  const isWeeklyTournament = period === 'Tuần này';
  const showPromotionZone = isWeeklyTournament && entries.length > 3;
  const firstRelegationIndex = isWeeklyTournament
    ? entries.findIndex((entry) => entry.rank >= 8)
    : -1;

  return (
    <div
      className={cn(
        'flex flex-1 min-h-0 flex-col overflow-y-auto px-4 py-3.5 sm:px-6 sm:py-4 transition-opacity [scrollbar-width:thin] [scrollbar-color:#cbd5e1_transparent]',
        isRefreshing && 'opacity-70',
      )}
      aria-label="Danh sách thứ hạng"
    >
      {entries.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center px-4 py-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Trophy className="size-5 stroke-[1.75]" aria-hidden="true" />
          </div>
          <p className="font-display mt-3 text-base font-semibold text-slate-900">
            Chưa có dữ liệu xếp hạng trong kỳ này
          </p>
          <p className="mt-1 max-w-md text-sm text-slate-500">
            Hoàn thành bài học hoặc phiên luyện thuyết trình AI để ghi nhận điểm XP và dẫn đầu bảng
            đấu.
          </p>
          <Link
            to="/learning-path"
            className="mt-5 inline-flex h-11 items-center gap-1.5 rounded-xl bg-[#0055dd] px-5 text-sm font-semibold text-white transition hover:bg-[#0046b8] active:scale-[0.985]"
          >
            <span>Bắt đầu học ngay</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="space-y-1">
          {entries.map((entry, idx) => {
            const showPromotionDividerAfter = showPromotionZone && idx === 2;
            const showRelegationDividerBefore =
              firstRelegationIndex !== -1 && idx === firstRelegationIndex;

            return (
              <div key={entry.key}>
                {showRelegationDividerBefore && (
                  <div className="my-3 flex items-center justify-center gap-3 py-1">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                      <ArrowDown className="size-3.5 stroke-[2.5]" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-bold uppercase tracking-[0.08em] text-rose-500">
                      Nhóm rớt hạng
                    </span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                      <ArrowDown className="size-3.5 stroke-[2.5]" aria-hidden="true" />
                    </span>
                  </div>
                )}

                <LeaderboardRow entry={entry} isWeeklyTournament={isWeeklyTournament} />

                {showPromotionDividerAfter && (
                  <div className="my-3 flex items-center justify-center gap-3 py-1">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                      <ArrowUp className="size-3.5 stroke-[2.5]" aria-hidden="true" />
                    </span>
                    <span className="text-xs font-bold uppercase tracking-[0.08em] text-[#16a34a]">
                      Nhóm thăng hạng
                    </span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                      <ArrowUp className="size-3.5 stroke-[2.5]" aria-hidden="true" />
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pinned Current User Row when outside returned rankings */}
      {pinnedCurrentUser && (
        <div className="mt-4 border-t border-slate-200/80 pt-3">
          <p className="mb-1.5 px-2 text-xs font-medium text-slate-500">
            Vị trí hiện tại của bạn
          </p>
          <LeaderboardRow entry={pinnedCurrentUser} isWeeklyTournament={isWeeklyTournament} />
        </div>
      )}
    </div>
  );
}
