import { Link } from 'react-router';
import { BookOpen, Mic, TrendingDown, TrendingUp } from 'lucide-react';
import { GoldTrophyIcon, StreakFlameIcon } from '@/components/layout/AppIcon';
import type {
  StudentDashboardOverview,
  StudentDashboardPresentationAnalytics,
} from '../../api/useStudentDashboard';

interface DashboardKpiRowProps {
  overview: StudentDashboardOverview;
  presentation: StudentDashboardPresentationAnalytics;
}

export function DashboardKpiRow({ overview, presentation }: DashboardKpiRowProps) {
  const hasCompletedPresentation = presentation.completed_sessions > 0;
  const delta = presentation.score_delta;
  const rankDisplay =
    overview.tournament_rank > 0 ? `#${overview.tournament_rank}` : 'Chưa xếp hạng';

  return (
    <section
      aria-label="Chỉ số tổng quan học tập"
      className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"
    >
      {/* KPI 1: Tiến độ học tập */}
      <Link
        to="/courses"
        className="group dashboard-glass-metric dashboard-glass-metric--learning flex min-w-0 flex-col justify-between p-3 sm:p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-xs font-semibold leading-snug text-[var(--metric-muted)] sm:uppercase sm:tracking-wide">
            Tiến độ học tập
          </span>
          <span className="dashboard-metric-icon inline-flex size-7 shrink-0 items-center justify-center rounded-lg sm:size-8">
            <BookOpen className="size-4" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-3 sm:mt-4">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="font-display text-2xl font-semibold sm:text-3xl tracking-tight text-[var(--metric-ink)] tabular-nums">
              {overview.overall_percentage}%
            </span>
            <span className="text-xs font-medium text-[var(--metric-muted)] tabular-nums">
              {overview.lessons_completed_total}/{overview.lessons_total} bài
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-white/55">
            <div
              className="h-full rounded-full bg-[var(--metric-accent)] transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, overview.overall_percentage))}%` }}
            />
          </div>
        </div>
      </Link>

      {/* KPI 2: Điểm thuyết trình AI */}
      <Link
        to="/practice/setup"
        className="group dashboard-glass-metric dashboard-glass-metric--presentation flex min-w-0 flex-col justify-between p-3 sm:p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-xs font-semibold leading-snug text-[var(--metric-muted)] sm:uppercase sm:tracking-wide">
            Điểm thuyết trình AI
          </span>
          <span className="dashboard-metric-icon inline-flex size-7 shrink-0 items-center justify-center rounded-lg sm:size-8">
            <Mic className="size-4" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-3 sm:mt-4">
          <div className="flex flex-wrap items-baseline gap-1.5">
            <span className="font-display text-2xl font-semibold sm:text-3xl tracking-tight text-[var(--metric-ink)] tabular-nums">
              {hasCompletedPresentation ? presentation.average_score.toFixed(1) : '—'}
            </span>
            <span className="text-sm font-medium text-[var(--metric-muted)]">/ 100</span>
          </div>

          <div className="mt-2.5 flex items-center gap-2 text-xs">
            {hasCompletedPresentation && delta !== null ? (
              <span
                className={`inline-flex flex-wrap items-center gap-1 rounded-full px-2 py-0.5 font-semibold tabular-nums ${
                  delta >= 0 ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                }`}
              >
                {delta >= 0 ? (
                  <TrendingUp className="size-3" aria-hidden="true" />
                ) : (
                  <TrendingDown className="size-3" aria-hidden="true" />
                )}
                {delta >= 0 ? `+${delta}` : delta} so với phiên trước
              </span>
            ) : (
              <span className="text-[var(--metric-muted)] tabular-nums">
                {hasCompletedPresentation
                  ? `${presentation.completed_sessions} phiên hoàn tất · ${presentation.practice_duration_minutes} phút`
                  : 'Chưa có phiên chấm điểm'}
              </span>
            )}
          </div>
        </div>
      </Link>

      {/* KPI 3: Chuỗi giữ lửa & XP */}
      <div className="dashboard-glass-metric dashboard-glass-metric--streak flex min-w-0 flex-col justify-between p-3 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <span className="text-xs font-semibold leading-snug text-[var(--metric-muted)] sm:uppercase sm:tracking-wide">
            Chuỗi ngày & Kinh nghiệm
          </span>
        </div>

        <div className="mt-3 sm:mt-4">
          <div className="flex items-center justify-between gap-1">
            <div className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="font-display text-2xl font-semibold sm:text-3xl tracking-tight text-[var(--metric-ink)] tabular-nums">
                {overview.current_streak} ngày
              </span>
              {overview.xp_multiplier > 1 && (
                <span className="rounded-full bg-white/55 px-2 py-0.5 text-xs font-bold text-[var(--metric-accent)] tabular-nums">
                  x{overview.xp_multiplier} XP
                </span>
              )}
            </div>
            <StreakFlameIcon
              active={overview.current_streak > 0}
              className="h-10 w-9 shrink-0 sm:h-12 sm:w-11"
            />
          </div>
          <p className="mt-2.5 text-xs text-[var(--metric-muted)] tabular-nums">
            Tổng {overview.total_xp.toLocaleString('vi-VN')} XP · Kỷ lục {overview.longest_streak}{' '}
            ngày
          </p>
        </div>
      </div>

      {/* KPI 4: Giải đấu & Năng lượng */}
      <Link
        to="/achievements"
        className="group dashboard-glass-metric dashboard-glass-metric--tournament flex min-w-0 flex-col justify-between p-3 sm:p-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-xs font-semibold leading-snug text-[var(--metric-muted)] sm:uppercase sm:tracking-wide">
            Giải đấu {overview.tournament_tier}
          </span>
        </div>

        <div className="mt-3 sm:mt-4">
          <div className="flex items-center justify-between gap-1">
            <span className="font-display text-2xl font-semibold sm:text-3xl tracking-tight text-[var(--metric-ink)] tabular-nums">
              {rankDisplay}
            </span>
            <GoldTrophyIcon className="h-10 w-10 shrink-0 sm:h-12 sm:w-12" />
          </div>
          <p className="mt-2.5 text-xs text-[var(--metric-muted)] tabular-nums">
            Còn {overview.days_remaining} ngày kết thúc tuần · {overview.lives_count}/
            {overview.lives_max} năng lượng
          </p>
        </div>
      </Link>
    </section>
  );
}
