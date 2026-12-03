import { Link } from 'react-router';
import { AlertTriangle, ArrowRight, Trophy } from 'lucide-react';
import { UserAvatar } from '@/components/layout/UserAvatar';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/core/utils/cn';
import {
  getZoneLabel,
  getZoneStatus,
  LEADERBOARD_PERIODS,
  type LeaderboardEntry,
  type LeaderboardPeriod,
  type ZoneStatus,
} from './leaderboardData';

const ZONE_ACCENT_CLASSES: Record<ZoneStatus, string> = {
  promotion: 'bg-emerald-500',
  relegation: 'bg-rose-400',
  safe: 'bg-slate-200',
};

const PERIOD_SUBTITLES: Record<LeaderboardPeriod, string> = {
  'Tuần này': 'Xếp hạng theo XP tuần trong cùng hạng giải đấu hiện tại',
  'Tháng này': 'Bảng xếp hạng toàn nền tảng theo XP tích lũy trong tháng',
  'Tất cả': 'Bảng vinh danh toàn thời gian theo tổng XP tích lũy',
};

function getRankNumberClass(entry: LeaderboardEntry): string {
  if (entry.isCurrentUser) return 'text-blue-700';
  if (entry.rank <= 3) return 'text-amber-600';
  return 'text-slate-500';
}

interface LeaderboardListProps {
  entries: LeaderboardEntry[];
  period: LeaderboardPeriod;
  onPeriodChange: (period: LeaderboardPeriod) => void;
  isLoading?: boolean;
  isRefreshing?: boolean;
  pinnedCurrentUser?: LeaderboardEntry | null;
}

