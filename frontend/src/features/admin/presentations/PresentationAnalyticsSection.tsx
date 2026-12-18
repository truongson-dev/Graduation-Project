import { Activity, Award, Sparkles } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  LabelList,
  Line,
  XAxis,
  YAxis,
} from 'recharts';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart';
import type { AdminPresentationStats } from '../api/adminPresentations';

export type PresentationAnalyticsDays = 7 | 14 | 30;

export interface PresentationAnalyticsSectionProps {
  stats?: AdminPresentationStats;
  isPending?: boolean;
  isFetching?: boolean;
  days: PresentationAnalyticsDays;
  onDaysChange: (days: PresentationAnalyticsDays) => void;
}

const DAY_OPTIONS: PresentationAnalyticsDays[] = [7, 14, 30];

const trendChartConfig = {
  total: {
    label: 'Tổng phiên',
    color: '#93c5fd',
  },
  completed: {
    label: 'Hoàn thành',
    color: '#10b981',
  },
  failed: {
    label: 'Lỗi chấm AI',
    color: '#f43f5e',
  },
} satisfies ChartConfig;

const scoreChartConfig = {
  count: {
    label: 'Số phiên',
    color: '#1447e6',
  },
} satisfies ChartConfig;

const STATUS_ITEMS = [
  {
    key: 'completed' as const,
    label: 'Hoàn thành',
    color: '#10b981',
    barClass: 'bg-emerald-500',
    dotClass: 'bg-emerald-500',
  },
  {
    key: 'processing' as const,
    label: 'Đang chấm AI',
    color: '#1447e6',
    barClass: 'bg-[#1447e6]',
    dotClass: 'bg-[#1447e6]',
  },
  {
    key: 'pending' as const,
    label: 'Chờ xử lý',
    color: '#f59e0b',
    barClass: 'bg-amber-500',
    dotClass: 'bg-amber-500',
  },
  {
    key: 'failed' as const,
    label: 'Lỗi chấm AI',
    color: '#f43f5e',
    barClass: 'bg-rose-500',
    dotClass: 'bg-rose-500',
  },
];

const SCORE_BUCKETS = [
  { label: '0-59', color: '#fb7185' },
  { label: '60-69', color: '#f59e0b' },
  { label: '70-79', color: '#60a5fa' },
  { label: '80-89', color: '#34d399' },
  { label: '90-100', color: '#059669' },
];

