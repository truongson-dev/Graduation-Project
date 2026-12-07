import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, MoreVertical, Sparkles } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, XAxis, YAxis } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { AdminDashboardData } from '../../api/adminDashboard';

interface AdminAiCompetencyCardProps {
  ai: AdminDashboardData['ai'];
  completedSessions: number;
}

type AiChartView = 'bars' | 'detail';

const aiBarConfig = {
  score: {
    label: 'Điểm trung bình',
    color: '#0055dd',
  },
} satisfies ChartConfig;

export function AdminAiCompetencyCard({
  ai,
  completedSessions,
}: AdminAiCompetencyCardProps) {
  const [view, setView] = useState<AiChartView>('bars');

  const hasSessions = completedSessions > 0 || ai.average_score > 0;

  const criteriaData = [
    { name: 'Điểm tổng AI', score: Math.round(ai.average_score), fill: '#0055dd' },
    { name: 'Tư thế', score: Math.round(ai.average_posture), fill: '#0cb5b2' },
    { name: 'Giao tiếp mắt', score: Math.round(ai.average_eye_contact), fill: '#0284c7' },
  ];

  return (
    <Card className="flex flex-col justify-between rounded-2xl border border-[#dfdfdf] bg-white py-0 ring-0">
      <CardHeader className="border-b border-slate-100 px-5 py-4 sm:px-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="font-display text-lg font-semibold text-slate-900">
              Chất lượng đánh giá AI
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs text-slate-500">
              {hasSessions
                ? `${view === 'bars' ? 'Biểu đồ cột ngang' : 'Chi tiết chỉ số'} · Trung bình ${completedSessions.toLocaleString('vi-VN')} phiên hoàn tất`
                : 'Trung bình các tiêu chí chấm điểm thuyết trình'}
            </CardDescription>
          </div>

          {hasSessions && (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger
                aria-label="Tùy chọn hiển thị tiêu chí AI"
                className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#dfdfdf] bg-white text-slate-600 transition-colors hover-fine:hover:border-slate-300 hover-fine:hover:bg-slate-50 hover-fine:hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0055dd]/25"
              >
                <MoreVertical className="size-4" aria-hidden="true" />
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                sideOffset={6}
                className="w-48 rounded-xl border border-[#dfdfdf] bg-white p-1.5 shadow-lg"
              >
                <DropdownMenuLabel className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Kiểu hiển thị
                </DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={view}
                  onValueChange={(value) => setView(value as AiChartView)}
                >
                  <DropdownMenuRadioItem
                    value="bars"
                    closeOnClick
                    className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700"
                  >
                    Biểu đồ cột ngang
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem
                    value="detail"
                    closeOnClick
                    className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700"
                  >
                    Chi tiết chỉ số
                  </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </CardHeader>

      <CardContent className="flex flex-1 flex-col justify-between px-5 py-5 sm:px-6">
        {!hasSessions ? (
          <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-[#f6f6f4] px-5 py-8 text-center">
            <div className="flex size-11 items-center justify-center rounded-full border border-[#dfdfdf] bg-white text-[#006a61]">
              <Sparkles className="size-5" aria-hidden="true" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              Chưa có dữ liệu chấm điểm AI
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Khi học viên hoàn tất phiên thuyết trình, điểm trung bình các tiêu chí sẽ hiển thị tại đây.
            </p>
            <Link
              to="/admin/presentations"
              className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#0055dd] px-4 text-xs font-semibold text-white transition hover-fine:hover:bg-[#0046b8]"
            >
              Xem danh sách phiên
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <>
            {view === 'bars' ? (
              <ChartContainer config={aiBarConfig} className="h-[210px] w-full aspect-auto">
                <BarChart
                  data={criteriaData}
                  layout="vertical"
                  margin={{ top: 6, right: 18, left: 6, bottom: 6 }}
                >
                  <CartesianGrid horizontal={false} stroke="#e2e8f0" strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    domain={[0, 100]}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: '#64748b', fontSize: 11 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    tickLine={false}
                    axisLine={false}
                    width={92}
                    tick={{ fill: '#334155', fontSize: 12, fontWeight: 600 }}
                  />
                  <ChartTooltip
                    cursor={{ fill: '#f8fafc' }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const item = payload[0]?.payload as { name: string; score: number };
                      return (
                        <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
                          <span className="font-semibold text-slate-900">{item.name}: </span>
                          <span className="font-semibold text-[#0055dd] tabular-nums">
                            {item.score}/100
                          </span>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="score" radius={[0, 6, 6, 0]} barSize={24}>
                    {criteriaData.map((entry) => (
                      <Cell key={entry.name} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ChartContainer>
            ) : (
              <div className="my-2 space-y-4">
                {criteriaData.map((item) => (
                  <div key={item.name}>
                    <div className="mb-1.5 flex items-center justify-between text-xs font-semibold">
                      <span className="text-slate-700">{item.name}</span>
                      <span className="text-slate-900 tabular-nums">{item.score}/100</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min(100, Math.max(0, item.score))}%`,
                          backgroundColor: item.fill,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-4 text-xs tabular-nums">
              <div className="rounded-xl border border-[#dfdfdf] bg-[#f6f6f4] px-3 py-2">
                <span className="text-slate-500">Tốc độ nói TB</span>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {ai.average_words_per_minute} từ/phút
                </p>
              </div>
              <div className="rounded-xl border border-[#dfdfdf] bg-[#f6f6f4] px-3 py-2">
                <span className="text-slate-500">Từ đệm TB</span>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {ai.average_fillers} từ/phiên
                </p>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
