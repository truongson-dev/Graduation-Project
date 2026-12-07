import { Link } from 'react-router';
import { AppIcon as Icon } from '@/components/layout/AppIcon';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/core/utils/cn';
import type {
  StudentDashboardDailyGoal,
  StudentDashboardWeekDay,
} from '../../api/useStudentDashboard';
import { StreakCardBody } from '../StreakMetricPopover';

interface WeeklyStreakGoalsCardProps {
  thisWeek: StudentDashboardWeekDay[];
  dailyGoals: StudentDashboardDailyGoal[];
  currentStreak: number;
  longestStreak?: number;
  today: string;
}

const GOAL_ICON_META: Record<string, { icon: string; tone: string }> = {
  xp_today: { icon: 'bolt', tone: 'text-amber-500' },
  lesson_today: { icon: 'task_alt', tone: 'text-emerald-500' },
  presentation_today: { icon: 'mic', tone: 'text-sky-500' },
};

export function WeeklyStreakGoalsCard({
  thisWeek,
  dailyGoals,
  currentStreak,
  longestStreak = 0,
  today,
}: WeeklyStreakGoalsCardProps) {
  const isActive = currentStreak > 0;
  const todayIdx = thisWeek.findIndex((day) => day.date === today);

  return (
    <div className="flex h-full flex-col gap-5">
      {/* Card 1: Streak Card (synced with StreakMetricPopover) */}
      <section
        aria-label="Chuỗi học tập"
        className={cn(
          'rounded-[22px] border p-5 shadow-sm',
          isActive
            ? 'border-orange-200 bg-[linear-gradient(165deg,#fff7ed_0%,#ffffff_55%)] text-slate-800'
            : 'border-slate-200 bg-white text-slate-800',
        )}
      >
        <StreakCardBody
          currentStreak={currentStreak}
          longestStreak={longestStreak}
          weekDays={thisWeek}
          todayIndex={todayIdx >= 0 ? todayIdx : undefined}
        />
      </section>

      {/* Card 2: Daily Quests (synced with GamificationSidebar) */}
      <section
        aria-label="Nhiệm vụ hằng ngày"
        className="flex flex-1 flex-col justify-between rounded-[20px] border border-slate-200 bg-white p-5 shadow-sm"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-slate-700">Nhiệm vụ hằng ngày</h2>
          <Link
            to="/courses"
            className="relative -my-2 inline-flex min-h-[44px] items-center px-1 text-[10px] font-extrabold text-sky-600 hover-fine:hover:text-sky-800"
          >
            XEM TẤT CẢ
          </Link>
        </div>

        <div className="mt-4 space-y-5">
          {dailyGoals.map((goal) => {
            const meta = GOAL_ICON_META[goal.id] ?? {
              icon: 'task_alt',
              tone: 'text-emerald-500',
            };
            const pct =
              goal.target > 0
                ? Math.min(100, Math.round((goal.current / goal.target) * 100))
                : 0;

            return (
              <div key={goal.id} className="flex items-center gap-3">
                <Icon name={meta.icon} className={`shrink-0 text-2xl ${meta.tone}`} />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold leading-snug text-slate-700">{goal.title}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <Progress value={pct} className="h-2.5 flex-1" />
                    <span className="shrink-0 text-[10px] font-bold text-slate-500 tabular-nums">
                      {goal.current}/{goal.target}
                    </span>
                  </div>
                </div>
                <Icon name="redeem" className="shrink-0 text-xl text-amber-600" />
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
