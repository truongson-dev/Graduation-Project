import type React from 'react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { BookOpen, Infinity as InfinityIcon, RefreshCw } from 'lucide-react';
import { EnergyIcon } from './GamificationIcons';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/core/utils/cn';

export function formatRefillTimer(milliseconds: number) {
  const totalSeconds = Math.max(0, Math.ceil(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600)
    .toString()
    .padStart(2, '0');
  const minutes = Math.floor((totalSeconds % 3600) / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (totalSeconds % 60).toString().padStart(2, '0');
  return `${hours}:${minutes}:${seconds}`;
}

interface LivesMetricPopoverProps {
  livesCount: number;
  livesMax?: number;
  livesRefillAt?: string | null;
  triggerLabel?: string;
  triggerClassName?: string;
  children: React.ReactNode;
  align?: 'start' | 'center' | 'end';
  side?: 'top' | 'bottom' | 'left' | 'right';
}

export function LivesMetricPopover({
  livesCount,
  livesMax = 5,
  livesRefillAt,
  triggerLabel,
  triggerClassName,
  children,
  align = 'end',
  side = 'bottom',
}: LivesMetricPopoverProps) {
  const [open, setOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(() => Date.now());

  const refillAtTime = livesRefillAt ? new Date(livesRefillAt).getTime() : null;
  const hasActiveCountdown = livesCount === 0 && refillAtTime !== null;

  useEffect(() => {
    if (!open || !hasActiveCountdown) return;
    setCurrentTime(Date.now());
    const intervalId = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [open, hasActiveCountdown]);

  const remainingRefillMs = refillAtTime ? Math.max(0, refillAtTime - currentTime) : 0;
  const isFull = livesCount >= livesMax;
  const chargePercent = Math.min(100, Math.max(0, (livesCount / Math.max(1, livesMax)) * 100));

  const statusHeadline = isFull
    ? 'Bạn có đầy đủ năng lượng'
    : livesCount > 0
      ? `Bạn còn ${livesCount}/${livesMax} năng lượng`
      : 'Bạn đã hết năng lượng';

  const statusSubtitle = isFull
    ? 'Tiếp tục học'
    : livesCount === 0 && remainingRefillMs > 0
      ? `Tự sạc đầy sau ${formatRefillTimer(remainingRefillMs)}`
      : 'Mỗi câu trả lời sai sẽ mất 1 năng lượng.';

  const refillRightLabel = isFull
    ? 'Đầy'
    : livesCount === 0 && remainingRefillMs > 0
      ? formatRefillTimer(remainingRefillMs)
      : '24h';

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        type="button"
        openOnHover
        delay={100}
        closeDelay={160}
        aria-label={triggerLabel ?? `${livesCount} trên ${livesMax} năng lượng`}
        className={cn('cursor-pointer touch-manipulation', triggerClassName)}
      >
        {children}
      </PopoverTrigger>

      <PopoverContent
        align={align}
        side={side}
        sideOffset={8}
        collisionPadding={12}
        className="w-[min(calc(100vw-2rem),340px)] overflow-hidden rounded-[22px] border border-slate-200/90 bg-white p-4 text-slate-800 shadow-[0_20px_44px_-14px_rgba(15,23,42,0.18)] sm:p-5"
      >
        <div className="text-center">
          <h3 className="font-display text-lg font-extrabold tracking-tight text-slate-700">
            Năng lượng
          </h3>

          <div className="mt-4 flex items-center gap-2">
            <div
              role="progressbar"
              aria-label="Mức năng lượng"
              aria-valuemin={0}
              aria-valuemax={livesMax}
              aria-valuenow={livesCount}
              className="relative h-7 min-w-0 flex-1 overflow-hidden rounded-full border border-brand-200 bg-slate-100"
            >
              <div
                className="h-full rounded-full bg-linear-to-r from-[#8ce6da] via-[#35c8c2] to-[#069c99] transition-[width] duration-300"
                style={{ width: `${chargePercent}%` }}
              />
              <span className="absolute inset-0 grid place-items-center text-xs font-extrabold text-[#124d50] tabular-nums">
                {livesCount}/{livesMax}
              </span>
            </div>
            <EnergyIcon level={chargePercent / 100} className="h-8 w-10" />
          </div>

          <p className="mt-3 text-base font-extrabold text-slate-700">{statusHeadline}</p>
          <p className="mt-1 text-pretty text-[13px] font-medium text-slate-500 tabular-nums">
            {statusSubtitle}
          </p>
        </div>

        <div className="mt-4 space-y-2.5">
          {/* Unlimited energy row */}
          <div className="flex min-h-[48px] items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-2.5 shadow-[0_2px_0_0_#e2e8f0]">
            <div className="flex min-w-0 items-center gap-3">
              <InfinityIcon className="size-6 shrink-0 text-brand-600" aria-hidden="true" />
              <span className="truncate text-xs font-extrabold tracking-wide text-slate-700 uppercase">
                Năng lượng vô hạn
              </span>
            </div>
            <span className="shrink-0 text-xs font-extrabold tracking-wide text-brand-600 uppercase">
              Sắp ra mắt
            </span>
          </div>

          {/* Auto Refill Info Row */}
          <div className="flex min-h-[48px] items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-2.5 shadow-[0_2px_0_0_#e2e8f0]">
            <div className="flex min-w-0 items-center gap-3">
              <RefreshCw
                className={cn('size-5 shrink-0', isFull ? 'text-slate-400' : 'text-brand-600')}
                aria-hidden="true"
              />
              <span
                className={cn(
                  'truncate text-xs font-extrabold tracking-wide uppercase',
                  isFull ? 'text-slate-400' : 'text-slate-700',
                )}
              >
                Sạc lại năng lượng
              </span>
            </div>
            <span
              className={cn(
                'shrink-0 text-xs font-extrabold tabular-nums',
                isFull ? 'text-slate-400' : 'text-slate-600',
              )}
            >
              {refillRightLabel}
            </span>
          </div>

          {/* Practice CTA Row */}
          <Link
            to="/practice/setup"
            onClick={() => setOpen(false)}
            className="flex min-h-[48px] items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-2.5 shadow-[0_2px_0_0_#e2e8f0] transition-colors hover-fine:hover:border-slate-300 hover-fine:hover:bg-slate-50 active:translate-y-px"
          >
            <div className="flex min-w-0 items-center gap-3">
              <BookOpen className="size-5 shrink-0 text-brand-600" aria-hidden="true" />
              <span className="text-xs font-extrabold tracking-wide text-slate-500 uppercase">
                Luyện tập để hồi phục năng lượng
              </span>
            </div>
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
