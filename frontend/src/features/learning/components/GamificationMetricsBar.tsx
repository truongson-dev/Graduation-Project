import type React from 'react';
import { useEffect, useState } from 'react';
import { AppIcon as Icon, StreakFlameIcon } from '@/components/layout/AppIcon';
import { LivesMetricPopover, formatRefillTimer } from './LivesMetricPopover';
import { StreakMetricPopover } from './StreakMetricPopover';

interface GamificationMetricsBarProps {
  currentStreak: number;
  longestStreak?: number;
  totalXp: number;
  xpMultiplier?: number;
  livesCount: number;
  livesMax?: number;
  livesRefillAt?: string | null;
  compact?: boolean;
}

function HeartIcon({ active, className = 'h-4 w-4' }: { active: boolean; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`${className} shrink-0 ${active ? 'fill-rose-500 text-rose-500' : 'text-slate-300'}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}

export const GamificationMetricsBar: React.FC<GamificationMetricsBarProps> = ({
  currentStreak,
  longestStreak = 0,
  totalXp,
  xpMultiplier = 1,
  livesCount,
  livesMax = 5,
  livesRefillAt,
  compact = false,
}) => {
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const refillAtTime = livesRefillAt ? new Date(livesRefillAt).getTime() : null;

  useEffect(() => {
    if (livesCount > 0 || !refillAtTime) return;
    const intervalId = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [livesCount, refillAtTime]);

  const remainingRefillMs = refillAtTime ? Math.max(0, refillAtTime - currentTime) : 0;

  if (compact) {
    return (
      <div className="flex items-center gap-1.5">
        <StreakMetricPopover
          currentStreak={currentStreak}
          longestStreak={longestStreak}
          triggerLabel={`Chuỗi ${currentStreak} ngày`}
          triggerClassName="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-orange-100 bg-white px-2.5 text-[11px] font-bold text-slate-700 shadow-xs transition-colors hover:border-orange-200 hover:bg-orange-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40"
        >
          <StreakFlameIcon className="shrink-0 text-base" />
          <span className="tabular-nums">{currentStreak} ngày</span>
        </StreakMetricPopover>

        <div
          aria-label={`${totalXp.toLocaleString('vi-VN')} XP`}
          className="inline-flex h-9 items-center gap-1 rounded-full border border-blue-100 bg-white px-2.5 text-[11px] font-bold text-slate-700 shadow-xs"
        >
          <Icon name="bolt" className="shrink-0 text-base text-blue-500" />
          <span className="tabular-nums">{totalXp.toLocaleString('vi-VN')} XP</span>
          {xpMultiplier > 1 && (
            <span className="rounded-full bg-amber-100 px-1 text-[9px] font-black text-amber-700">
              x{xpMultiplier}
            </span>
          )}
        </div>

        <LivesMetricPopover
          livesCount={livesCount}
          livesMax={livesMax}
          livesRefillAt={livesRefillAt}
          triggerLabel={`${livesCount} trên ${livesMax} tim`}
          triggerClassName="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-rose-100 bg-white px-2.5 text-[11px] font-bold text-slate-700 shadow-xs transition-colors hover:border-rose-200 hover:bg-rose-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40"
        >
          <HeartIcon active={livesCount > 0} className="h-3.5 w-3.5" />
          <span className="tabular-nums">
            {livesCount}/{livesMax}
          </span>
          {livesCount === 0 && refillAtTime && remainingRefillMs > 0 && (
            <span className="text-[10px] font-semibold text-rose-600 tabular-nums">
              {formatRefillTimer(remainingRefillMs)}
            </span>
          )}
        </LivesMetricPopover>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-2">
      <StreakMetricPopover
        currentStreak={currentStreak}
        longestStreak={longestStreak}
        triggerLabel={`Chuỗi ${currentStreak} ngày`}
        triggerClassName="flex min-h-[44px] w-full min-w-0 items-center justify-center gap-1 rounded-xl border border-orange-100 bg-white px-1.5 py-2.5 shadow-sm transition-colors hover-fine:hover:border-orange-200 hover-fine:hover:bg-orange-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40 sm:gap-1.5 sm:px-2 sm:py-3"
      >
        <StreakFlameIcon className="shrink-0 text-lg sm:text-xl" />
        <span className="truncate text-[11px] font-extrabold text-slate-700 tabular-nums sm:text-xs">
          {currentStreak} ngày
        </span>
      </StreakMetricPopover>

      <div
        aria-label={`${totalXp.toLocaleString('vi-VN')} XP`}
        className="flex min-h-[44px] min-w-0 items-center justify-center gap-1 rounded-xl border border-blue-100 bg-white px-1.5 py-2.5 shadow-sm sm:gap-1.5 sm:px-2 sm:py-3"
      >
        <Icon name="bolt" className="shrink-0 text-lg text-blue-500 sm:text-xl" />
        <span className="truncate text-[11px] font-extrabold text-slate-700 tabular-nums sm:text-xs">
          {totalXp.toLocaleString('vi-VN')} XP
        </span>
        {xpMultiplier > 1 && (
          <span className="shrink-0 rounded-full bg-amber-100 px-1 text-[9px] font-black text-amber-700">
            x{xpMultiplier}
          </span>
        )}
      </div>

      <LivesMetricPopover
        livesCount={livesCount}
        livesMax={livesMax}
        livesRefillAt={livesRefillAt}
        triggerLabel={`${livesCount} trên ${livesMax} tim`}
        triggerClassName="flex min-h-[44px] w-full min-w-0 flex-col items-center justify-center rounded-xl border border-rose-100 bg-white px-1.5 py-2 shadow-sm transition-colors hover-fine:hover:border-rose-200 hover-fine:hover:bg-rose-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40 sm:px-2"
      >
        <div className="flex items-center gap-1">
          <HeartIcon active={livesCount > 0} />
          <span className="text-[11px] font-extrabold text-slate-700 tabular-nums sm:text-xs">
            {livesCount}/{livesMax}
          </span>
        </div>
        {livesCount === 0 && refillAtTime && remainingRefillMs > 0 && (
          <span className="mt-0.5 text-[9px] font-semibold tabular-nums text-rose-600">
            {formatRefillTimer(remainingRefillMs)}
          </span>
        )}
      </LivesMetricPopover>
    </div>
  );
};
