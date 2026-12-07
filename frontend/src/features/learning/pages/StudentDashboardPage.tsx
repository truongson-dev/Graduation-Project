import { useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';
import { Button } from '@/components/ui/button';
import { getApiError } from '@/core/api/client';
import {
  type DashboardDays,
  useStudentDashboardQuery,
} from '../api/useStudentDashboard';
import { DashboardKpiRow } from '../components/dashboard/DashboardKpiRow';
import { LearningActivityTrendCard } from '../components/dashboard/LearningActivityTrendCard';
import { CompetencyRadarCard } from '../components/dashboard/CompetencyRadarCard';
import { CourseSectionProgressCard } from '../components/dashboard/CourseSectionProgressCard';
import { WeeklyStreakGoalsCard } from '../components/dashboard/WeeklyStreakGoalsCard';
import { RecentSessionsAndBadgesRow } from '../components/dashboard/RecentSessionsAndBadgesRow';

function DashboardSkeleton() {
  return (
    <div className="space-y-5 animate-pulse" aria-label="Đang tải bảng điều khiển">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div
            key={item}
            className="h-32 rounded-2xl border border-[#dfdfdf] bg-white p-5"
          >
            <div className="h-3.5 w-28 rounded bg-slate-200" />
            <div className="mt-5 h-8 w-24 rounded bg-slate-200" />
            <div className="mt-3 h-2 w-full rounded bg-slate-100" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="h-[390px] rounded-2xl border border-[#dfdfdf] bg-white xl:col-span-7" />
        <div className="h-[390px] rounded-2xl border border-[#dfdfdf] bg-white xl:col-span-5" />
      </div>
    </div>
  );
}

export function StudentDashboardPage() {
  const [days, setDays] = useState<DashboardDays>(14);
  const dashboardQuery = useStudentDashboardQuery(days);
  const data = dashboardQuery.data;

  return (
    <StudentPageLayout
      active="/home"
      title="Trang chủ"
      maxWidth="max-w-[1440px]"
      bgClassName="bg-[#f6f6f4]"
    >
      <div className="space-y-5">
        {dashboardQuery.isPending && !data ? (
          <DashboardSkeleton />
        ) : dashboardQuery.isError && !data ? (
          <section className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-white px-6 py-12 text-center">
            <AlertCircle className="size-8 text-rose-500" aria-hidden="true" />
            <h1 className="mt-3 font-display text-lg font-semibold text-slate-900">
              Không thể tải bảng điều khiển học tập
            </h1>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              {getApiError(dashboardQuery.error).message}
            </p>
            <Button
              type="button"
              onClick={() => dashboardQuery.refetch()}
              className="mt-5 min-h-[44px] rounded-xl bg-[#0055dd] px-5 text-xs font-semibold text-white hover:bg-[#0046b8]"
            >
              <RefreshCw className="mr-1.5 size-3.5" aria-hidden="true" />
              Thử lại
            </Button>
          </section>
        ) : data ? (
          <>
            {/* Tier 1: 4 Core KPI Cards */}
            <DashboardKpiRow
              overview={data.overview}
              presentation={data.presentation_analytics}
            />

            {/* Tier 2: Activity / AI Score Trend + 5-Pillar Competency Radar */}
            <section
              aria-label="Biểu đồ xu hướng và năng lực"
              className="grid grid-cols-1 gap-5 xl:grid-cols-12"
            >
              <div className="xl:col-span-7">
                <LearningActivityTrendCard
                  days={days}
                  onDaysChange={setDays}
                  activitySeries={data.activity_series}
                  presentationTrend={data.presentation_analytics.trend}
                  isFetching={dashboardQuery.isFetching}
                />
              </div>
              <div className="xl:col-span-5">
                <CompetencyRadarCard analytics={data.presentation_analytics} />
              </div>
            </section>

            {/* Tier 3: Course Sections Progress + Weekly Streak & Daily Goals */}
            <section
              aria-label="Lộ trình học tập và mục tiêu trong tuần"
              className="grid grid-cols-1 gap-5 xl:grid-cols-12"
            >
              <div className="xl:col-span-7">
                <CourseSectionProgressCard
                  courses={data.courses_progress}
                  nextLesson={data.overview.next_lesson}
                />
              </div>
              <div className="xl:col-span-5">
                <WeeklyStreakGoalsCard
                  thisWeek={data.this_week}
                  dailyGoals={data.daily_goals}
                  currentStreak={data.overview.current_streak}
                  longestStreak={data.overview.longest_streak}
                  today={data.today}
                />
              </div>
            </section>

            {/* Tier 4: Recent Presentation Sessions & Achievements */}
            <RecentSessionsAndBadgesRow
              recentSessions={data.presentation_analytics.recent_sessions}
              achievements={data.achievements}
              overview={data.overview}
            />
          </>
        ) : null}
      </div>
    </StudentPageLayout>
  );
}
