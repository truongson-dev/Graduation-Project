import { Calendar } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/core/utils/cn';
import { TournamentBadge } from './TournamentBadge';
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
    <header className="shrink-0 px-3 pb-4 pt-5 sm:px-6 sm:pt-6">
      <div
        className="mx-auto flex w-full max-w-[640px] flex-wrap justify-center gap-2 px-1.5 py-2"
        aria-label="Lộ trình giải đấu"
      >
        {TOURNAMENT_TIERS.slice(0, currentTierIndex + 1).map((tier, index) => {
          const isActive = index === currentTierIndex;

          return (
            <div
              key={tier.name}
              aria-current={isActive ? 'step' : undefined}
              title={tier.name}
              className={cn(
                'relative flex size-[52px] shrink-0 items-center justify-center sm:size-[58px]',
                isActive && 'scale-110 z-10',
              )}
            >
              <TournamentBadge tier={tier.name} className="h-[96%] w-[92%]" />
            </div>
          );
        })}
      </div>

      {/* Centered League Heading & Countdown */}
      <div className="mt-3 text-center">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#795017] sm:text-[32px]">
          Giải đấu {activeTier}
        </h1>
        <p className="mt-1 text-sm text-[#365e60]">
          {nextTier
            ? `Bạn sẽ được thăng hạng lên ${nextTier.name} khi lọt Top 3`
            : 'Bạn đang ở hạng giải đấu cao nhất — giữ vững Top 3 để bảo vệ danh hiệu'}
        </p>
        <p className="mt-1 text-sm font-semibold text-[#925312] tabular-nums">
          Còn {daysRemaining} ngày kết thúc mùa giải
        </p>
      </div>

      {/* Period Switcher + Week Metadata */}
      <div className="mt-4 flex flex-col items-center justify-between gap-2.5 sm:flex-row">
        <div className="flex items-center gap-2 text-xs font-medium text-[#31585a]">
          <Calendar className="size-3.5 text-[#42696a]" aria-hidden="true" />
          <span>{formatWeekStartLabel(weekStart)}</span>
          {totalParticipants > 0 && (
            <>
              <span aria-hidden="true" className="text-[#5d8283]">
                ·
              </span>
              <span className="tabular-nums text-[#31585a]">{totalParticipants} học viên</span>
            </>
          )}
        </div>

        <Tabs value={period} onValueChange={(value) => onPeriodChange(value as LeaderboardPeriod)}>
          <TabsList className="leaderboard-period-tabs h-10 rounded-full p-1">
            {LEADERBOARD_PERIODS.map((name) => (
              <TabsTrigger
                key={name}
                value={name}
                className="cursor-pointer rounded-full px-3 py-1 text-xs font-semibold text-[#245458] data-active:bg-white/90 data-active:text-[#073b3e] data-active:shadow-xs"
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
