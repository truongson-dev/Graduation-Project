import { AlertCircle, ArrowRight, RefreshCw } from 'lucide-react';
import { Link } from 'react-router';
import { useMe } from '@/features/auth/api/auth';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';
import { Button } from '@/components/ui/button';
import { getApiError } from '@/core/api/client';
import { type StudentDashboardData, useStudentDashboardQuery } from '../api/useStudentDashboard';
import { DashboardKpiRow } from '../components/dashboard/DashboardKpiRow';
import { DailyMissionsCard } from '../components/dashboard/DailyMissionsCard';
import { MonthlyStreakCalendar } from '../components/dashboard/MonthlyStreakCalendar';

function DashboardHero({ data }: { data?: StudentDashboardData }) {
  const { data: user } = useMe();
  const firstName = user?.name?.trim().split(/\s+/).slice(-1)[0];
  const nextLesson = data?.overview.next_lesson;
  const week = data?.this_week ?? [];
  const activeDays = week.filter((day) => day.completed).length;
  const maxXp = Math.max(1, ...week.map((day) => day.xp));

  return (
    <section className="@container relative isolate overflow-hidden rounded-2xl bg-brand-50 text-brand-950">
      <img
        src="/dashboard-soft-skills.webp"
        alt="Sinh viên DNC luyện thuyết trình và trao đổi nhóm trong lớp học"
        width={2172}
        height={724}
        fetchPriority="high"
        className="block h-auto w-full @min-[900px]:absolute @min-[900px]:inset-0 @min-[900px]:-z-10 @min-[900px]:h-full @min-[900px]:object-contain @min-[900px]:object-right"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 hidden [background:linear-gradient(90deg,var(--color-brand-50)_0%,var(--color-brand-50)_27%,color-mix(in_srgb,var(--color-brand-50)_80%,transparent)_36%,transparent_59%)] @min-[900px]:block"
      />

      <div className="relative flex flex-col justify-between gap-5 p-5 sm:p-7 @min-[600px]:flex-row @min-[600px]:items-end @min-[900px]:min-h-[340px] @min-[900px]:gap-8 @min-[900px]:p-8">
        <div className="min-w-0 max-w-[460px] @min-[900px]:self-center">
          <h1 className="font-display text-[clamp(1.7rem,2.6vw,2.4rem)] leading-[1.15] font-semibold tracking-tight text-brand-950">
            <span className="block">Chào {firstName || 'bạn'},</span>{' '}
            <span className="mt-2 block text-[clamp(1.05rem,1.7vw,1.5rem)] leading-tight font-medium @min-[900px]:whitespace-nowrap">
              Chúc bạn ngày mới tốt lành!
            </span>
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-brand-800 @min-[900px]:whitespace-nowrap">
            Tiếp tục bài học và thực hành thuyết trình mỗi ngày.
          </p>
          <Link
            to={
              nextLesson
                ? `/courses/${nextLesson.course_slug}/learn/lesson?lesson=${nextLesson.lesson_id}`
                : '/courses'
            }
            className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            {nextLesson ? 'Tiếp tục học' : 'Khám phá khóa học'}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        {data && week.length > 0 && (
          <div className="w-full max-w-[236px] shrink-0 rounded-2xl border border-white/65 bg-white/35 p-3.5 text-brand-950 shadow-sm backdrop-blur-sm @min-[700px]:w-[220px]">
            <h2 className="text-sm font-semibold">Hoạt động tuần này</h2>
            <p className="mt-1 text-xs text-brand-800">
              {activeDays}/{week.length} ngày rèn luyện
            </p>
            <div
              className="mt-3 flex items-end gap-2"
              aria-label="Điểm kinh nghiệm theo từng ngày trong tuần"
            >
              {week.map((day) => (
                <div
                  key={day.date}
                  className="flex min-w-0 flex-1 flex-col items-center gap-1.5"
                  title={`${day.day}: ${day.xp} XP`}
                >
                  <div className="flex h-9 w-full max-w-5 items-end overflow-hidden rounded-full bg-[#d4faf3]/80">
                    <span
                      className={`w-full rounded-full ${day.completed || day.xp > 0 ? 'bg-[#0acfc0]' : 'bg-[#80e9df]'}`}
                      style={{
                        height: `${day.xp > 0 ? Math.max(12, (day.xp / maxXp) * 100) : 9}%`,
                      }}
                    />
                  </div>
                  <span className="text-[10px] font-medium text-brand-800">{day.day}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-5 animate-pulse" aria-label="Đang tải bảng điều khiển">
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-32 rounded-2xl border border-line bg-card p-3 sm:p-5">
            <div className="h-3.5 w-full max-w-28 rounded bg-slate-200" />
            <div className="mt-5 h-8 w-24 rounded bg-slate-200" />
            <div className="mt-3 h-2 w-full rounded bg-slate-100" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="h-[390px] rounded-2xl border border-line bg-white xl:col-span-7" />
        <div className="h-[390px] rounded-2xl border border-line bg-white xl:col-span-5" />
      </div>
    </div>
  );
}

export function StudentDashboardPage() {
  const dashboardQuery = useStudentDashboardQuery(14);
  const data = dashboardQuery.data;

  return (
    <StudentPageLayout
      active="/home"
      title="Trang chủ"
      maxWidth="max-w-[1440px]"
      bgClassName="bg-[#f8fafc]"
      desktopHeader={false}
    >
      <div className="student-dashboard space-y-5">
        <DashboardHero data={data} />
        {dashboardQuery.isPending && !data ? (
          <DashboardSkeleton />
        ) : dashboardQuery.isError && !data ? (
          <section className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-white px-6 py-12 text-center">
            <AlertCircle className="size-8 text-rose-500" aria-hidden="true" />
            <h2 className="mt-3 font-display text-lg font-semibold text-slate-900">
              Không thể tải bảng điều khiển học tập
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              {getApiError(dashboardQuery.error).message}
            </p>
            <Button
              type="button"
              onClick={() => dashboardQuery.refetch()}
              className="mt-5 min-h-[44px] rounded-xl bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary-2"
            >
              <RefreshCw className="mr-1.5 size-3.5" aria-hidden="true" />
              Thử lại
            </Button>
          </section>
        ) : data ? (
          <>
            {/* Tier 1: 4 Core KPI Cards */}
            <DashboardKpiRow overview={data.overview} presentation={data.presentation_analytics} />

            {/* Daily missions and learning calendar */}
            <section
              aria-label="Nhiệm vụ và lịch học"
              className="grid grid-cols-1 gap-5 xl:grid-cols-12"
            >
              <div className="xl:col-span-7">
                <DailyMissionsCard
                  dailyGoals={data.daily_goals}
                  nextLesson={data.overview.next_lesson}
                  today={data.today}
                />
              </div>
              <div className="xl:col-span-5">
                <MonthlyStreakCalendar
                  currentStreak={data.overview.current_streak}
                  longestStreak={data.overview.longest_streak}
                  today={data.today}
                />
              </div>
            </section>
          </>
        ) : null}
      </div>
    </StudentPageLayout>
  );
}
