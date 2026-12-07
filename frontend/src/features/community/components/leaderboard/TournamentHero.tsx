import { Calendar, Lock } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/core/utils/cn';
import {
  formatWeekStartLabel,
  LEADERBOARD_PERIODS,
  TOURNAMENT_TIERS,
  type LeaderboardPeriod,
} from './leaderboardData';

interface TournamentHeroProps {
  activeTier: string;
  daysRemaining: number;
  weekStart?: string | null;
  period: LeaderboardPeriod;
  onPeriodChange: (period: LeaderboardPeriod) => void;
  totalParticipants?: number;
}

export function TournamentHero({
  activeTier,
  daysRemaining,
  weekStart,
  period,
  onPeriodChange,
  totalParticipants = 0,
}: TournamentHeroProps) {
  const currentTierIndex = Math.max(
    0,
    TOURNAMENT_TIERS.findIndex((tier) => tier.name === activeTier),
  );
  const nextTier = TOURNAMENT_TIERS[currentTierIndex + 1];

  return (
    <header className="shrink-0 border-b border-slate-200/90 bg-white px-4 pb-4 pt-5 sm:px-6">
      {/* Responsive 10-Tier Strip: fits cleanly inside container whether sidebar is open or collapsed */}
      <div
        className="mx-auto grid w-full max-w-[600px] grid-cols-5 gap-2 px-1.5 py-2 sm:grid-cols-10 sm:gap-1.5"
        aria-label="Lộ trình giải đấu"
      >
        {TOURNAMENT_TIERS.map((tier, index) => {
          const isActive = index === currentTierIndex;
          const isUnlocked = index < currentTierIndex;
          const isLocked = index > currentTierIndex;

          return (
            <div
              key={tier.name}
              aria-current={isActive ? 'step' : undefined}
              title={tier.name}
              className={cn(
                'relative mx-auto flex aspect-square w-full max-w-[54px] items-center justify-center rounded-xl transition-all duration-200',
                isActive
                  ? 'scale-110 border-2 border-[#0055dd]/35 bg-blue-50/80 shadow-xs z-10'
                  : isUnlocked
                    ? 'border border-slate-200/90 bg-slate-50/70 opacity-95'
                    : 'border border-slate-200/60 bg-slate-100/80 opacity-65',
              )}
            >
              <span
                role="img"
                aria-label={`Huy hiệu ${tier.name}`}
                className={cn(
                  'block bg-no-repeat transition-transform',
                  isActive ? 'h-[78%] w-[78%]' : 'h-[70%] w-[70%]',
                  isLocked && 'grayscale opacity-50',
                )}
                style={{
                  backgroundImage: "url('/achievement-tiers.png')",
                  backgroundSize: '500% 200%',
                  backgroundPosition: `${tier.column * 25}% ${tier.row * 100}%`,
                }}
              />
              {isLocked && (
                <span className="absolute inset-0 flex items-center justify-center rounded-xl bg-slate-100/35">
                  <Lock className="size-3 text-slate-500 stroke-[2.2]" aria-hidden="true" />
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Centered League Heading & Countdown */}
      <div className="mt-3 text-center">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-[28px]">
          Giải đấu {activeTier}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {nextTier
            ? `Bạn sẽ được thăng hạng lên ${nextTier.name} khi lọt Top 3`
            : 'Bạn đang ở hạng giải đấu cao nhất — giữ vững Top 3 để bảo vệ danh hiệu'}
        </p>
        <p className="mt-1 text-sm font-semibold text-amber-600 tabular-nums">
          Còn {daysRemaining} ngày kết thúc mùa giải
        </p>
      </div>

      {/* Period Switcher + Week Metadata */}
      <div className="mt-4 flex flex-col items-center justify-between gap-2.5 sm:flex-row">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <Calendar className="size-3.5 text-slate-400" aria-hidden="true" />
          <span>{formatWeekStartLabel(weekStart)}</span>
          {totalParticipants > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="tabular-nums text-slate-600">{totalParticipants} học viên</span>
            </>
          )}
        </div>

        <Tabs value={period} onValueChange={(value) => onPeriodChange(value as LeaderboardPeriod)}>
          <TabsList className="h-9 rounded-xl bg-slate-100 p-1">
            {LEADERBOARD_PERIODS.map((name) => (
              <TabsTrigger
                key={name}
                value={name}
                className="cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold text-slate-600 data-active:bg-white data-active:text-[#0055dd] data-active:shadow-2xs"
              >
                {name}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
    </header>
  );
}
