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
      'order-1 sm:order-2 border-amber-300/90 bg-gradient-to-b from-amber-50/75 via-white to-white shadow-[0_14px_34px_rgba(245,158,11,0.12)] sm:-mt-3 sm:pb-6',
    hairlineClass: 'via-amber-400/60',
    ringClass: 'ring-4 ring-amber-200/80',
    avatarSize: 'h-16 w-16',
    badgeClass: 'bg-amber-500 text-white border-amber-500',
    barClass: 'bg-amber-500',
    label: 'Hạng 1 · Quán quân',
    Icon: Crown,
  },
  2: {
    cardClass:
      'order-2 sm:order-1 border-slate-200/90 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.04)]',
    hairlineClass: 'via-slate-300/60',
    ringClass: 'ring-4 ring-slate-200/80',
    avatarSize: 'h-14 w-14',
    badgeClass: 'bg-slate-600 text-white border-slate-600',
    barClass: 'bg-slate-500',
    label: 'Hạng 2 · Á quân',
    Icon: Medal,
  },
  3: {
    cardClass:
      'order-3 sm:order-3 border-orange-200/90 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.04)]',
    hairlineClass: 'via-orange-300/60',
    ringClass: 'ring-4 ring-orange-100',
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
    <section aria-label="Vinh danh Top 3" className="space-y-3">
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-extrabold tracking-tight text-[#142b50] sm:text-lg">
            Vinh danh Top 3
          </h2>
          <Badge
            variant="outline"
            className="border-emerald-200 bg-emerald-50 text-[10px] font-bold text-emerald-700 gap-1"
          >
            <TrendingUp className="size-3" aria-hidden="true" />
            Nhóm thăng hạng
          </Badge>
        </div>
        <span className="text-xs font-medium text-slate-400">Dẫn đầu bảng xếp hạng</span>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3 sm:items-end">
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
                'relative flex flex-col items-center overflow-hidden rounded-3xl border px-5 py-5 text-center transition-all hover:-translate-y-0.5',
                style.cardClass,
                entry.isCurrentUser && 'ring-2 ring-blue-500/35',
              )}
            >
              <div
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent to-transparent',
                  style.hairlineClass,
                )}
              />

              <div className="flex w-full items-center justify-between gap-2">
                <span
                  className={cn(
                    'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider',
                    style.badgeClass,
                  )}
                >
                  <PlaceIcon className="size-3 stroke-[2]" aria-hidden="true" />#{place}
                </span>

                {entry.isCurrentUser ? (
                  <Badge className="bg-blue-600 text-white text-[10px] font-extrabold px-2 py-0.5">
                    Bạn
                  </Badge>
                ) : (
                  <span className="text-[11px] font-semibold text-slate-400">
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

              <div className="mt-3.5 min-w-0 w-full">
                {entry.username || entry.isCurrentUser ? (
                  <Link
                    to={entry.username ? `/profile/${encodeURIComponent(entry.username)}` : '/profile'}
                    className="block truncate text-sm font-extrabold text-[#142b50] hover:text-blue-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 rounded"
                  >
                    {entry.name}
                  </Link>
                ) : (
                  <p className="truncate text-sm font-extrabold text-[#142b50]">{entry.name}</p>
                )}
                <p className="mt-0.5 truncate text-xs font-medium text-slate-400">
                  {entry.subtitle}
                </p>
              </div>

              <div className="mt-4 w-full space-y-1.5">
                <div className="flex items-baseline justify-center gap-1">
                  <span className="font-mono text-xl font-extrabold tracking-tight text-[#142b50] tabular-nums">
                    {entry.xp.toLocaleString('vi-VN')}
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">XP</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={cn('h-full rounded-full transition-all duration-300', style.barClass)}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-slate-400">
                  {style.label}
                </p>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
