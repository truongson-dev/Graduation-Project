import { Link } from 'react-router';
import { Award, BookOpenCheck, Flame, Heart, Mic, TrendingDown, TrendingUp } from 'lucide-react';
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
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* KPI 1: Tiến độ học tập */}
      <Link
        to="/courses"
        className="group flex flex-col justify-between rounded-2xl border border-[#dfdfdf] bg-white p-5 transition-[transform,border-color,box-shadow] duration-200 ease-out hover-fine:hover:-translate-y-0.5 hover-fine:hover:border-slate-300 hover-fine:hover:shadow-[0_12px_24px_-16px_rgba(15,23,42,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1447e6]"
      >
        <div className="flex items-start justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.06em] text-slate-500">
            Tiến độ học tập
          </span>
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-[#eef2fe] text-[#1447e6]">
            <BookOpenCheck className="size-4" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-4">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {overview.overall_percentage}%
            </span>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {overview.lessons_completed_total}/{overview.lessons_total} bài
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#1447e6] transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(0, overview.overall_percentage))}%` }}
            />
          </div>
        </div>
      </Link>

      {/* KPI 2: Điểm thuyết trình AI */}
      <Link
        to="/practice/setup"
        className="group flex flex-col justify-between rounded-2xl border border-[#dfdfdf] bg-white p-5 transition-[transform,border-color,box-shadow] duration-200 ease-out hover-fine:hover:-translate-y-0.5 hover-fine:hover:border-slate-300 hover-fine:hover:shadow-[0_12px_24px_-16px_rgba(15,23,42,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1447e6]"
      >
        <div className="flex items-start justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.06em] text-slate-500">
            Điểm thuyết trình AI
          </span>
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-[#e8eefd] text-[#0b2a80]">
            <Mic className="size-4" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-4">
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {hasCompletedPresentation ? presentation.average_score.toFixed(1) : '—'}
            </span>
            <span className="text-sm font-medium text-slate-400">/ 100</span>
          </div>

          <div className="mt-2.5 flex items-center gap-2 text-xs">
            {hasCompletedPresentation && delta !== null ? (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold tabular-nums ${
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
              <span className="text-slate-500 tabular-nums">
                {hasCompletedPresentation
                  ? `${presentation.completed_sessions} phiên hoàn tất · ${presentation.practice_duration_minutes} phút`
                  : 'Chưa có phiên chấm điểm'}
              </span>
            )}
          </div>
        </div>
      </Link>

      {/* KPI 3: Chuỗi giữ lửa & XP */}
      <div className="flex flex-col justify-between rounded-2xl border border-[#dfdfdf] bg-white p-5">
        <div className="flex items-start justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.06em] text-slate-500">
            Chuỗi ngày & Kinh nghiệm
          </span>
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-amber-50 text-[#b46900]">
            <Flame className="size-4" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-4">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {overview.current_streak} ngày
            </span>
            {overview.xp_multiplier > 1 && (
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 tabular-nums">
                x{overview.xp_multiplier} XP
              </span>
            )}
          </div>
          <p className="mt-2.5 text-xs text-slate-500 tabular-nums">
            Tổng {overview.total_xp.toLocaleString('vi-VN')} XP · Kỷ lục {overview.longest_streak}{' '}
            ngày
          </p>
        </div>
      </div>

      {/* KPI 4: Giải đấu & Tim */}
      <Link
        to="/achievements"
        className="group flex flex-col justify-between rounded-2xl border border-[#dfdfdf] bg-white p-5 transition-[transform,border-color,box-shadow] duration-200 ease-out hover-fine:hover:-translate-y-0.5 hover-fine:hover:border-slate-300 hover-fine:hover:shadow-[0_12px_24px_-16px_rgba(15,23,42,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1447e6]"
      >
        <div className="flex items-start justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-[0.06em] text-slate-500">
            Giải đấu {overview.tournament_tier}
          </span>
          <span className="inline-flex size-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
            <Award className="size-4" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="font-display text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {rankDisplay}
            </span>
            <div
              className="flex items-center gap-1"
              aria-label={`${overview.lives_count} trên ${overview.lives_max} tim`}
            >
              {Array.from({ length: overview.lives_max }).map((_, index) => (
                <Heart
                  key={index}
                  className={`size-3.5 ${
                    index < overview.lives_count ? 'fill-rose-500 text-rose-500' : 'text-slate-200'
                  }`}
                  aria-hidden="true"
                />
              ))}
            </div>
          </div>
          <p className="mt-2.5 text-xs text-slate-500 tabular-nums">
            Còn {overview.days_remaining} ngày kết thúc tuần · {overview.lives_count}/
            {overview.lives_max} tim
          </p>
        </div>
      </Link>
    </section>
  );
}
