import { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, Lightbulb, MoreVertical, Sparkles } from 'lucide-react';
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { StudentDashboardPresentationAnalytics } from '../../api/useStudentDashboard';

interface CompetencyRadarCardProps {
  analytics: StudentDashboardPresentationAnalytics;
}

type RadarScope = 'average' | 'latest';

const radarConfig = {
  score: {
    label: 'Điểm năng lực',
    color: '#0055dd',
  },
} satisfies ChartConfig;

export function CompetencyRadarCard({ analytics }: CompetencyRadarCardProps) {
  const [scope, setScope] = useState<RadarScope>('average');

  const hasSessions = analytics.completed_sessions > 0;
  const activeScores = scope === 'latest' ? analytics.radar.latest : analytics.radar.average;
  const activeWpm = scope === 'latest' ? (analytics.latest_wpm ?? 0) : analytics.avg_wpm;
  const activeFillers =
    scope === 'latest' ? (analytics.latest_fillers ?? 0) : analytics.avg_fillers;

  const radarData = [
    { pillar: 'Ánh mắt', score: activeScores.eye_contact },
    { pillar: 'Tư thế', score: activeScores.posture },
    { pillar: 'Bám slide', score: activeScores.slide_coverage },
    { pillar: 'Nhịp độ', score: activeScores.speech_pace_score },
    { pillar: 'Trôi chảy', score: activeScores.fluency_score },
  ];

  return (
    <Card className="flex flex-col justify-between rounded-2xl border border-[#dfdfdf] bg-white py-0 ring-0">
      <CardHeader className="border-b border-slate-100 px-5 py-4 sm:px-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="font-display text-lg font-semibold text-slate-900">
              Năng lực 5 trụ cột
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs text-slate-500">
              {hasSessions
                ? `${scope === 'latest' ? 'Phiên gần nhất' : 'Trung bình các phiên'} · Cân bằng giữa giọng nói và ngôn ngữ hình thể`
                : 'Cân bằng giữa giọng nói và ngôn ngữ hình thể'}
            </CardDescription>
          </div>

          {hasSessions && (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger
                aria-label="Tùy chọn phạm vi năng lực"
                className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#dfdfdf] bg-white text-slate-600 transition-colors hover-fine:hover:border-slate-300 hover-fine:hover:bg-slate-50 hover-fine:hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0055dd]/25"
              >
                <MoreVertical className="size-4" aria-hidden="true" />
              </DropdownMenuTrigger>

              <DropdownMenuContent
                align="end"
                sideOffset={6}
                className="w-44 rounded-xl border border-[#dfdfdf] bg-white p-1.5 shadow-lg"
              >
                <DropdownMenuLabel className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Phạm vi điểm
                </DropdownMenuLabel>
                <DropdownMenuRadioGroup
                  value={scope}
                  onValueChange={(value) => setScope(value as RadarScope)}
                >
                  <DropdownMenuRadioItem
                    value="average"
                    closeOnClick
                    className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700"
                  >
                    Trung bình
                  </DropdownMenuRadioItem>
                  <DropdownMenuRadioItem
                    value="latest"
                    closeOnClick
                    className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700"
                  >
                    Gần nhất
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
              Chưa có bản đồ năng lực
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Thực hiện 1 phiên thuyết trình để AI chấm ánh mắt, tư thế, bám slide và tốc độ nói.
            </p>
            <Link
              to="/practice/setup"
              className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0055dd] px-4 text-xs font-semibold text-white transition hover-fine:hover:bg-[#0046b8] active:scale-[0.985]"
            >
              Bắt đầu phiên đầu tiên
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <>
            <ChartContainer config={radarConfig} className="mx-auto h-[235px] w-full aspect-auto">
              <RadarChart data={radarData} margin={{ top: 10, right: 24, bottom: 10, left: 24 }}>
                <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
                <PolarGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                <PolarAngleAxis
                  dataKey="pillar"
                  tick={{ fill: '#334155', fontSize: 11, fontWeight: 600 }}
                />
                <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
                <Radar
                  name="Điểm năng lực"
                  dataKey="score"
                  stroke="var(--color-score)"
                  strokeWidth={2}
                  fill="#0cb5b2"
                  fillOpacity={0.22}
                  dot={{ r: 3.5, fill: '#0055dd', stroke: '#ffffff', strokeWidth: 1.5 }}
                />
              </RadarChart>
            </ChartContainer>

            <div className="space-y-3 border-t border-slate-100 pt-3">
              <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
                <div className="rounded-xl border border-[#dfdfdf] bg-[#f6f6f4] px-3 py-2">
                  <span className="text-slate-500">Tốc độ nói</span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {activeWpm} từ/phút
                  </p>
                </div>
                <div className="rounded-xl border border-[#dfdfdf] bg-[#f6f6f4] px-3 py-2">
                  <span className="text-slate-500">Từ đệm trung bình</span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {activeFillers} từ/phiên
                  </p>
                </div>
              </div>

              {analytics.top_improvement_tip && (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#dfdfdf] bg-[#f6f6f4] px-3.5 py-2.5 text-xs text-slate-700">
                  <Lightbulb className="mt-0.5 size-4 shrink-0 text-[#b46900]" aria-hidden="true" />
                  <p className="leading-relaxed">
                    <span className="font-semibold text-slate-900">Gợi ý ưu tiên: </span>
                    {analytics.top_improvement_tip}
                  </p>
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
