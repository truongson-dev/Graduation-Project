import type React from 'react';
import { FilterX, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export interface PresentationFiltersProps {
  status: string;
  onStatusChange: (status: string) => void;
  minScore: string;
  onMinScoreChange: (score: string) => void;
  maxScore: string;
  onMaxScoreChange: (score: string) => void;
  dateFrom: string;
  onDateFromChange: (date: string) => void;
  dateTo: string;
  onDateToChange: (date: string) => void;
  onReset: () => void;
  className?: string;
  /** Hiển thị gọn bên trong thanh công cụ DataTable (bỏ khung thẻ, input thấp hơn). */
  embedded?: boolean;
  /** Cho phép ẩn nút đặt lại khi DataTable đã có nút đặt lại chung. */
  showReset?: boolean;
}

const STATUS_OPTIONS = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'completed', label: 'Hoàn thành' },
  { value: 'processing', label: 'Đang chấm AI' },
  { value: 'pending', label: 'Chờ xử lý' },
  { value: 'failed', label: 'Lỗi chấm AI' },
];

const baseInputClassName =
  'rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100';

export const PresentationFilters: React.FC<PresentationFiltersProps> = ({
  status,
  onStatusChange,
  minScore,
  onMinScoreChange,
  maxScore,
  onMaxScoreChange,
  dateFrom,
  onDateFromChange,
  dateTo,
  onDateToChange,
  onReset,
  className = '',
  embedded = false,
  showReset = true,
}) => {
  const activeFilterCount = [status, minScore, maxScore, dateFrom, dateTo].filter(Boolean).length;
  const hasActiveFilters = activeFilterCount > 0;
  const inputClassName = `${baseInputClassName} ${embedded ? 'h-8' : 'h-9'}`;

  return (
    <div
      role="group"
      aria-label="Bộ lọc phiên thuyết trình"
      className={
        embedded
          ? `flex flex-wrap items-center gap-2 text-xs sm:gap-3 ${className}`
          : `flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 text-xs shadow-xs sm:gap-4 ${className}`
      }
    >
      <div className="flex items-center gap-1.5 font-bold text-slate-700">
        <SlidersHorizontal className="size-3.5 text-[#1447e6]" aria-hidden="true" />
        <span>Bộ lọc</span>
        {hasActiveFilters && (
          <Badge
            variant="secondary"
            className="border border-blue-200/60 bg-blue-50 px-1.5 py-0 text-[10px] font-bold text-blue-700 tabular-nums"
          >
            {activeFilterCount}
          </Badge>
        )}
      </div>

      {/* Trạng thái */}
      <div className="flex items-center gap-1.5">
        <label htmlFor="filter-status" className="font-medium text-slate-500">
          Trạng thái:
        </label>
        <select
          id="filter-status"
          aria-label="Chọn trạng thái phiên thuyết trình"
          value={status}
          onChange={(e) => onStatusChange(e.target.value)}
          className={`${inputClassName} cursor-pointer pr-7`}
        >
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Thang điểm */}
      <div className="flex items-center gap-1.5">
        <span className="font-medium text-slate-500">Điểm:</span>
        <input
          type="number"
          min="0"
          max="100"
          placeholder="Min"
          aria-label="Điểm tối thiểu"
          value={minScore}
          onChange={(e) => onMinScoreChange(e.target.value)}
          className={`${inputClassName} w-[68px] text-center tabular-nums`}
        />
        <span className="text-slate-400">-</span>
        <input
          type="number"
          min="0"
          max="100"
          placeholder="Max"
          aria-label="Điểm tối đa"
          value={maxScore}
          onChange={(e) => onMaxScoreChange(e.target.value)}
          className={`${inputClassName} w-[68px] text-center tabular-nums`}
        />
      </div>

      {/* Khoảng ngày */}
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-medium text-slate-500">Từ ngày:</span>
        <input
          type="date"
          aria-label="Ngày bắt đầu"
          value={dateFrom}
          onChange={(e) => onDateFromChange(e.target.value)}
          className={`${inputClassName} tabular-nums`}
        />
        <span className="font-medium text-slate-500">đến:</span>
        <input
          type="date"
          aria-label="Ngày kết thúc"
          value={dateTo}
          onChange={(e) => onDateToChange(e.target.value)}
          className={`${inputClassName} tabular-nums`}
        />
      </div>

      {/* Reset button */}
      {showReset && hasActiveFilters && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onReset}
          aria-label="Đặt lại bộ lọc"
          className="ml-auto h-8 shrink-0 cursor-pointer gap-1 rounded-lg px-2 text-xs font-bold text-rose-600 hover:bg-rose-50 hover:text-rose-700"
        >
          <FilterX className="size-3.5" aria-hidden="true" />
          <span>Đặt lại</span>
        </Button>
      )}
    </div>
  );
};
