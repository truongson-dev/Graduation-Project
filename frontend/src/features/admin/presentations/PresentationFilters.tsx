import React from 'react';
import { FilterX, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';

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
}

const STATUS_OPTIONS = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'completed', label: 'Hoàn thành' },
  { value: 'processing', label: 'Đang chấm AI' },
  { value: 'pending', label: 'Chờ xử lý' },
  { value: 'failed', label: 'Lỗi chấm AI' },
];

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
}) => {
  const hasActiveFilters = Boolean(status || minScore || maxScore || dateFrom || dateTo);

  return (
    <div
      className={`flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-3 text-xs sm:gap-4 ${className}`}
    >
      <div className="flex items-center gap-1.5 font-bold text-slate-600">
        <SlidersHorizontal className="size-3.5 text-blue-600" />
        <span>Bộ lọc:</span>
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
          className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-400"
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
          className="h-8 w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-xs font-semibold text-slate-700 outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-400"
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
          className="h-8 w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center text-xs font-semibold text-slate-700 outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-400"
        />
      </div>

      {/* Khoảng ngày */}
      <div className="flex items-center gap-1.5">
        <span className="font-medium text-slate-500">Từ ngày:</span>
        <input
          type="date"
          aria-label="Ngày bắt đầu"
          value={dateFrom}
          onChange={(e) => onDateFromChange(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-400"
        />
        <span className="font-medium text-slate-500">đến:</span>
        <input
          type="date"
          aria-label="Ngày kết thúc"
          value={dateTo}
          onChange={(e) => onDateToChange(e.target.value)}
          className="h-8 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-400"
        />
      </div>

      {/* Reset button */}
      {hasActiveFilters && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onReset}
          className="ml-auto h-8 gap-1 rounded-lg px-2 text-xs font-bold text-rose-600 hover:bg-rose-50 hover:text-rose-700"
        >
          <FilterX className="size-3.5" />
          <span>Đặt lại</span>
        </Button>
      )}
    </div>
  );
};
