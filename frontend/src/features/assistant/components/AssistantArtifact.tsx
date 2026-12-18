import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, BarChart3 } from 'lucide-react';
import { z } from 'zod';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import type { AssistantArtifact as AssistantArtifactModel } from '../types';

const seriesSchema = z.object({
  key: z.string(),
  label: z.string(),
  unit: z.string().optional(),
});

const dataPointSchema = z.record(
  z.string(),
  z.union([z.string(), z.number(), z.null(), z.undefined()]),
);

const statsArtifactSchema = z.object({
  type: z.literal('presentation_stats'),
  chart_type: z.enum(['line', 'bar', 'radar', 'table']),
  metric: z.string().optional(),
  title: z.string(),
  subtitle: z.string().optional(),
  unit: z.string().optional(),
  x_key: z.string().optional(),
  series: z.array(seriesSchema).min(1),
  data: z.array(dataPointSchema),
  summary: z.array(z.object({ label: z.string(), value: z.string() })).optional(),
  empty: z.boolean().optional(),
  empty_message: z.string().optional(),
  lower_is_better: z.boolean().optional(),
  action: z
    .object({
      label: z.string(),
      url: z.string(),
    })
    .optional(),
});

type StatsArtifactData = z.infer<typeof statsArtifactSchema>;

interface AssistantArtifactProps {
  artifact: AssistantArtifactModel;
  onNavigate?: (url: string) => void;
}

const SERIES_COLORS = ['#1447e6', '#dd8d00', '#0f766e', '#7c3aed'];

function safeInternalUrl(url: string): string | null {
  return url.startsWith('/') && !url.startsWith('//') ? url : null;
}

export function AssistantArtifact({ artifact, onNavigate }: AssistantArtifactProps) {
  const parsed = useMemo(() => {
    if (artifact.type !== 'presentation_stats') {
      return null;
    }

    const result = statsArtifactSchema.safeParse(artifact.payload);

    return result.success ? result.data : null;
  }, [artifact]);

  if (!parsed) {
    return null;
  }

  return <StatsArtifactView artifact={parsed} onNavigate={onNavigate} />;
}

