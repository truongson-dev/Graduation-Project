import { ChevronLeft, ChevronRight } from 'lucide-react';

export interface PaginationMeta {
  current_page?: number;
  last_page?: number;
  total?: number;
  per_page?: number;
}

export interface PaginationBarProps {
  currentPage?: number;
  totalPages?: number;
  total?: number;
  perPage?: number;
  meta?: PaginationMeta;
  onPageChange: (page: number) => void;
  className?: string;
}

export function PaginationBar({
  currentPage,
  totalPages,
  total,
  perPage: _perPage,
  meta,
  onPageChange,
  className = '',
}: PaginationBarProps) {
  const current = currentPage ?? meta?.current_page ?? 1;
  const last = totalPages ?? meta?.last_page ?? 1;
  const totalItems = total ?? meta?.total;

  if (last <= 1 && (!totalItems || totalItems === 0)) {
    return null;
  }

  const pages: (number | string)[] = [];
  if (last <= 7) {
    for (let i = 1; i <= last; i++) {
      pages.push(i);
    }
  } else {
    pages.push(1);
    if (current > 3) pages.push('...');
    const start = Math.max(2, current - 1);
    const end = Math.min(last - 1, current + 1);
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    if (current < last - 2) pages.push('...');
    pages.push(last);
  }

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs sm:px-6 ${className}`}
    >
      <div className="text-xs text-slate-500">
        Hiển thị trang <span className="font-bold text-slate-700">{current}</span> /{' '}
        <span className="font-bold text-slate-700">{last}</span>
        {typeof totalItems === 'number' && (
          <span className="ml-2 text-slate-400">({totalItems} kết quả)</span>
        )}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label="Trang trước"
          disabled={current <= 1}
          onClick={() => onPageChange(current - 1)}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
        >
          <ChevronLeft className="size-4" />
        </button>

        {pages.map((p, index) => {
          if (typeof p === 'string') {
            return (
              <span key={`dots-${index}`} className="px-1 text-xs text-slate-400">
                {p}
              </span>
            );
          }
          const isActive = p === current;
          return (
            <button
              key={p}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onPageChange(p)}
              className={`flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-xs font-bold transition-colors ${
                isActive
                  ? 'bg-primary text-primary-foreground shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {p}
            </button>
          );
        })}

        <button
          type="button"
          aria-label="Trang sau"
          disabled={current >= last}
          onClick={() => onPageChange(current + 1)}
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 transition-colors"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
    </div>
  );
}
