import { ArrowRight, MessageSquare } from 'lucide-react';
import { Link } from 'react-router';

export function DebatePracticeCta() {
  return (
    <section
      aria-label="Luyện phản biện với AI"
      className="flex flex-col gap-3 rounded-2xl border border-brand-100 bg-gradient-to-r from-brand-50/80 to-teal-50/70 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5"
    >
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-brand-700 shadow-xs ring-1 ring-brand-100">
          <MessageSquare className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900">
            Luyện phản biện 1-1 với AI
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Chọn chủ đề và phe của bạn, AI sẽ đóng vai đối thủ phản biện để rèn tư duy phản biện.
          </p>
        </div>
      </div>
      <Link
        to="/practice/setup/debate"
        className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-2"
      >
        Luyện ngay <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </section>
  );
}
