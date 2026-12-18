import { CheckCircle2, Clock, Presentation, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { AdminPresentationStats } from '../api/adminPresentations';

export interface PresentationKpiRowProps {
  stats?: AdminPresentationStats;
  isPending?: boolean;
}

function toSafeNumber(value: number | null | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function formatDuration(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(toSafeNumber(seconds)));
  const minutes = Math.floor(safeSeconds / 60)
    .toString()
    .padStart(2, '0');
  const remainder = (safeSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainder}`;
}

function formatDecimal(value: number): string {
  const safeValue = toSafeNumber(value);
  return Number.isInteger(safeValue) ? String(safeValue) : safeValue.toFixed(1);
}

function KpiSkeleton() {
  return (
    <div
      aria-label="Đang tải chỉ số tổng quan"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {[0, 1, 2, 3].map((item) => (
        <div
          key={item}
          className="animate-pulse rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs"
        >
          <div className="flex items-center justify-between">
            <div className="size-10 rounded-xl bg-slate-100" />
            <div className="h-5 w-24 rounded-full bg-slate-100" />
          </div>
          <div className="mt-4 h-8 w-28 rounded-md bg-slate-200" />
          <div className="mt-2 h-3 w-36 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

export function PresentationKpiRow({ stats, isPending = false }: PresentationKpiRowProps) {
  if (isPending) {
    return <KpiSkeleton />;
  }

  if (!stats) {
    return null;
  }

  const total = toSafeNumber(stats.total);
  const completed = toSafeNumber(stats.completed);
  const processing = toSafeNumber(stats.processing);
  const pending = toSafeNumber(stats.pending);
  const failed = toSafeNumber(stats.failed);
  const completionRate = Math.max(0, Math.min(100, toSafeNumber(stats.completion_rate)));
  const failureRate = Math.max(0, toSafeNumber(stats.failure_rate));
  const averageScore = Math.max(0, Math.min(100, toSafeNumber(stats.average_score)));
  const averageWpm = toSafeNumber(stats.average_wpm);
  const averageFillers = toSafeNumber(stats.average_fillers);
  const averageDuration = toSafeNumber(stats.average_duration_seconds);
  const withAudio = toSafeNumber(stats.with_audio);
  const withSlide = toSafeNumber(stats.with_slide);

  const scoreBarColor =
    averageScore >= 80 ? 'bg-emerald-500' : averageScore >= 65 ? 'bg-[#1447e6]' : 'bg-amber-500';

  return (
    <section
      aria-label="Chỉ số tổng quan phiên thuyết trình"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* Card 1: Tổng số phiên */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-blue-200/60 bg-blue-50 text-blue-600 shadow-2xs">
            <Presentation className="size-5" aria-hidden="true" />
          </span>
          <Badge
            variant="secondary"
            className="border border-emerald-200/60 bg-emerald-50 text-[10px] font-bold text-emerald-700 tabular-nums"
          >
            {Math.round(completionRate)}% hoàn tất
          </Badge>
        </div>
        <div className="mt-3">
          <p className="text-2xl font-black tracking-tight text-slate-900 tabular-nums">
            {total.toLocaleString('vi-VN')}
          </p>
          <p className="mt-0.5 text-xs font-semibold text-slate-500">Tổng số phiên</p>
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500 tabular-nums">
            <span className="inline-flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              {completed} hoàn thành
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-blue-500" />
              {processing} đang chấm
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-amber-500" />
              {pending} chờ
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-rose-500" />
              {failed} lỗi
            </span>
          </p>
        </div>
      </div>

      {/* Card 2: Điểm AI trung bình */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-blue-200/60 bg-blue-50 text-[#1447e6] shadow-2xs">
            <Sparkles className="size-5" aria-hidden="true" />
          </span>
          <Badge
            variant="secondary"
            className="border border-blue-200/60 bg-blue-50 text-[10px] font-bold text-blue-700 tabular-nums"
          >
            {completed} phiên đã chấm
          </Badge>
        </div>
        <div className="mt-3">
          <div className="flex items-baseline gap-1.5">
            <p className="text-2xl font-black tracking-tight text-slate-900 tabular-nums">
              {averageScore.toFixed(1)}
            </p>
            <span className="text-xs font-semibold text-slate-400">/100</span>
          </div>
          <p className="mt-0.5 text-xs font-semibold text-slate-500">Điểm AI trung bình</p>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all duration-300 ${scoreBarColor}`}
              style={{ width: `${averageScore}%` }}
            />
          </div>
        </div>
      </div>

      {/* Card 3: Tỷ lệ hoàn tất */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-emerald-200/60 bg-emerald-50 text-emerald-600 shadow-2xs">
            <CheckCircle2 className="size-5" aria-hidden="true" />
          </span>
          <Badge
            variant="secondary"
            className={
              failed > 0
                ? 'border border-rose-200/60 bg-rose-50 text-[10px] font-bold text-rose-700 tabular-nums'
                : 'border border-slate-200/60 bg-slate-100 text-[10px] font-bold text-slate-600'
            }
          >
            {failed > 0 ? `${Math.round(failureRate)}% lỗi` : 'Ổn định'}
          </Badge>
        </div>
        <div className="mt-3">
          <p className="text-2xl font-black tracking-tight text-slate-900 tabular-nums">
            {Math.round(completionRate)}%
          </p>
          <p className="mt-0.5 text-xs font-semibold text-slate-500">Tỷ lệ hoàn tất</p>
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${completionRate}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] text-slate-500 tabular-nums">
            {completed}/{total} phiên hoàn tất
          </p>
        </div>
      </div>

      {/* Card 4: Thời lượng trung bình */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition-shadow hover:shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-amber-200/60 bg-amber-50 text-amber-600 shadow-2xs">
            <Clock className="size-5" aria-hidden="true" />
          </span>
          <div className="flex flex-wrap justify-end gap-1.5">
            <Badge
              variant="secondary"
              className="border border-blue-200/60 bg-blue-50 text-[10px] font-bold text-blue-700 tabular-nums"
            >
              {withAudio} ghi âm
            </Badge>
            <Badge
              variant="secondary"
              className="border border-slate-200/60 bg-slate-100 text-[10px] font-bold text-slate-600 tabular-nums"
            >
              {withSlide} slide
            </Badge>
          </div>
        </div>
        <div className="mt-3">
          <p className="text-2xl font-black tracking-tight text-slate-900 tabular-nums">
            {formatDuration(averageDuration)}
          </p>
          <p className="mt-0.5 text-xs font-semibold text-slate-500">Thời lượng TB</p>
          <p className="mt-2 text-[11px] text-slate-500 tabular-nums">
            WPM TB: {Math.round(averageWpm)} · Từ đệm TB: {formatDecimal(averageFillers)}
          </p>
        </div>
      </div>
    </section>
  );
}
