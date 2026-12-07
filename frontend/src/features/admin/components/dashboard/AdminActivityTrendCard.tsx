import { useState } from 'react';
import { Activity, MoreVertical } from 'lucide-react';
import { Bar, CartesianGrid, ComposedChart, Line, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type {
  AdminDashboardActivityPoint,
  AdminDashboardDays,
} from '../../api/adminDashboard';

interface AdminActivityTrendCardProps {
  days: AdminDashboardDays;
  onDaysChange: (days: AdminDashboardDays) => void;
  activity: AdminDashboardActivityPoint[];
  isFetching?: boolean;
}

type ActivityMetricMode = 'all' | 'learning' | 'community';

const activityChartConfig = {
  active_users: {
    label: 'Người dùng hoạt động',
    color: '#0cb5b2',
  },
  sessions: {
    label: 'Phiên thuyết trình',
    color: '#0055dd',
  },
  posts: {
    label: 'Bài viết cộng đồng',
    color: '#f59e0b',
  },
} satisfies ChartConfig;

const MODE_LABELS: Record<ActivityMetricMode, string> = {
  all: 'Tổng hợp người dùng, phiên AI và cộng đồng',
  learning: 'Người dùng hoạt động & phiên thuyết trình AI',
  community: 'Bài viết & thảo luận cộng đồng',
};

const DAY_OPTIONS: Array<{ value: AdminDashboardDays; label: string }> = [
  { value: 7, label: '7 ngày' },
  { value: 14, label: '14 ngày' },
  { value: 30, label: '30 ngày' },
];

export function AdminActivityTrendCard({
  days,
  onDaysChange,
  activity,
  isFetching = false,
}: AdminActivityTrendCardProps) {
  const [mode, setMode] = useState<ActivityMetricMode>('all');

  const chartData = activity.map((point) => ({
    ...point,
    shortDate:
      point.date.length >= 10
        ? `${point.date.slice(8, 10)}/${point.date.slice(5, 7)}`
        : point.date,
  }));

  const totalActiveUsers = activity.reduce((sum, point) => sum + point.active_users, 0);
  const totalSessions = activity.reduce((sum, point) => sum + point.sessions, 0);
  const totalPosts = activity.reduce((sum, point) => sum + (point.posts ?? 0), 0);

  return (
    <Card className="rounded-2xl border border-[#dfdfdf] bg-white py-0 ring-0">
      <CardHeader className="border-b border-slate-100 px-5 py-4 sm:px-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="font-display text-lg font-semibold text-slate-900">
              Xu hướng hoạt động hệ thống
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs text-slate-500">
              {MODE_LABELS[mode]} ({days} ngày gần nhất)
            </CardDescription>
          </div>

          <DropdownMenu modal={false}>
            <DropdownMenuTrigger
              aria-label="Tùy chọn biểu đồ hệ thống"
              className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#dfdfdf] bg-white text-slate-600 transition-colors hover-fine:hover:border-slate-300 hover-fine:hover:bg-slate-50 hover-fine:hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0055dd]/25"
            >
              <MoreVertical className="size-4" aria-hidden="true" />
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="end"
              sideOffset={6}
              className="w-56 rounded-xl border border-[#dfdfdf] bg-white p-1.5 shadow-lg"
            >
              <DropdownMenuLabel className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Chỉ số hiển thị
              </DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={mode}
                onValueChange={(value) => setMode(value as ActivityMetricMode)}
              >
                <DropdownMenuRadioItem
                  value="all"
                  closeOnClick
                  className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700"
                >
                  Tất cả chỉ số
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem
                  value="learning"
                  closeOnClick
                  className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700"
                >
                  Người dùng &amp; Phiên AI
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem
                  value="community"
                  closeOnClick
                  className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700"
                >
                  Hoạt động cộng đồng
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>

              <DropdownMenuSeparator className="my-1 bg-slate-100" />
              <DropdownMenuLabel className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Khoảng thời gian
              </DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={String(days)}
                onValueChange={(value) => onDaysChange(Number(value) as AdminDashboardDays)}
              >
                {DAY_OPTIONS.map((opt) => (
                  <DropdownMenuRadioItem
                    key={opt.value}
                    value={String(opt.value)}
                    closeOnClick
                    className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700"
                  >
                    {opt.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>

      <CardContent className="px-4 py-5 sm:px-6">
        {chartData.length === 0 ? (
          <div className="flex h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-[#f6f6f4] px-6 text-center">
            <div className="flex size-11 items-center justify-center rounded-full border border-[#dfdfdf] bg-white text-slate-500">
              <Activity className="size-5" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-900">
              Chưa có dữ liệu hoạt động
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Biểu đồ sẽ cập nhật khi có sinh viên truy cập, luyện tập hoặc đăng bài cộng đồng.
            </p>
          </div>
        ) : (
          <div className={isFetching ? 'opacity-70 transition-opacity' : ''}>
            <ChartContainer config={activityChartConfig} className="h-[260px] w-full aspect-auto">
              <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis
                  dataKey="shortDate"
                  tickLine={false}
                  axisLine={false}
                  minTickGap={days === 30 ? 20 : 10}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                  width={42}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                />
                <ChartTooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0]?.payload as AdminDashboardActivityPoint & {
                      shortDate: string;
                    };
                    return (
                      <div className="min-w-[185px] rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs shadow-md">
                        <p className="font-semibold text-slate-900">
                          {item.shortDate} ({item.date})
                        </p>
                        <div className="mt-1.5 space-y-1 tabular-nums">
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-slate-500">Người dùng hoạt động</span>
                            <span className="font-semibold text-[#006a61]">
                              {item.active_users}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-slate-500">Phiên thuyết trình</span>
                            <span className="font-semibold text-[#0055dd]">{item.sessions}</span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-slate-500">Bài viết cộng đồng</span>
                            <span className="font-semibold text-[#b46900]">{item.posts ?? 0}</span>
                          </div>
                        </div>
                      </div>
                    );
                  }}
                />
                {(mode === 'all' || mode === 'learning') && (
                  <Bar
                    dataKey="active_users"
                    fill="var(--color-active_users)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                  />
                )}
                {(mode === 'all' || mode === 'learning') && (
                  <Line
                    type="monotone"
                    dataKey="sessions"
                    stroke="var(--color-sessions)"
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: '#0055dd', strokeWidth: 0 }}
                    activeDot={{ r: 4.5, fill: '#0055dd' }}
                  />
                )}
                {mode === 'community' && (
                  <Bar
                    dataKey="posts"
                    fill="var(--color-posts)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                  />
                )}
                {mode === 'all' && (
                  <Line
                    type="monotone"
                    dataKey="posts"
                    stroke="var(--color-posts)"
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: '#f59e0b', strokeWidth: 0 }}
                    activeDot={{ r: 4.5, fill: '#f59e0b' }}
                  />
                )}
              </ComposedChart>
            </ChartContainer>
          </div>
        )}

        <div className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-xs">
          <div>
            <span className="text-slate-500">Lượt hoạt động ({days} ngày)</span>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {totalActiveUsers.toLocaleString('vi-VN')} lượt
            </p>
          </div>
          <div>
            <span className="text-slate-500">Phiên thuyết trình</span>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {totalSessions.toLocaleString('vi-VN')} phiên
            </p>
          </div>
          <div>
            <span className="text-slate-500">Bài viết cộng đồng</span>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {totalPosts.toLocaleString('vi-VN')} bài
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