function StatsArtifactView({
  artifact,
  onNavigate,
}: {
  artifact: StatsArtifactData;
  onNavigate?: (url: string) => void;
}) {
  const actionUrl = artifact.action ? safeInternalUrl(artifact.action.url) : null;
  const visibleSeries = artifact.series.slice(0, 4);

  const chartConfig = useMemo<ChartConfig>(() => {
    const config: ChartConfig = {};

    visibleSeries.forEach((series, index) => {
      config[series.key] = {
        label: series.label,
        color: SERIES_COLORS[index % SERIES_COLORS.length],
      };
    });

    return config;
  }, [visibleSeries]);

  return (
    <section
      className="my-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
      aria-label={artifact.title}
    >
      <div className="border-b border-slate-100 px-3.5 py-3">
        <div className="flex items-start gap-2">
          <div className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
            <BarChart3 className="size-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-bold text-slate-900">{artifact.title}</h4>
            {artifact.subtitle ? (
              <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{artifact.subtitle}</p>
            ) : null}
          </div>
        </div>
      </div>

      {artifact.empty ? (
        <div className="px-3.5 py-4 text-center">
          <p className="text-xs leading-relaxed text-slate-600">
            {artifact.empty_message ?? 'Chưa có dữ liệu thống kê.'}
          </p>
          {artifact.action && actionUrl && onNavigate ? (
            <button
              type="button"
              onClick={() => onNavigate(actionUrl)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-blue-700"
            >
              {artifact.action.label}
              <ArrowUpRight className="size-3.5" />
            </button>
          ) : null}
        </div>
      ) : (
        <>
          {artifact.summary && artifact.summary.length > 0 ? (
            <div className="grid grid-cols-3 gap-1.5 border-b border-slate-100 px-3.5 py-2.5">
              {artifact.summary.slice(0, 3).map((item) => (
                <div key={item.label} className="min-w-0 rounded-lg bg-slate-50 px-2 py-1.5">
                  <div className="truncate text-[10px] font-medium text-slate-500">{item.label}</div>
                  <div className="mt-0.5 truncate text-[11px] font-bold text-slate-900">
                    {item.value}
                  </div>
                </div>
              ))}
            </div>
          ) : null}

          {artifact.chart_type === 'radar' ? (
            <div className="px-2 pb-2 pt-3">
              <div className="mb-1 flex flex-wrap items-center justify-center gap-3 px-2">
                {visibleSeries.map((series, index) => (
                  <span
                    key={series.key}
                    className="inline-flex items-center gap-1.5 text-[10px] font-semibold text-slate-600"
                  >
                    <span
                      className="size-2 rounded-full"
                      style={{ backgroundColor: SERIES_COLORS[index % SERIES_COLORS.length] }}
                    />
                    {series.label}
                  </span>
                ))}
              </div>
              <ChartContainer config={chartConfig} className="mx-auto h-[210px] w-full aspect-auto">
                <RadarChart data={artifact.data} margin={{ top: 8, right: 24, bottom: 8, left: 24 }}>
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <PolarGrid className="stroke-slate-200" strokeDasharray="3 3" />
                  <PolarAngleAxis
                    dataKey="label"
                    tick={{ fill: '#475569', fontSize: 10, fontWeight: 600 }}
                  />
                  <PolarRadiusAxis angle={90} domain={[0, 100]} tick={false} axisLine={false} />
                  <Radar
                    dataKey={visibleSeries[0]?.key ?? 'average'}
                    fill="var(--color-average)"
                    fillOpacity={0.2}
                    stroke="var(--color-average)"
                    strokeWidth={2}
                  />
                  {visibleSeries[1] ? (
                    <Radar
                      dataKey={visibleSeries[1].key}
                      fill="var(--color-latest)"
                      fillOpacity={0.12}
                      stroke="var(--color-latest)"
                      strokeWidth={2}
                    />
                  ) : null}
                </RadarChart>
              </ChartContainer>
            </div>
          ) : artifact.chart_type === 'table' ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-[11px]">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="border-b border-slate-200 px-3 py-2 font-bold">Phiên</th>
                    {visibleSeries.map((series) => (
                      <th key={series.key} className="border-b border-slate-200 px-3 py-2 font-bold">
                        {series.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {artifact.data.map((point, rowIndex) => (
                    <tr key={`${String(point.label)}-${rowIndex}`} className="border-b border-slate-100 last:border-0">
                      <td className="px-3 py-2 font-semibold text-slate-700">{String(point.label ?? '')}</td>
                      {visibleSeries.map((series) => (
                        <td key={series.key} className="px-3 py-2 text-slate-700">
                          {typeof point[series.key] === 'number'
                            ? String(point[series.key])
                            : '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-2 pb-2 pt-3">
              <ChartContainer config={chartConfig} className="h-[190px] w-full aspect-auto">
                {artifact.chart_type === 'bar' ? (
                  <BarChart data={artifact.data} margin={{ top: 8, right: 8, bottom: 0, left: -14 }}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={6}
                      fontSize={10}
                    />
                    <YAxis tickLine={false} axisLine={false} width={38} fontSize={10} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey={visibleSeries[0]?.key ?? 'value'} fill="var(--color-value)" radius={[5, 5, 0, 0]} />
                  </BarChart>
                ) : (
                  <LineChart data={artifact.data} margin={{ top: 8, right: 8, bottom: 0, left: -14 }}>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      tickMargin={6}
                      fontSize={10}
                    />
                    <YAxis tickLine={false} axisLine={false} width={38} fontSize={10} />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line
                      type="monotone"
                      dataKey={visibleSeries[0]?.key ?? 'value'}
                      stroke="var(--color-value)"
                      strokeWidth={2.5}
                      dot={{ r: 3 }}
                      activeDot={{ r: 5 }}
                    />
                  </LineChart>
                )}
              </ChartContainer>
            </div>
          )}

          {artifact.action && actionUrl && onNavigate ? (
            <div className="border-t border-slate-100 px-3.5 py-2.5">
              <button
                type="button"
                onClick={() => onNavigate(actionUrl)}
                className="inline-flex items-center gap-1.5 text-[11px] font-bold text-blue-700 transition-colors hover:text-blue-900"
              >
                {artifact.action.label}
                <ArrowUpRight className="size-3.5" />
              </button>
            </div>
          ) : null}
        </>
      )}
    </section>
  );
}