function toSafeNumber(value: number | null | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function formatPercent(count: number, total: number): string {
  if (total <= 0) return '0%';
  return `${Math.round((count / total) * 100)}%`;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HV';
  return parts
    .map((part) => part[0])
    .slice(-2)
    .join('')
    .toUpperCase();
}

function AnalyticsSkeleton() {
  return (
    <div
      aria-label="Đang tải phân tích phiên thuyết trình"
      className="grid grid-cols-1 gap-5 xl:grid-cols-12"
    >
      <div className="h-[360px] animate-pulse rounded-2xl border border-slate-200/80 bg-white shadow-xs xl:col-span-8" />
      <div className="h-[360px] animate-pulse rounded-2xl border border-slate-200/80 bg-white shadow-xs xl:col-span-4" />
      <div className="h-[300px] animate-pulse rounded-2xl border border-slate-200/80 bg-white shadow-xs xl:col-span-5" />
      <div className="h-[300px] animate-pulse rounded-2xl border border-slate-200/80 bg-white shadow-xs xl:col-span-7" />
    </div>
  );
}

export function PresentationAnalyticsSection({
  stats,
  isPending = false,
  isFetching = false,
  days,
  onDaysChange,
}: PresentationAnalyticsSectionProps) {
  if (isPending) {
    return <AnalyticsSkeleton />;
  }

  if (!stats) {
    return null;
  }

  const trendData = (stats.trend ?? []).map((point) => ({
    ...point,
    shortDate:
      typeof point.date === 'string' && point.date.length >= 10
        ? `${point.date.slice(8, 10)}/${point.date.slice(5, 7)}`
        : point.date,
  }));

  const trendTotals = (stats.trend ?? []).reduce(
    (acc, point) => {
      acc.total += toSafeNumber(point.total);
      acc.completed += toSafeNumber(point.completed);
      acc.failed += toSafeNumber(point.failed);
      return acc;
    },
    { total: 0, completed: 0, failed: 0 },
  );

  const statusDistribution = stats.status_distribution ?? [];
  const statusCounts = STATUS_ITEMS.reduce<Record<string, number>>((acc, item) => {
    const fromDistribution = statusDistribution.find((entry) => entry.status === item.key);
    acc[item.key] =
      fromDistribution !== undefined
        ? toSafeNumber(fromDistribution.count)
        : toSafeNumber(stats[item.key]);
    return acc;
  }, {});
  const statusTotal =
    toSafeNumber(stats.total) ||
    STATUS_ITEMS.reduce((sum, item) => sum + (statusCounts[item.key] ?? 0), 0);

  const scoreDistribution = stats.score_distribution ?? [];
  const scoreData = SCORE_BUCKETS.map((bucket) => ({
    label: bucket.label,
    count: toSafeNumber(scoreDistribution.find((entry) => entry.label === bucket.label)?.count),
  }));
  const scoreTotal = scoreData.reduce((sum, entry) => sum + entry.count, 0);

  const topStudents = (stats.top_students ?? []).slice(0, 5);

  return (
    <section
      aria-label="Phân tích phiên thuyết trình"
      className="grid grid-cols-1 gap-5 xl:grid-cols-12"
    >
      {/* Trend chart */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs xl:col-span-8">
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-start sm:justify-between sm:px-6">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900">Xu hướng phiên thuyết trình</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Số phiên theo ngày trong {days} ngày gần nhất
            </p>
          </div>
          <div
            role="group"
            aria-label="Chọn khoảng thời gian thống kê"
            className="inline-flex w-fit shrink-0 items-center gap-0.5 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1"
          >
            {DAY_OPTIONS.map((option) => {
              const active = days === option;
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onDaysChange(option)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                    active
                      ? 'bg-white text-[#1447e6] shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {option} ngày
                </button>
              );
            })}
          </div>
        </div>

        <div className="px-4 py-5 sm:px-6">
          {trendData.length === 0 ? (
            <div className="flex h-[240px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-6 text-center">
              <div className="flex size-11 items-center justify-center rounded-full border border-slate-200/70 bg-white text-slate-500">
                <Activity className="size-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-800">Chưa có dữ liệu xu hướng</p>
              <p className="mt-1 max-w-xs text-xs text-slate-500">
                Biểu đồ sẽ hiển thị khi học viên bắt đầu nộp bài thuyết trình.
              </p>
            </div>
          ) : (
            <div className={isFetching ? 'opacity-70 transition-opacity' : ''}>
              <ChartContainer
                config={trendChartConfig}
                className="aspect-auto h-[240px] w-full"
                aria-label="Biểu đồ xu hướng phiên thuyết trình"
              >
                <ComposedChart data={trendData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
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
                    cursor={{ fill: '#f8fafc' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0]?.payload as {
                        date: string;
                        shortDate: string;
                        total: number;
                        completed: number;
                        failed: number;
                      };
                      return (
                        <div className="min-w-[180px] rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs shadow-md">
                          <p className="font-semibold text-slate-900">
                            {item.shortDate} ({item.date})
                          </p>
                          <div className="mt-1.5 space-y-1 tabular-nums">
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-slate-500">Tổng phiên</span>
                              <span className="font-semibold text-slate-900">{item.total}</span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-slate-500">Hoàn thành</span>
                              <span className="font-semibold text-emerald-600">
                                {item.completed}
                              </span>
                            </div>
                            <div className="flex items-center justify-between gap-4">
                              <span className="text-slate-500">Lỗi chấm AI</span>
                              <span className="font-semibold text-rose-600">{item.failed}</span>
                            </div>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="total"
                    fill="var(--color-total)"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={24}
                  />
                  <Line
                    type="monotone"
                    dataKey="completed"
                    stroke="var(--color-completed)"
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: '#10b981', strokeWidth: 0 }}
                    activeDot={{ r: 4.5, fill: '#10b981' }}
                  />
                  <Line
                    type="monotone"
                    dataKey="failed"
                    stroke="var(--color-failed)"
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: '#f43f5e', strokeWidth: 0 }}
                    activeDot={{ r: 4.5, fill: '#f43f5e' }}
                  />
                </ComposedChart>
              </ChartContainer>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/70 bg-slate-50 px-2.5 py-1 font-semibold text-slate-700 tabular-nums">
              <span className="size-2 rounded-full bg-[#93c5fd]" />
              Tổng: {trendTotals.total} phiên
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/70 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 tabular-nums">
              <span className="size-2 rounded-full bg-emerald-500" />
              Hoàn thành: {trendTotals.completed}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200/70 bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 tabular-nums">
              <span className="size-2 rounded-full bg-rose-500" />
              Lỗi chấm AI: {trendTotals.failed}
            </span>
          </div>
        </div>
      </div>

      {/* Status distribution */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs xl:col-span-4">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900">Phân bố trạng thái</h2>
            <p className="mt-0.5 text-xs text-slate-500">Tỷ trọng các phiên theo trạng thái</p>
          </div>
          <Badge
            variant="secondary"
            className="border border-slate-200/60 bg-slate-100 text-[10px] font-bold text-slate-600 tabular-nums"
          >
            {statusTotal} phiên
          </Badge>
        </div>
        <div className="space-y-4 px-5 py-5 sm:px-6">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            {statusTotal > 0 &&
              STATUS_ITEMS.map((item) => {
                const count = statusCounts[item.key] ?? 0;
                if (count <= 0) return null;
                return (
                  <div
                    key={item.key}
                    className={`h-full ${item.barClass} transition-all duration-300`}
                    style={{ width: `${(count / statusTotal) * 100}%` }}
                    title={`${item.label}: ${count} phiên`}
                  />
                );
              })}
          </div>

          <ul className="space-y-2.5">
            {STATUS_ITEMS.map((item) => {
              const count = statusCounts[item.key] ?? 0;
              return (
                <li
                  key={item.key}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/50 px-3 py-2"
                >
                  <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <span className={`size-2 shrink-0 rounded-full ${item.dotClass}`} />
                    {item.label}
                  </span>
                  <span className="flex items-center gap-2 text-xs tabular-nums">
                    <span className="font-bold text-slate-900">{count}</span>
                    <span className="w-9 text-right text-[11px] text-slate-400">
                      {formatPercent(count, statusTotal)}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>

          {statusTotal === 0 && (
            <p className="text-center text-xs text-slate-400">
              Chưa có dữ liệu trong khoảng thời gian này.
            </p>
          )}
        </div>
      </div>

      {/* Score distribution */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs xl:col-span-5">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900">Phân bố điểm tổng quan</h2>
            <p className="mt-0.5 text-xs text-slate-500">Số phiên theo từng nhóm điểm AI</p>
          </div>
          <Badge
            variant="secondary"
            className="border border-slate-200/60 bg-slate-100 text-[10px] font-bold text-slate-600 tabular-nums"
          >
            {scoreTotal} phiên
          </Badge>
        </div>
        <div className="px-4 py-5 sm:px-6">
          {scoreTotal === 0 ? (
            <div className="flex h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-5 text-center">
              <div className="flex size-11 items-center justify-center rounded-full border border-slate-200/70 bg-white text-slate-500">
                <Award className="size-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-800">
                Chưa có dữ liệu phân bố điểm
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Điểm sẽ được tổng hợp khi AI hoàn tất chấm bài.
              </p>
            </div>
          ) : (
            <div className={isFetching ? 'opacity-70 transition-opacity' : ''}>
              <ChartContainer
                config={scoreChartConfig}
                className="aspect-auto h-[220px] w-full"
                aria-label="Biểu đồ phân bố điểm tổng quan"
              >
                <BarChart data={scoreData} margin={{ top: 20, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="3 3" />
                  <XAxis
                    dataKey="label"
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#64748b', fontSize: 11 }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                    width={36}
                    tick={{ fill: '#64748b', fontSize: 11 }}
                  />
                  <ChartTooltip
                    cursor={{ fill: '#f8fafc' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0]?.payload as { label: string; count: number };
                      return (
                        <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
                          <span className="font-semibold text-slate-900">Nhóm {item.label}: </span>
                          <span className="font-semibold text-[#1447e6] tabular-nums">
                            {item.count} phiên
                          </span>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={40}>
                    {scoreData.map((entry, index) => (
                      <Cell key={entry.label} fill={SCORE_BUCKETS[index]?.color ?? '#1447e6'} />
                    ))}
                    <LabelList
                      dataKey="count"
                      position="top"
                      fill="#475569"
                      fontSize={11}
                      fontWeight={600}
                    />
                  </Bar>
                </BarChart>
              </ChartContainer>
            </div>
          )}
        </div>
      </div>

      {/* Top students */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs xl:col-span-7">
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900">Học viên nổi bật</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Xếp hạng theo điểm AI trung bình và số phiên hoàn tất
            </p>
          </div>
          <Badge
            variant="secondary"
            className="border border-blue-200/60 bg-blue-50 text-[10px] font-bold text-blue-700"
          >
            Top 5
          </Badge>
        </div>
        <div className="px-5 py-4 sm:px-6">
          {topStudents.length === 0 ? (
            <div className="flex h-[220px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-5 text-center">
              <div className="flex size-11 items-center justify-center rounded-full border border-slate-200/70 bg-white text-slate-500">
                <Sparkles className="size-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-800">Chưa có dữ liệu xếp hạng</p>
              <p className="mt-1 text-xs text-slate-500">
                Bảng xếp hạng sẽ xuất hiện khi có phiên thuyết trình được chấm điểm.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {topStudents.map((student, index) => {
                const averageScore = toSafeNumber(student.average_score);
                const scoreClass =
                  averageScore >= 80
                    ? 'border-emerald-200/70 bg-emerald-50 text-emerald-700'
                    : averageScore >= 65
                      ? 'border-blue-200/70 bg-blue-50 text-blue-700'
                      : 'border-amber-200/70 bg-amber-50 text-amber-700';
                return (
                  <li
                    key={`${student.user_id}-${student.email}`}
                    className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/50 px-3 py-2.5 transition-colors hover:bg-slate-50"
                  >
                    <span
                      className={`flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-black tabular-nums ${
                        index === 0
                          ? 'bg-amber-100 text-amber-700'
                          : index === 1
                            ? 'bg-slate-200 text-slate-700'
                            : index === 2
                              ? 'bg-orange-100 text-orange-700'
                              : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {index + 1}
                    </span>
                    <Avatar className="size-8 shrink-0 border border-slate-200/70">
                      {student.avatar_url && (
                        <AvatarImage src={student.avatar_url} alt={student.name} />
                      )}
                      <AvatarFallback className="bg-blue-100 text-[11px] font-bold text-blue-700">
                        {getInitials(student.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-800">{student.name}</p>
                      <p className="truncate text-[11px] text-slate-400">{student.email}</p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <Badge
                        variant="outline"
                        className={`h-auto rounded-lg px-2 py-0.5 text-[11px] font-black tabular-nums ${scoreClass}`}
                      >
                        {averageScore.toFixed(1)}
                      </Badge>
                      <span className="text-[11px] text-slate-500 tabular-nums">
                        {toSafeNumber(student.completed_count)} phiên hoàn tất
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
