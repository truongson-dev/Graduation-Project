import { Link } from 'react-router';
import { BookOpenCheck, MessageSquareText, Mic, Users } from 'lucide-react';
import type { AdminDashboardData } from '../../api/adminDashboard';

interface AdminDashboardKpiRowProps {
  data: AdminDashboardData;
}

export function AdminDashboardKpiRow({ data }: AdminDashboardKpiRowProps) {
  const activeRatio =
    data.users.total > 0
      ? Math.min(100, Math.round((data.users.active_today / data.users.total) * 100))
      : 0;
  const totalSessionsInRange = data.activity.reduce((sum, point) => sum + point.sessions, 0);
  const hasScores = data.presentations.completed > 0 || data.ai.average_score > 0;
  const communityInteractions = data.community.total_posts + data.community.total_replies;

  return (
    <section
      aria-label="Chỉ số tổng quan hệ thống"
      className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"
    >
      {/* KPI 1: Tổng sinh viên */}
      <Link
        to="/admin/users"
        className="group flex flex-col justify-between min-w-0 rounded-2xl border border-line bg-card p-3 sm:p-5 transition-[transform,border-color,box-shadow] duration-200 ease-out hover-fine:hover:-translate-y-0.5 hover-fine:hover:border-slate-300 hover-fine:hover:shadow-[0_12px_24px_-16px_rgba(15,23,42,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-xs font-semibold leading-snug text-slate-600 sm:uppercase sm:tracking-wide">
            Tổng sinh viên
          </span>
          <span className="inline-flex size-7 shrink-0 items-center sm:size-8 justify-center rounded-lg bg-brand-50 text-brand-600">
            <Users className="size-4" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-3 sm:mt-4">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="font-display text-2xl font-semibold sm:text-3xl tracking-tight text-slate-900 tabular-nums">
              {data.users.total.toLocaleString('vi-VN')}
            </span>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {data.users.active_today.toLocaleString('vi-VN')} hoạt động hôm nay
            </span>
          </div>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${activeRatio}%` }}
            />
          </div>
        </div>
      </Link>

      {/* KPI 2: Điểm thuyết trình AI */}
      <Link
        to="/admin/presentations"
        className="group flex flex-col justify-between min-w-0 rounded-2xl border border-line bg-card p-3 sm:p-5 transition-[transform,border-color,box-shadow] duration-200 ease-out hover-fine:hover:-translate-y-0.5 hover-fine:hover:border-slate-300 hover-fine:hover:shadow-[0_12px_24px_-16px_rgba(15,23,42,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-xs font-semibold leading-snug text-slate-600 sm:uppercase sm:tracking-wide">
            Điểm thuyết trình AI
          </span>
          <span className="inline-flex size-7 shrink-0 items-center sm:size-8 justify-center rounded-lg bg-secondary text-brand-800">
            <Mic className="size-4" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-3 sm:mt-4">
          <div className="flex flex-wrap items-baseline gap-1.5">
            <span className="font-display text-2xl font-semibold sm:text-3xl tracking-tight text-slate-900 tabular-nums">
              {hasScores ? data.ai.average_score.toFixed(1) : '—'}
            </span>
            <span className="text-sm font-medium text-slate-400">/ 100</span>
          </div>
          <p className="mt-2.5 text-xs text-slate-500 tabular-nums">
            {data.presentations.completed.toLocaleString('vi-VN')}/
            {data.presentations.total.toLocaleString('vi-VN')} phiên hoàn tất
          </p>
        </div>
      </Link>

      {/* KPI 3: Bài học hoạt động */}
      <Link
        to="/admin/lessons"
        className="group flex flex-col justify-between min-w-0 rounded-2xl border border-line bg-card p-3 sm:p-5 transition-[transform,border-color,box-shadow] duration-200 ease-out hover-fine:hover:-translate-y-0.5 hover-fine:hover:border-slate-300 hover-fine:hover:shadow-[0_12px_24px_-16px_rgba(15,23,42,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-xs font-semibold leading-snug text-slate-600 sm:uppercase sm:tracking-wide">
            Bài học hoạt động
          </span>
          <span className="inline-flex size-7 shrink-0 items-center sm:size-8 justify-center rounded-lg bg-amber-50 text-[#b46900]">
            <BookOpenCheck className="size-4" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-3 sm:mt-4">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="font-display text-2xl font-semibold sm:text-3xl tracking-tight text-slate-900 tabular-nums">
              {data.exercises.active.toLocaleString('vi-VN')}
            </span>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              / {data.exercises.total.toLocaleString('vi-VN')} bài học
            </span>
          </div>
          <p className="mt-2.5 text-xs text-slate-500 tabular-nums">
            {totalSessionsInRange.toLocaleString('vi-VN')} phiên luyện tập ({data.days} ngày)
          </p>
        </div>
      </Link>

      {/* KPI 4: Cộng đồng học tập */}
      <Link
        to="/community"
        className="group flex flex-col justify-between min-w-0 rounded-2xl border border-line bg-card p-3 sm:p-5 transition-[transform,border-color,box-shadow] duration-200 ease-out hover-fine:hover:-translate-y-0.5 hover-fine:hover:border-slate-300 hover-fine:hover:shadow-[0_12px_24px_-16px_rgba(15,23,42,0.12)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
      >
        <div className="flex items-start justify-between gap-2">
          <span className="text-xs font-semibold leading-snug text-slate-600 sm:uppercase sm:tracking-wide">
            Cộng đồng học tập
          </span>
          <span className="inline-flex size-7 shrink-0 items-center sm:size-8 justify-center rounded-lg bg-violet-50 text-violet-700">
            <MessageSquareText className="size-4" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-3 sm:mt-4">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span className="font-display text-2xl font-semibold sm:text-3xl tracking-tight text-slate-900 tabular-nums">
              {communityInteractions.toLocaleString('vi-VN')}
            </span>
            <span className="text-xs font-medium text-slate-500 tabular-nums">
              bài viết &amp; phản hồi
            </span>
          </div>
          <p className="mt-2.5 text-xs text-slate-500 tabular-nums">
            {data.community.posts_today > 0
              ? `+${data.community.posts_today} bài mới hôm nay · ${data.community.total_likes.toLocaleString('vi-VN')} lượt thích`
              : `${data.community.active_authors} tác giả · ${data.community.total_likes.toLocaleString('vi-VN')} lượt thích`}
          </p>
        </div>
      </Link>
    </section>
  );
}
