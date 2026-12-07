import { Link } from 'react-router';
import { Crown, Medal, TrendingUp } from 'lucide-react';
import { UserAvatar } from '@/components/layout/UserAvatar';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/core/utils/cn';
import type { LeaderboardEntry } from './leaderboardData';

interface LeaderboardPodiumProps {
  entries: LeaderboardEntry[];
}

const PLACE_STYLES = {
  1: {
    cardClass:
      'order-1 sm:order-2 border-amber-300/90 bg-white sm:-translate-y-1.5 sm:pb-6',
    topBarClass: 'bg-amber-400',
    ringClass: 'ring-4 ring-amber-100',
    avatarSize: 'h-16 w-16',
    badgeClass: 'bg-amber-500 text-white border-amber-500',
    barClass: 'bg-amber-500',
    label: 'Hạng 1 · Quán quân',
    Icon: Crown,
  },
  2: {
    cardClass: 'order-2 sm:order-1 border-slate-200/90 bg-white',
    topBarClass: 'bg-slate-300',
    ringClass: 'ring-4 ring-slate-100',
    avatarSize: 'h-14 w-14',
    badgeClass: 'bg-slate-600 text-white border-slate-600',
    barClass: 'bg-slate-500',
    label: 'Hạng 2 · Á quân',
    Icon: Medal,
  },
  3: {
    cardClass: 'order-3 sm:order-3 border-orange-200/90 bg-white',
    topBarClass: 'bg-orange-300',
    ringClass: 'ring-4 ring-orange-50',
    avatarSize: 'h-14 w-14',
    badgeClass: 'bg-orange-500 text-white border-orange-500',
    barClass: 'bg-orange-500',
    label: 'Hạng 3 · Top 3',
    Icon: Medal,
  },
} as const;

export function LeaderboardPodium({ entries }: LeaderboardPodiumProps) {
  const topThree = entries.slice(0, 3);
  if (topThree.length === 0) return null;

  const leaderXp = Math.max(1, topThree[0]?.xp ?? 1);

  return (
    <section aria-label="Vinh danh Top 3" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900 sm:text-xl">
            Vinh danh Top 3
          </h2>
          <Badge
            variant="outline"
            className="gap-1 border-emerald-200 bg-[#e6f7f5] px-2.5 py-0.5 text-xs font-medium text-[#006a61]"
          >
            <TrendingUp className="size-3.5" aria-hidden="true" />
            Nhóm thăng hạng
          </Badge>
        </div>
        <span className="text-[13px] text-slate-500">Dẫn đầu bảng xếp hạng</span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 sm:items-end">
        {topThree.map((entry, idx) => {
          const place = (idx + 1) as 1 | 2 | 3;
          const style = PLACE_STYLES[place];
          const PlaceIcon = style.Icon;
          const progressPct = Math.max(12, Math.min(100, Math.round((entry.xp / leaderXp) * 100)));
          const gapFromLeader = Math.max(0, leaderXp - entry.xp);

          return (
            <article
              key={entry.key}
              className={cn(
                'relative flex flex-col items-center overflow-hidden rounded-[20px] border px-5 pb-5 pt-5 text-center transition-[transform,border-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_14px_28px_-16px_rgba(15,23,42,0.14)]',
                style.cardClass,
                entry.isCurrentUser && 'ring-2 ring-[#0055dd]/35',
              )}
            >
              <div
                aria-hidden="true"
                className={cn('absolute inset-x-0 top-0 h-1', style.topBarClass)}
              />

              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                    style.badgeClass,
                  )}
                >
                  <PlaceIcon className="size-3.5 stroke-[2]" aria-hidden="true" />#{place}
                </span>

                {entry.isCurrentUser ? (
                  <Badge className="bg-[#0055dd] px-2.5 py-0.5 text-xs font-semibold text-white">
                    Bạn
                  </Badge>
                ) : (
                  <span className="text-xs font-medium text-slate-500 tabular-nums">
                    {place === 1 ? 'Dẫn đầu' : `-${gapFromLeader.toLocaleString('vi-VN')} XP`}
                  </span>
                )}
              </div>

              <div className="mt-4">
                <UserAvatar
                  avatarUrl={entry.avatarUrl}
                  name={entry.name}
                  initials={entry.initials}
                  color={entry.avatarColor}
                  size={style.avatarSize}
                  className={style.ringClass}
                />
              </div>

              <div className="mt-3.5 w-full min-w-0">
                {entry.username || entry.isCurrentUser ? (
                  <Link
                    to={entry.username ? `/profile/${encodeURIComponent(entry.username)}` : '/profile'}
                    className="font-display block truncate rounded text-base font-semibold text-slate-900 transition-colors hover:text-[#0055dd] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0055dd]/40"
                  >
                    {entry.name}
                  </Link>
                ) : (
                  <p className="font-display truncate text-base font-semibold text-slate-900">
                    {entry.name}
                  </p>
                )}
                <p className="mt-0.5 truncate text-[13px] text-slate-500">{entry.subtitle}</p>
              </div>

              <div className="mt-4 w-full space-y-2">
                <div className="flex items-baseline justify-center gap-1">
                  <span className="font-display text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                    {entry.xp.toLocaleString('vi-VN')}
                  </span>
                  <span className="text-xs font-medium text-slate-500">XP</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={cn('h-full rounded-full transition-all duration-300', style.barClass)}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <p className="text-xs font-medium text-slate-500">{style.label}</p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
