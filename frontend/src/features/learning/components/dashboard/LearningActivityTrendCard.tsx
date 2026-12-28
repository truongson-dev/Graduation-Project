import { useState } from 'react';
import { Link } from 'react-router';
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowRight, Mic, MoreVertical } from 'lucide-react';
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
  DashboardDays,
  StudentDashboardActivityPoint,
  StudentDashboardPresentationTrendPoint,
} from '../../api/useStudentDashboard';

interface LearningActivityTrendCardProps {
  days: DashboardDays;
  onDaysChange: (days: DashboardDays) => void;
  activitySeries: StudentDashboardActivityPoint[];
  presentationTrend: StudentDashboardPresentationTrendPoint[];
  isFetching?: boolean;
}

type TrendTab = 'activity' | 'presentation';

const activityChartConfig = {
  xp: {
    label: 'XP đạt được',
    color: '#007d79',
  },
  activities: {
    label: 'Bài học & phiên AI',
    color: '#0cb5b2',
  },
} satisfies ChartConfig;

const presentationChartConfig = {
  overall_score: {
    label: 'Điểm tổng kết',
    color: '#007d79',
  },
} satisfies ChartConfig;

const DAY_OPTIONS: Array<{ value: DashboardDays; label: string }> = [
  { value: 7, label: '7 ngày' },
  { value: 14, label: '14 ngày' },
  { value: 30, label: '30 ngày' },
];

