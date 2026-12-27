import { useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getApiError } from '@/core/api/client';
import { type AdminDashboardDays, useAdminDashboard } from '../api/adminDashboard';
import { AdminShell } from '../components/AdminShell';
import { AdminDashboardKpiRow } from '../components/dashboard/AdminDashboardKpiRow';
import { AdminActivityTrendCard } from '../components/dashboard/AdminActivityTrendCard';
import { AdminAiCompetencyCard } from '../components/dashboard/AdminAiCompetencyCard';
import { AdminRecentSessionsAndActivityRow } from '../components/dashboard/AdminRecentSessionsAndActivityRow';

function AdminDashboardSkeleton() {
  return (
    <div className="space-y-5 animate-pulse" aria-label="Đang tải bảng điều khiển quản trị">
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

export function AdminDashboardPage() {
  const [days, setDays] = useState<AdminDashboardDays>(7);
  const dashboard = useAdminDashboard(days);
  const data = dashboard.data;

  return (
    <AdminShell title="Tổng quan">
      <div className="space-y-5">
        {dashboard.isPending && !data ? (
          <AdminDashboardSkeleton />
        ) : dashboard.isError && !data ? (
          <section className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-white px-6 py-12 text-center">
            <AlertCircle className="size-8 text-rose-500" aria-hidden="true" />
            <h2 className="mt-3 font-display text-lg font-semibold text-slate-900">
              Không thể tải bảng điều khiển quản trị
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              {getApiError(dashboard.error).message}
            </p>
            <Button
              type="button"
              onClick={() => dashboard.refetch()}
              className="mt-5 min-h-[44px] rounded-xl bg-primary px-5 text-xs font-semibold text-primary-foreground hover:bg-primary-2"
            >
              <RefreshCw className="mr-1.5 size-3.5" aria-hidden="true" />
              Thử lại
            </Button>
          </section>
        ) : data ? (
          <>
            {/* Tier 1: 4 Core KPI Cards */}
            <AdminDashboardKpiRow data={data} />

            {/* Tier 2: System Activity Trend + AI Quality Horizontal Bar Chart */}
            <section
              aria-label="Biểu đồ hoạt động và chất lượng AI"
              className="grid grid-cols-1 gap-5 xl:grid-cols-12"
            >
              <div className="xl:col-span-7">
                <AdminActivityTrendCard
                  days={days}
                  onDaysChange={setDays}
                  activity={data.activity}
                  isFetching={dashboard.isFetching}
                />
              </div>
              <div className="xl:col-span-5">
                <AdminAiCompetencyCard
                  ai={data.ai}
                  completedSessions={data.presentations.completed}
                />
              </div>
            </section>

            {/* Tier 3: Recent Presentations & Community Analytics */}
            <AdminRecentSessionsAndActivityRow data={data} />
          </>
        ) : null}
      </div>
    </AdminShell>
  );
}
