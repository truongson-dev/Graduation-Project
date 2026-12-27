import { ArrowRight, BookOpen, CheckCircle2, Mic, Star, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { Progress } from '@/components/ui/progress';
import type {
  StudentDashboardDailyGoal,
  StudentDashboardNextLesson,
} from '../../api/useStudentDashboard';

interface DailyMissionsCardProps {
  dailyGoals: StudentDashboardDailyGoal[];
  nextLesson: StudentDashboardNextLesson | null;
  today: string;
}

const GOAL_META: Record<
  string,
  {
    icon: LucideIcon;
    label: string;
    tone: string;
  }
> = {
  xp_today: { icon: Star, label: 'Kinh nghiệm', tone: 'text-amber-600' },
  lesson_today: {
    icon: BookOpen,
    label: 'Bài học',
    tone: 'text-brand-700',
  },
  presentation_today: {
    icon: Mic,
    label: 'Thuyết trình AI',
    tone: 'text-brand-700',
  },
};

function dateLabel(date: string) {
  const [, month, day] = date.split('-');
  return `${day}/${month}`;
}

function MissionRow({
  goal,
  nextLesson,
}: {
  goal: StudentDashboardDailyGoal;
  nextLesson: StudentDashboardNextLesson | null;
}) {
  const meta = GOAL_META[goal.id];
  const GoalIcon = meta?.icon ?? BookOpen;
  const pct = goal.target > 0 ? Math.max(0, Math.min(100, (goal.current / goal.target) * 100)) : 0;
  const learningPath = nextLesson
    ? `/courses/${nextLesson.course_slug}/learn/lesson?lesson=${nextLesson.lesson_id}`
    : '/courses';
  const destination =
    goal.id === 'presentation_today' ? '/practice/setup/presentation' : learningPath;

  return (
    <li className="@container flex flex-1 flex-col justify-center rounded-2xl border border-white/85 bg-white/90 px-3.5 py-3 shadow-xs sm:px-4">
      <div className="flex flex-wrap items-center gap-2.5 @min-[280px]:flex-nowrap">
        <div className="flex min-w-0 basis-full items-center gap-2.5 @min-[280px]:flex-1 @min-[280px]:basis-auto">
          <span
            className={`grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 ${meta?.tone ?? 'text-brand-700'}`}
          >
            <GoalIcon className="size-5" aria-hidden="true" strokeWidth={1.8} />
          </span>
          <div className="min-w-0 flex-1">
            {meta && <p className="text-[11px] font-medium text-brand-700">{meta.label}</p>}
            <h3 className="text-sm font-semibold leading-snug text-slate-800">{goal.title}</h3>
          </div>
        </div>
        {goal.completed ? (
          <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-50 px-2.5 py-2 text-xs font-semibold text-brand-800">
            <CheckCircle2 className="size-3.5" aria-hidden="true" />
            <span className="hidden min-[375px]:inline">Đã thực hiện</span>
            <span className="min-[375px]:hidden">Đã làm</span>
          </span>
        ) : (
          <Link
            to={destination}
            aria-label={`Bắt đầu: ${goal.title}`}
            className="ml-auto inline-flex min-h-11 shrink-0 items-center justify-center gap-1 rounded-full bg-primary px-3 text-xs font-semibold text-primary-foreground transition-colors hover-fine:hover:bg-primary-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 sm:px-4"
          >
            Bắt đầu <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
      <div className="mt-2.5 flex items-center gap-2">
        <Progress
          value={pct}
          aria-label={goal.title}
          className="min-w-0 flex-1"
          trackClassName="h-2.5"
        />
        <span className="shrink-0 text-xs font-semibold tabular-nums text-slate-600">
          {goal.current}/{goal.target} {goal.unit}
        </span>
      </div>
    </li>
  );
}

export function DailyMissionsCard({ dailyGoals, nextLesson, today }: DailyMissionsCardProps) {
  const completedToday = dailyGoals.filter((goal) => goal.completed).length;
  const allDone = dailyGoals.length > 0 && completedToday === dailyGoals.length;

  return (
    <section
      aria-label="Nhiệm vụ hằng ngày"
      className="flex h-full min-w-0 flex-col overflow-hidden rounded-[20px] border border-[#ccecea] bg-[linear-gradient(150deg,#d9f5ee_0%,#ecf9f7_52%,#f5fbfa_100%)] p-4 shadow-sm sm:p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-base font-bold text-[#273b3d] sm:text-lg">
          Nhiệm vụ hằng ngày
        </h2>
        {dailyGoals.length > 0 && (
          <span className="shrink-0 rounded-full border border-white/75 bg-white/65 px-2.5 py-1.5 text-xs font-semibold text-brand-800 tabular-nums">
            {completedToday}/{dailyGoals.length} hoàn thành
          </span>
        )}
      </div>

      {dailyGoals.length === 0 ? (
        <p className="grid min-h-48 place-items-center text-center text-sm text-brand-800">
          Chưa có nhiệm vụ hôm nay.
        </p>
      ) : (
        <div
          role="group"
          aria-label="Nhiệm vụ hôm nay"
          className="mt-3 flex min-w-0 flex-1 flex-col gap-2 rounded-2xl border border-white/85 bg-white/45 p-2.5 shadow-xs backdrop-blur-sm"
        >
          <div className="flex items-center justify-between gap-2 px-1">
            <h3 className="text-sm font-semibold text-brand-900">Hôm nay {dateLabel(today)}</h3>
            <span
              className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold ${allDone ? 'border-brand-200 bg-brand-50/90 text-brand-800' : 'border-amber-200 bg-amber-50 text-amber-800'}`}
            >
              {allDone ? 'Đã làm' : 'Đang làm'}
            </span>
          </div>
          <ul className="flex flex-1 flex-col gap-2">
            {dailyGoals.map((goal) => (
              <MissionRow key={goal.id} goal={goal} nextLesson={nextLesson} />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
