import type React from 'react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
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

function HeartGlyph({ active, className }: { active: boolean; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={cn(
        'size-6 shrink-0 transition-transform',
        active ? 'text-[#ff4b4b] drop-shadow-[0_2px_6px_rgba(255,75,75,0.28)]' : 'text-slate-200',
        className,
      )}
      fill="currentColor"
    >
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  );
}

function UnlimitedHeartIcon() {
  return (
    <svg viewBox="0 0 28 28" className="size-6 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id="softskill-unlimited-heart" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="50%" stopColor="#22c55e" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
      </defs>
      <path
        d="M14 24.2l-1.6-1.45C6.7 17.6 3 14.2 3 10.1 3 6.75 5.65 4.1 9 4.1c1.9 0 3.7.88 5 2.28 1.3-1.4 3.1-2.28 5-2.28 3.35 0 6 2.65 6 6 0 4.1-3.7 7.5-9.4 12.65L14 24.2z"
        fill="url(#softskill-unlimited-heart)"
      />
      <path
        d="M9.6 13.8c-1.1 0-1.9-.8-1.9-1.8s.8-1.8 1.9-1.8c1.4 0 2.5 1.8 4.4 1.8 1.9 0 3-1.8 4.4-1.8 1.1 0 1.9.8 1.9 1.8s-.8 1.8-1.9 1.8c-1.4 0-2.5-1.8-4.4-1.8-1.9 0-3 1.8-4.4 1.8z"
        fill="none"
        stroke="#ffffff"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function RefillHeartIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cn('size-6 shrink-0', active ? 'text-rose-400' : 'text-slate-300')}
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M12 20.5l-1.35-1.22C5.8 14.88 2.6 11.98 2.6 8.45 2.6 5.56 4.86 3.3 7.75 3.3c1.64 0 3.22.77 4.25 1.98C13.03 4.07 14.61 3.3 16.25 3.3c2.89 0 5.15 2.26 5.15 5.15 0 3.53-3.2 6.43-8.05 10.83L12 20.5z"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M12 17.5l-.9-.82C7.6 13.5 5.3 11.4 5.3 8.85c0-1.6 1.25-2.85 2.85-2.85 1.05 0 2.04.53 2.6 1.38L12 9.1l1.25-1.72c.56-.85 1.55-1.38 2.6-1.38 1.6 0 2.85 1.25 2.85 2.85 0 2.55-2.3 4.65-5.8 7.83L12 17.5z"
        fill="currentColor"
        opacity="0.7"
      />
    </svg>
  );
}

function PracticeHeartIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-6 shrink-0 text-slate-300" aria-hidden="true">
      <path
        d="M12 20.5l-1.35-1.22C5.8 14.88 2.6 11.98 2.6 8.45 2.6 5.56 4.86 3.3 7.75 3.3c1.64 0 3.22.77 4.25 1.98C13.03 4.07 14.61 3.3 16.25 3.3c2.89 0 5.15 2.26 5.15 5.15 0 3.53-3.2 6.43-8.05 10.83L12 20.5z"
        fill="currentColor"
      />
      <circle cx="9.2" cy="8.4" r="1.35" fill="#ffffff" />
    </svg>
  );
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

  const statusHeadline = isFull
    ? 'Bạn có đầy đủ trái tim'
    : livesCount > 0
      ? `Bạn còn ${livesCount}/${livesMax} trái tim`
      : 'Bạn đã hết trái tim';

  const statusSubtitle = isFull
    ? 'Tiếp tục học'
    : livesCount === 0 && remainingRefillMs > 0
      ? `Tự động hồi đầy sau ${formatRefillTimer(remainingRefillMs)}`
      : 'Giữ tim khi làm bài hoặc luyện tập mỗi ngày';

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
        aria-label={triggerLabel ?? `${livesCount} trên ${livesMax} tim`}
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
            Trái tim
          </h3>

          <div
            className="mt-3 flex items-center justify-center gap-2"
            aria-label={`Trạng thái: ${livesCount} trên ${livesMax} trái tim`}
          >
            {Array.from({ length: livesMax }, (_, index) => (
              <HeartGlyph key={index} active={index < livesCount} />
            ))}
          </div>

          <p className="mt-3 text-base font-extrabold text-slate-700">{statusHeadline}</p>
          <p className="mt-1 text-pretty text-[13px] font-medium text-slate-500 tabular-nums">
            {statusSubtitle}
          </p>
        </div>

        <div className="mt-4 space-y-2.5">
          {/* Unlimited Hearts Row */}
          <div className="flex min-h-[48px] items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-2.5 shadow-[0_2px_0_0_#e2e8f0]">
            <div className="flex min-w-0 items-center gap-3">
              <UnlimitedHeartIcon />
              <span className="truncate text-xs font-extrabold tracking-wide text-slate-700 uppercase">
                Trái tim vô hạn
              </span>
            </div>
            <span className="shrink-0 text-xs font-extrabold tracking-wide text-[#d946ef] uppercase">
              Sắp ra mắt
            </span>
          </div>

          {/* Auto Refill Info Row */}
          <div className="flex min-h-[48px] items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-2.5 shadow-[0_2px_0_0_#e2e8f0]">
            <div className="flex min-w-0 items-center gap-3">
              <RefillHeartIcon active={!isFull} />
              <span
                className={cn(
                  'truncate text-xs font-extrabold tracking-wide uppercase',
                  isFull ? 'text-slate-400' : 'text-slate-700',
                )}
              >
                Hồi phục trái tim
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
              <PracticeHeartIcon />
              <span className="text-xs font-extrabold tracking-wide text-slate-500 uppercase">
                Luyện tập để hồi phục trái tim
              </span>
            </div>
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  );
}
