import { Award, BarChart3 } from 'lucide-react';
import { cn } from '@/core/utils/cn';
import type { DebateReport } from '../types';

const CRITERIA_FALLBACK_LABELS: Record<string, string> = {
  logic_structure: 'Lập luận & cấu trúc',
  evidence: 'Dẫn chứng & độ tin cậy',
  rebuttal: 'Phản biện & hồi đáp',
  expression: 'Diễn đạt & thái độ',
};

const CRITERIA_ORDER = ['logic_structure', 'evidence', 'rebuttal', 'expression'] as const;

export function DebateScoreCard({ report }: { report: DebateReport }) {
  const score = Math.max(0, Math.min(100, Math.round(report.overall_score ?? 0)));
  const bandLabel = report.score_band?.label ?? '—';

  return (
    <section
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
      aria-label="Điểm và tiêu chí chấm"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div
            className="flex size-24 shrink-0 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-brand-50 to-teal-50 text-brand-800 ring-1 ring-brand-100"
            role="img"
            aria-label={`Điểm tổng ${score} trên 100`}
          >
            <span className="font-mono text-4xl leading-none font-black tabular-nums">{score}</span>
            <span className="mt-1 text-[11px] font-semibold text-brand-700">/ 100 điểm</span>
          </div>
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-sm font-bold text-brand-800 ring-1 ring-brand-100">
              <Award className="size-4" aria-hidden="true" />
              {bandLabel}
            </div>
            <h2 className="mt-2 font-display text-xl font-semibold text-slate-900">
              Kết quả luyện phản biện
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {report.score_band?.min}–{report.score_band?.max} điểm · Không tuyên bố thắng/thua
            </p>
          </div>
        </div>
        <p className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600 sm:max-w-xs">
          <BarChart3 className="mt-0.5 size-4 shrink-0 text-brand-600" aria-hidden="true" />
          <span>{report.rubric_note}</span>
        </p>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        {CRITERIA_ORDER.map((key) => {
          const criterion = report.criteria?.[key];
          const value = Math.max(0, Math.min(25, Math.round(Number(criterion?.score ?? 0))));
          const percent = (value / 25) * 100;

          return (
            <div key={key} className="rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-800">
                  {criterion?.label ?? CRITERIA_FALLBACK_LABELS[key] ?? key}
                </h3>
                <span className="font-mono text-sm font-bold text-brand-800 tabular-nums">
                  {value}/25
                </span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div
                  className={cn(
                    'h-full rounded-full transition-all duration-500',
                    value >= 20
                      ? 'bg-emerald-500'
                      : value >= 14
                        ? 'bg-brand-500'
                        : value >= 7
                          ? 'bg-amber-500'
                          : 'bg-rose-500',
                  )}
                  style={{ width: `${percent}%` }}
                />
              </div>
              {criterion?.comment ? (
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{criterion.comment}</p>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
