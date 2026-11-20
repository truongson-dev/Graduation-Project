import type { ReactNode } from 'react';
import { Search } from 'lucide-react';

export interface AdminToolbarProps {
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  searchValue?: string;
  onSearchChange?: (value: string) => void;
  action?: ReactNode;
  filters?: ReactNode;
  children?: ReactNode;
  className?: string;
}

export function AdminToolbar({
  placeholder = 'Tìm kiếm...',
  value,
  onChange,
  searchValue,
  onSearchChange,
  action,
  filters,
  children,
  className = '',
}: AdminToolbarProps) {
  const actualValue = value ?? searchValue ?? '';
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChange?.(e.target.value);
    onSearchChange?.(e.target.value);
  };

  return (
    <div
      className={`flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm ${className}`}
    >
      <label className="flex h-10 min-w-[240px] flex-1 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-slate-400 focus-within:border-blue-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-blue-100 transition-colors">
        <Search className="size-4 shrink-0 text-slate-400" />
        <input
          type="text"
          value={actualValue}
          onChange={handleInputChange}
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 outline-none"
        />
      </label>

      {filters && <div className="flex flex-wrap items-center gap-2">{filters}</div>}
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
      {children}
    </div>
  );
}