export function LearningActivityTrendCard({
  days,
  onDaysChange,
  activitySeries,
  presentationTrend,
  isFetching = false,
}: LearningActivityTrendCardProps) {
  const [activeTab, setActiveTab] = useState<TrendTab>('activity');

  const activityChartData = activitySeries.map((point) => ({
    ...point,
    activities: point.lessons_completed + point.presentations_count + (point.debates_count ?? 0),
  }));

  const totalPeriodXp = activitySeries.reduce((sum, point) => sum + point.xp, 0);
  const activeDaysCount = activitySeries.filter((point) => point.completed).length;
  const totalPresentationsInPeriod = activitySeries.reduce(
    (sum, point) => sum + point.presentations_count,
    0,
  );

  return (
    <Card className="rounded-2xl border border-line bg-white py-0 ring-0">
      <CardHeader className="border-b border-slate-100 px-5 py-4 sm:px-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="font-display text-lg font-semibold text-slate-900">
              {activeTab === 'activity'
                ? 'Nhịp độ rèn luyện theo ngày'
                : 'Tiến bộ điểm thuyết trình AI'}
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs text-slate-500">
              {activeTab === 'activity'
                ? `Điểm kinh nghiệm (XP) và số hoạt động hoàn thành trong ${days} ngày gần nhất`
                : 'Điểm tổng hợp qua các phiên thuyết trình AI đã hoàn tất'}
            </CardDescription>
          </div>

          <DropdownMenu modal={false}>
            <DropdownMenuTrigger
              aria-label="Tùy chọn hiển thị biểu đồ"
              className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-line bg-white text-slate-600 transition-colors hover-fine:hover:border-slate-300 hover-fine:hover:bg-slate-50 hover-fine:hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/25"
            >
              <MoreVertical className="size-4" aria-hidden="true" />
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="end"
              sideOffset={6}
              className="w-52 rounded-xl border border-line bg-white p-1.5 shadow-lg"
            >
              <DropdownMenuLabel className="px-2 py-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
                Chế độ xem
              </DropdownMenuLabel>
              <DropdownMenuRadioGroup
                value={activeTab}
                onValueChange={(value) => setActiveTab(value as TrendTab)}
              >
                <DropdownMenuRadioItem
                  value="activity"
                  closeOnClick
                  className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700"
                >
                  Nhịp độ học tập
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem
                  value="presentation"
                  closeOnClick
                  className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700"
                >
                  Điểm thuyết trình AI
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>

              {activeTab === 'activity' && (
                <>
                  <DropdownMenuSeparator className="my-1 bg-slate-100" />
                  <DropdownMenuLabel className="px-2 py-1 text-xs font-semibold uppercase tracking-wide text-slate-400">
                    Khoảng thời gian
                  </DropdownMenuLabel>
                  <DropdownMenuRadioGroup
                    value={String(days)}
                    onValueChange={(value) => onDaysChange(Number(value) as DashboardDays)}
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
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>

      <CardContent className="px-4 py-5 sm:px-6">
        {activeTab === 'activity' ? (
          <div className={isFetching ? 'opacity-70 transition-opacity' : ''}>
            <ChartContainer config={activityChartConfig} className="h-[260px] w-full aspect-auto">
              <ComposedChart
                data={activityChartData}
                margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
              >
                <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  tickLine={false}
                  axisLine={false}
                  minTickGap={days === 30 ? 24 : 14}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <YAxis
                  yAxisId="xp"
                  tickLine={false}
                  axisLine={false}
                  width={42}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <YAxis
                  yAxisId="count"
                  orientation="right"
                  hide
                  domain={[0, (dataMax: number) => Math.max(4, dataMax + 1)]}
                />
                <ChartTooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0]?.payload as StudentDashboardActivityPoint & {
                      activities: number;
                    };
                    return (
                      <div className="min-w-[170px] rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs shadow-md">
                        <p className="font-semibold text-slate-900">{item.label} ({item.date})</p>
                        <div className="mt-1.5 space-y-1 tabular-nums">
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-slate-500">XP đạt được</span>
                            <span className="font-semibold text-brand-800">{item.xp} XP</span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-slate-500">Bài học hoàn tất</span>
                            <span className="font-semibold text-slate-900">
                              {item.lessons_completed} bài
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-slate-500">Phiên thuyết trình</span>
                            <span className="font-semibold text-brand-600">
                              {item.presentations_count} phiên
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  yAxisId="xp"
                  dataKey="xp"
                  fill="var(--color-xp)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={22}
                />
                <Line
                  yAxisId="count"
                  type="monotone"
                  dataKey="activities"
                  stroke="var(--color-activities)"
                  strokeWidth={2}
                  dot={{ r: 2.5, fill: '#0cb5b2', strokeWidth: 0 }}
                  activeDot={{ r: 4.5, fill: '#0cb5b2' }}
                />
              </ComposedChart>
            </ChartContainer>

            <div className="mt-4 grid grid-cols-3 gap-3 border-t border-slate-100 pt-4 text-xs">
              <div>
                <span className="text-slate-500">Tổng XP ({days} ngày)</span>
                <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                  {totalPeriodXp.toLocaleString('vi-VN')} XP
                </p>
              </div>
              <div>
                <span className="text-slate-500">Ngày có hoạt động</span>
                <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                  {activeDaysCount}/{days} ngày
                </p>
              </div>
              <div>
                <span className="text-slate-500">Phiên nói AI</span>
                <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
                  {totalPresentationsInPeriod} phiên
                </p>
              </div>
            </div>
          </div>
        ) : presentationTrend.length === 0 ? (
          <div className="flex min-h-[296px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-brand-50 px-6 py-8 text-center">
            <div className="flex size-11 items-center justify-center rounded-full bg-white text-brand-600 border border-line">
              <Mic className="size-5" aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              Chưa có dữ liệu điểm thuyết trình AI
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
              Hoàn thành bài nói đầu tiên để biểu đồ theo dõi điểm số, tốc độ nói và ánh mắt qua từng phiên.
            </p>
            <Link
              to="/practice/setup"
              className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-semibold text-primary-foreground transition hover-fine:hover:bg-primary-2 active:scale-[0.985]"
            >
              Luyện thuyết trình AI
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div>
            <ChartContainer
              config={presentationChartConfig}
              className="h-[260px] w-full aspect-auto"
            >
              <AreaChart
                data={presentationTrend}
                margin={{ top: 12, right: 12, left: -12, bottom: 0 }}
              >
                <CartesianGrid vertical={false} stroke="#e2e8f0" strokeDasharray="3 3" />
                <XAxis
                  dataKey="date_label"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <YAxis
                  domain={[0, 100]}
                  tickLine={false}
                  axisLine={false}
                  width={36}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                />
                <ReferenceLine
                  y={80}
                  stroke="#002045"
                  strokeDasharray="4 4"
                  label={{
                    value: 'Mốc xuất sắc (80)',
                    position: 'insideTopRight',
                    fill: '#002045',
                    fontSize: 12,
                  }}
                />
                <ChartTooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const item = payload[0]?.payload as StudentDashboardPresentationTrendPoint;
                    return (
                      <div className="min-w-[190px] rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs shadow-md">
                        <p className="font-semibold text-slate-900">{item.title}</p>
                        <p className="text-xs text-slate-400">{item.date_label}</p>
                        <div className="mt-2 space-y-1 tabular-nums">
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-slate-500">Điểm tổng kết</span>
                            <span className="font-semibold text-brand-600">
                              {item.overall_score}/100
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-slate-500">Tốc độ nói</span>
                            <span className="font-semibold text-slate-800">
                              {item.words_per_minute} từ/phút
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-slate-500">Từ đệm</span>
                            <span className="font-semibold text-slate-800">
                              {item.fillers_count} từ
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="text-slate-500">Ánh mắt</span>
                            <span className="font-semibold text-brand-800">
                              {item.eye_contact_percent}%
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="overall_score"
                  stroke="var(--color-overall_score)"
                  strokeWidth={2.25}
                  fill="#007d79"
                  fillOpacity={0.14}
                  dot={{ r: 3.5, fill: '#007d79', stroke: '#ffffff', strokeWidth: 1.5 }}
                  activeDot={{ r: 5, fill: '#007d79' }}
                />
              </AreaChart>
            </ChartContainer>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
              <span>Hiển thị {presentationTrend.length} phiên hoàn tất gần nhất</span>
              <Link
                to="/practice/setup"
                className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:underline"
              >
                Mở phòng luyện tập AI <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
