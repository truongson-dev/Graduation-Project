import type { ReactNode } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { cn } from 'cn';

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
      className={cn(
        'flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm',
        className,
      )}
    >
      <div className="relative min-w-[240px] flex-1">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <Input
          type="text"
          value={actualValue}
          onChange={handleInputChange}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-10 rounded-xl border-slate-200 bg-slate-50 pl-9 text-xs text-slate-800 placeholder:text-slate-400 focus-visible:border-blue-500 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-blue-100"
        />
      </div>

      {filters && <div className="flex flex-wrap items-center gap-2">{filters}</div>}
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
      {children}
    </div>
  );
}
