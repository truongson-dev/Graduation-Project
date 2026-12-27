import React from 'react';
import { Link } from 'react-router';
import { AppIcon as Icon } from '@/components/layout/AppIcon';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/core/utils/cn';
import { useGamificationQuery } from '../api/useGamification';
import { CURRENT_TOURNAMENT } from '@/features/community/api/tournament';
import { TournamentBadge } from '@/features/community/components/leaderboard/TournamentBadge';
import { GamificationMetricsBar } from './GamificationMetricsBar';

function getTournamentRankHint(rank: number | null): string {
  if (rank === null) {
    return 'Hoàn thành bài học để ghi danh bảng tuần';
  }
  if (rank <= 3) {
    return 'Đang giữ vị trí trong nhóm thăng hạng!';
  }
  return `Cần vượt ${rank - 3} bậc để vào Top 3`;
}

export const GamificationSidebar: React.FC<{ stretch?: boolean }> = ({ stretch = false }) => {
  const { data: gamification } = useGamificationQuery();

  const livesCount = gamification?.lives_count ?? 5;
  const livesMax = gamification?.lives_max ?? 5;
  const activeTier = gamification?.tournament_tier || CURRENT_TOURNAMENT.tier;
  const tournamentRank = gamification?.tournament_rank ?? null;
  const daysRemaining = gamification?.days_remaining;
  const rankHint = getTournamentRankHint(tournamentRank);

  return (
    <aside className={cn('flex min-w-0 flex-col gap-4', !stretch && 'xl:sticky xl:top-[88px]')}>
      {/* Top 3 Quick Badges: Streak, XP, Lives */}
      <GamificationMetricsBar
        currentStreak={gamification?.current_streak ?? 0}
        longestStreak={gamification?.longest_streak ?? 0}
        totalXp={gamification?.total_xp ?? 0}
        xpMultiplier={gamification?.xp_multiplier ?? 1}
        livesCount={livesCount}
        livesMax={livesMax}
        livesRefillAt={gamification?.lives_refill_at}
      />

      <div
        className={cn(
          'grid gap-4 md:grid-cols-2 xl:grid-cols-1',
          stretch && 'xl:flex-1 xl:grid-rows-[auto_1fr]',
        )}
      >
        {/* Tournament Card */}
        <section className="min-h-[150px] rounded-[20px] border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-slate-700">Giải đấu {activeTier}</h2>
            <Link
              to="/achievements"
              className="relative -my-2 inline-flex min-h-[44px] items-center px-1 text-xs font-extrabold text-sky-600 hover-fine:hover:text-sky-800"
            >
              XEM GIẢI ĐẤU
            </Link>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <TournamentBadge tier={activeTier} className="h-14 w-14" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-slate-700 tabular-nums">
                {tournamentRank !== null ? `Vị trí hạng: #${tournamentRank}` : 'Chưa xếp hạng tuần'}
              </p>
              <p className="mt-1 text-pretty text-xs text-slate-500">{rankHint}</p>
              {daysRemaining !== undefined && (
                <p className="mt-1 text-xs font-semibold text-amber-700 tabular-nums">
                  Còn {daysRemaining} ngày kết thúc tuần
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Daily Quests */}
        <section className="flex flex-col rounded-[20px] border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-slate-700">Nhiệm vụ hằng ngày</h2>
            <button
              type="button"
              className="relative -my-2 inline-flex min-h-[44px] items-center px-1 text-xs font-extrabold text-sky-600 hover-fine:hover:text-sky-800"
            >
              XEM TẤT CẢ
            </button>
          </div>
          <div className={cn('mt-4 flex flex-col gap-5', stretch && 'xl:flex-1 xl:justify-evenly')}>
            {[
              {
                icon: 'stars',
                title: 'Kiếm 20 KN hôm nay',
                value: Math.min(20, (gamification?.total_xp ?? 0) % 50),
                total: 20,
                tone: 'text-amber-500',
              },
              {
                icon: 'book',
                title: 'Hoàn thành ít nhất 1 bài học',
                value: (gamification?.current_streak ?? 0) > 0 ? 1 : 0,
                total: 1,
                tone: 'text-brand-600',
              },
              {
                icon: 'mic',
                title: 'Thực hành kỹ năng nói & viết',
                value: 1,
                total: 2,
                tone: 'text-brand-600',
              },
            ].map((task) => (
              <div key={task.title} className="flex items-center gap-3">
                <Icon name={task.icon} className={`shrink-0 text-2xl ${task.tone}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold leading-snug text-slate-700">{task.title}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <Progress
                      value={Math.min(100, (task.value / task.total) * 100)}
                      aria-label={task.title}
                      className="flex-1"
                      trackClassName="h-2.5"
                    />
                    <span className="shrink-0 text-xs font-bold text-slate-500 tabular-nums">
                      {task.value}/{task.total}
                    </span>
                  </div>
                </div>
                <Icon
                  name={task.value >= task.total ? 'check_circle' : 'workspace_premium'}
                  className={`shrink-0 text-xl ${task.value >= task.total ? 'text-brand-600' : 'text-amber-600'}`}
                />
              </div>
            ))}
          </div>
        </section>
      </div>
    </aside>
  );
};
