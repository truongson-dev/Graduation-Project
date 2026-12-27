import type React from 'react';
import { useEffect, useState } from 'react';
import { StreakFlameIcon } from '@/components/layout/AppIcon';
import { EnergyIcon, XpBoltIcon } from './GamificationIcons';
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
          triggerClassName="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-orange-100 bg-white px-2.5 text-xs font-bold text-slate-700 shadow-xs transition-colors hover:border-orange-200 hover:bg-orange-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/40"
        >
          <StreakFlameIcon active={currentStreak > 0} className="h-[22px] w-5" />
          <span className="tabular-nums">{currentStreak} ngày</span>
        </StreakMetricPopover>

        <div
          aria-label={`${totalXp.toLocaleString('vi-VN')} XP`}
          className="inline-flex h-9 items-center gap-1 rounded-full border border-brand-100 bg-white px-2.5 text-xs font-bold text-slate-700 shadow-xs"
        >
          <XpBoltIcon className="size-4" />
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
          triggerLabel={`${livesCount} trên ${livesMax} năng lượng`}
          triggerClassName="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-brand-100 bg-white px-2.5 text-xs font-bold text-slate-700 shadow-xs transition-colors hover:border-brand-200 hover:bg-brand-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40"
        >
          <EnergyIcon level={livesCount / Math.max(1, livesMax)} className="h-4 w-6" />
          <span className="tabular-nums">
            {livesCount}/{livesMax}
          </span>
          {livesCount === 0 && refillAtTime && remainingRefillMs > 0 && (
            <span className="text-xs font-semibold text-amber-700 tabular-nums">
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
        <StreakFlameIcon active={currentStreak > 0} className="h-7 w-6 sm:h-8 sm:w-7" />
        <span className="truncate text-xs font-extrabold text-slate-700 tabular-nums sm:text-xs">
          {currentStreak} ngày
        </span>
      </StreakMetricPopover>

      <div
        aria-label={`${totalXp.toLocaleString('vi-VN')} XP`}
        className="flex min-h-[44px] min-w-0 items-center justify-center gap-1 rounded-xl border border-brand-100 bg-white px-1.5 py-2.5 shadow-sm sm:gap-1.5 sm:px-2 sm:py-3"
      >
        <XpBoltIcon className="size-5 sm:size-6" />
        <span className="truncate text-xs font-extrabold text-slate-700 tabular-nums sm:text-xs">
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
        triggerLabel={`${livesCount} trên ${livesMax} năng lượng`}
        triggerClassName="flex min-h-[44px] w-full min-w-0 flex-col items-center justify-center rounded-xl border border-brand-100 bg-white px-1.5 py-2 shadow-sm transition-colors hover-fine:hover:border-brand-200 hover-fine:hover:bg-brand-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500/40 sm:px-2"
      >
        <div className="flex items-center gap-1">
          <EnergyIcon level={livesCount / Math.max(1, livesMax)} className="h-5 w-7" />
          <span className="text-xs font-extrabold text-slate-700 tabular-nums sm:text-xs">
            {livesCount}/{livesMax}
          </span>
        </div>
        {livesCount === 0 && refillAtTime && remainingRefillMs > 0 && (
          <span className="mt-0.5 text-[9px] font-semibold tabular-nums text-amber-700">
            {formatRefillTimer(remainingRefillMs)}
          </span>
        )}
      </LivesMetricPopover>
    </div>
  );
};
