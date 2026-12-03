import { Calendar, Check, Clock, Lock, TrendingUp, Trophy } from 'lucide-react';
import { cn } from '@/core/utils/cn';
import { formatWeekStartLabel, TOURNAMENT_TIERS } from './leaderboardData';

interface TournamentHeroProps {
  activeTier: string;
  daysRemaining: number;
  weekStart?: string | null;
}

export function TournamentHero({
  activeTier,
  daysRemaining,
  weekStart,
}: TournamentHeroProps) {
  const currentTierIndex = Math.max(
    0,
    TOURNAMENT_TIERS.findIndex((tier) => tier.name === activeTier),
  );
  const currentTier = TOURNAMENT_TIERS[currentTierIndex] ?? TOURNAMENT_TIERS[0];
  const nextTier = TOURNAMENT_TIERS[currentTierIndex + 1];

  return (
    <section className="relative overflow-hidden rounded-3xl border border-slate-200/85 bg-white shadow-[0_10px_32px_rgba(15,23,42,0.05)]">
      {/* Subtle top specular hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-blue-500/40 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(37,99,235,0.06),transparent_58%)]"
      />

      <div className="relative flex flex-col gap-6 px-5 py-6 sm:px-7 sm:py-7 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50/80 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-blue-700">
              <Trophy className="size-3.5 stroke-[1.75]" aria-hidden="true" />
              Bảng xếp hạng giải đấu
            </span>
          </div>

          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-[#142b50] sm:text-3xl">
              Giải đấu {activeTier}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">
              Tích lũy XP qua bài học lý thuyết, luyện phản xạ và thuyết trình AI để giữ vững vị
              trí trong nhóm thăng hạng.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200/80 bg-amber-50/70 px-3 py-1.5 text-amber-800 tabular-nums">
              <Clock className="size-3.5 text-amber-600 stroke-[1.75]" aria-hidden="true" />
              Còn {daysRemaining} ngày kết thúc mùa giải
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/80 px-3 py-1.5 text-slate-600">
              <Calendar className="size-3.5 text-slate-400 stroke-[1.75]" aria-hidden="true" />
              {formatWeekStartLabel(weekStart)}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-3 py-1.5 text-emerald-700">
              <TrendingUp className="size-3.5 text-emerald-600 stroke-[1.75]" aria-hidden="true" />
              Top 3 thăng hạng{nextTier ? ` lên ${nextTier.name}` : ''}
            </span>
          </div>
        </div>

        {/* Active Tier Spotlight Card */}
        <div className="flex shrink-0 items-center gap-4 self-start rounded-2xl border border-slate-200/90 bg-slate-50/75 px-4 py-3.5 lg:self-center">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-white bg-white shadow-xs">
            <span
              role="img"
              aria-label={`Huy hiệu giải đấu ${currentTier.name}`}
              className="h-14 w-14 bg-no-repeat"
              style={{
                backgroundImage: "url('/achievement-tiers.png')",
                backgroundSize: '500% 200%',
                backgroundPosition: `${currentTier.column * 25}% ${currentTier.row * 100}%`,
              }}
            />
          </div>
          <div className="min-w-[128px]">
            <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-slate-400">
              Hạng hiện tại
            </p>
            <p className="mt-0.5 text-base font-extrabold text-[#142b50]">{currentTier.name}</p>
            <p className="mt-0.5 text-xs font-semibold text-slate-500 tabular-nums">
              Bậc {currentTierIndex + 1} / {TOURNAMENT_TIERS.length}
            </p>
          </div>
        </div>
      </div>

      {/* Tier Progression Rail */}
      <div className="border-t border-slate-100 bg-slate-50/60 px-4 py-3.5 sm:px-7">
        <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.08em] text-slate-400">
          <span>Lộ trình các hạng giải đấu</span>
          <span className="tabular-nums text-slate-500">
            Đã mở khóa {currentTierIndex + 1}/{TOURNAMENT_TIERS.length}
          </span>
        </div>

        <div
          className="flex items-stretch gap-2 overflow-x-auto pb-1 pt-1"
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
                className={cn(
                  'relative flex min-w-[82px] flex-1 flex-col items-center justify-between gap-1.5 rounded-2xl border px-2.5 py-2.5 transition-all',
                  isActive &&
                    'border-blue-300 bg-white shadow-xs ring-2 ring-blue-500/15',
                  isUnlocked && 'border-slate-200/80 bg-white/80',
                  isLocked && 'border-transparent bg-slate-100/65 opacity-55',
                )}
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-[10px] font-bold tabular-nums text-slate-400">
                    {index + 1}
                  </span>
                  {isUnlocked && (
                    <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                      <Check className="size-2.5 stroke-[2.5]" aria-hidden="true" />
                    </span>
                  )}
                  {isActive && (
                    <span className="rounded-full bg-blue-600 px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white">
                      Hiện tại
                    </span>
                  )}
                  {isLocked && (
                    <Lock className="size-3 text-slate-400 stroke-[1.75]" aria-hidden="true" />
                  )}
                </div>

                <div
                  aria-hidden="true"
                  className={cn(
                    'bg-no-repeat transition-transform duration-200',
                    isActive ? 'h-11 w-11 scale-105' : 'h-9 w-9',
                    isLocked && 'grayscale-[45%]',
                  )}
                  style={{
                    backgroundImage: "url('/achievement-tiers.png')",
                    backgroundSize: '500% 200%',
                    backgroundPosition: `${tier.column * 25}% ${tier.row * 100}%`,
                  }}
                />

                <span
                  className={cn(
                    'text-center text-[11px] leading-tight',
                    isActive && 'font-extrabold text-[#142b50]',
                    isUnlocked && 'font-semibold text-slate-700',
                    isLocked && 'font-medium text-slate-500',
                  )}
                >
                  {tier.name}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