export function LeaderboardListSkeleton() {
  return (
    <div className="space-y-4" aria-label="Đang tải bảng xếp hạng">
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        {[1, 2, 3].map((item) => (
          <Skeleton key={item} className="h-52 rounded-3xl" />
        ))}
      </div>
      <div className="rounded-3xl border border-slate-200/80 bg-white p-5 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <Skeleton className="h-6 w-44 rounded-lg" />
          <Skeleton className="h-9 w-56 rounded-xl" />
        </div>
        {[1, 2, 3, 4, 5].map((row) => (
          <Skeleton key={row} className="h-14 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

function LeaderboardRow({
  entry,
  leaderXp,
}: {
  entry: LeaderboardEntry;
  leaderXp: number;
}) {
  const zone = getZoneStatus(entry.rank);
  const progressPct = Math.max(
    8,
    Math.min(100, Math.round((entry.xp / Math.max(1, leaderXp)) * 100)),
  );
  const zoneAccent = ZONE_ACCENT_CLASSES[zone];
  const rankNumberClass = getRankNumberClass(entry);

  return (
    <div
      className={cn(
        'group relative flex items-center gap-3 rounded-2xl border px-3 py-3 transition-colors sm:px-4',
        entry.isCurrentUser
          ? 'border-blue-300 bg-blue-50/75 ring-2 ring-blue-500/20'
          : 'border-transparent bg-white hover:border-slate-200/80 hover:bg-slate-50/80',
      )}
    >
      {/* Subtle Zone Bar */}
      <span aria-hidden="true" className={cn('h-7 w-1 shrink-0 rounded-full', zoneAccent)} />

      {/* Rank Number */}
      <span
        className={cn(
          'w-7 shrink-0 text-center font-mono text-sm font-extrabold tabular-nums',
          rankNumberClass,
        )}
      >
        #{entry.rank}
      </span>

      {/* Avatar */}
      <UserAvatar
        avatarUrl={entry.avatarUrl}
        name={entry.name}
        initials={entry.initials}
        color={entry.avatarColor}
        size="h-10 w-10"
      />

      {/* Name + Subtitle */}
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {entry.username || entry.isCurrentUser ? (
            <Link
              to={entry.username ? `/profile/${encodeURIComponent(entry.username)}` : '/profile'}
              className="truncate text-sm font-bold text-[#142b50] hover:text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 rounded"
            >
              {entry.name}
            </Link>
          ) : (
            <p className="truncate text-sm font-bold text-[#142b50]">{entry.name}</p>
          )}

          {entry.isCurrentUser && (
            <Badge className="bg-blue-600 text-white text-[9px] font-extrabold uppercase px-1.5 py-0">
              Bạn
            </Badge>
          )}

          {zone === 'promotion' && (
            <Badge
              variant="outline"
              className="hidden sm:inline-flex border-emerald-200 bg-emerald-50 text-[10px] font-bold text-emerald-700 px-1.5 py-0"
            >
              {getZoneLabel(zone)}
            </Badge>
          )}

          {zone === 'relegation' && (
            <Badge
              variant="outline"
              className="hidden sm:inline-flex border-rose-200 bg-rose-50 text-[10px] font-bold text-rose-700 px-1.5 py-0"
            >
              {getZoneLabel(zone)}
            </Badge>
          )}
        </div>
        <p className="mt-0.5 truncate text-xs text-slate-400">{entry.subtitle}</p>
      </div>

      {/* Relative XP Bar */}
      <div className="hidden w-28 shrink-0 flex-col items-end gap-1 md:flex">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={cn(
              'h-full rounded-full transition-all duration-300',
              entry.isCurrentUser ? 'bg-blue-600' : 'bg-slate-300 group-hover:bg-slate-400',
            )}
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <span className="text-[10px] font-medium text-slate-400 tabular-nums">
          {progressPct}% so với #1
        </span>
      </div>

      {/* XP */}
      <div className="shrink-0 text-right">
        <span className="font-mono text-sm font-extrabold text-[#142b50] tabular-nums">
          {entry.xp.toLocaleString('vi-VN')}
        </span>{' '}
        <span className="text-[11px] font-semibold text-slate-400">XP</span>
      </div>
    </div>
  );
}

export function LeaderboardList({
  entries,
  period,
  onPeriodChange,
  isLoading = false,
  isRefreshing = false,
  pinnedCurrentUser = null,
}: LeaderboardListProps) {
  if (isLoading) {
    return <LeaderboardListSkeleton />;
  }

  const isWeeklyTournament = period === 'Tuần này';
  const leaderXp = entries[0]?.xp ?? 1;
  const visibleEntries = entries.slice(3);
  const firstRelegationIndex = isWeeklyTournament
    ? visibleEntries.findIndex((entry) => entry.rank >= 8)
    : -1;
  const periodSubtitle = PERIOD_SUBTITLES[period];

  return (
    <section
      aria-label="Bảng xếp hạng chi tiết"
      className={cn(
        'overflow-hidden rounded-3xl border border-slate-200/85 bg-white shadow-[0_8px_28px_rgba(15,23,42,0.04)] transition-opacity',
        isRefreshing && 'opacity-75',
      )}
    >
      {/* Controls Toolbar */}
      <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/60 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-extrabold tracking-tight text-[#142b50]">
              Thứ hạng giải đấu
            </h2>
            <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[11px] font-bold text-slate-600 tabular-nums">
              {entries.length} học viên
            </span>
          </div>
          <p className="text-xs text-slate-500">{periodSubtitle}</p>
        </div>

        <Tabs value={period} onValueChange={(value) => onPeriodChange(value as LeaderboardPeriod)}>
          <TabsList className="h-9 w-full rounded-xl bg-slate-200/70 p-1 sm:w-auto">
            {LEADERBOARD_PERIODS.map((name) => (
              <TabsTrigger
                key={name}
                value={name}
                className="rounded-lg px-3 py-1 text-xs font-bold data-active:bg-white data-active:text-blue-700 data-active:shadow-2xs cursor-pointer"
              >
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>

      {/* Table Header */}
      {visibleEntries.length > 0 && (
        <div className="hidden items-center gap-3 border-b border-slate-100 px-6 py-2.5 text-[10px] font-bold uppercase tracking-[0.09em] text-slate-400 sm:flex">
          <span className="w-1 shrink-0" />
          <span className="w-7 text-center">Hạng</span>
          <span className="w-10" />
          <span className="flex-1">Học viên</span>
          <span className="hidden w-28 text-right md:block">Tương quan</span>
          <span className="w-20 text-right">Điểm XP</span>
        </div>
      )}

      {/* Rows */}
      <div className="space-y-1 p-2.5 sm:p-3.5" aria-label="Danh sách thứ hạng">
        {entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <Trophy className="size-5 stroke-[1.75]" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-bold text-[#142b50]">
              Chưa có dữ liệu xếp hạng trong kỳ này
            </p>
            <p className="mt-1 max-w-md text-xs text-slate-500">
              Hoàn thành bài học hoặc phiên luyện thuyết trình AI để ghi nhận điểm XP và dẫn đầu
              bảng đấu.
            </p>
            <Link
              to="/learning-path"
              className={cn(
                buttonVariants({ size: 'sm' }),
                'mt-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-xs font-bold gap-1.5',
              )}
            >
              Bắt đầu học ngay <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : visibleEntries.length === 0 ? (
          <div className="py-8 text-center text-xs font-medium text-slate-500">
            Tất cả học viên trong bảng hiện đang nằm trong Top 3 vinh danh ở trên.
          </div>
        ) : (
          visibleEntries.map((entry, idx) => {
            const showRelegationDivider = idx === firstRelegationIndex;
            return (
              <div key={entry.key}>
                {showRelegationDivider && (
                  <div className="my-2 flex items-center gap-2 px-3 py-1">
                    <div className="h-px flex-1 bg-rose-200/80" />
                    <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-rose-700">
                      <AlertTriangle className="size-3" aria-hidden="true" />
                      Nhóm nguy cơ xuống hạng
                    </span>
                    <div className="h-px flex-1 bg-rose-200/80" />
                  </div>
                )}
                <LeaderboardRow entry={entry} leaderXp={leaderXp} />
              </div>
            );
          })
        )}
      </div>

      {/* Pinned Current User Row when outside visible top list */}
      {pinnedCurrentUser && (
        <div className="border-t border-slate-200/80 bg-slate-50/75 p-2.5 sm:p-3.5">
          <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-[0.08em] text-slate-500">
            Vị trí hiện tại của bạn
          </p>
          <LeaderboardRow entry={pinnedCurrentUser} leaderXp={leaderXp} />
        </div>
      )}
    </section>
  );
}
