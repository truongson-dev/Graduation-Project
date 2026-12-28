import { useEffect, useRef, useState } from 'react';
import { Clock } from 'lucide-react';
import { cn } from '@/core/utils/cn';

export interface DebateTimerProps {
  deadlineAt?: string | null;
  remainingSeconds?: number | null;
  label?: string;
  onExpire?: () => void;
  onRemainingChange?: (seconds: number) => void;
  warningThreshold?: number;
  className?: string;
}

function resolveTarget(deadlineAt?: string | null, remainingSeconds?: number | null): number | null {
  if (deadlineAt) {
    const parsed = new Date(deadlineAt).getTime();
    if (Number.isFinite(parsed)) return parsed;
  }

  if (remainingSeconds !== undefined && remainingSeconds !== null) {
    return Date.now() + Math.max(0, remainingSeconds) * 1000;
  }

  return null;
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (safe % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

export function DebateTimer({
  deadlineAt,
  remainingSeconds,
  label = 'Thời gian còn lại',
  onExpire,
  onRemainingChange,
  warningThreshold = 30,
  className,
}: DebateTimerProps) {
  const [targetTimestamp, setTargetTimestamp] = useState<number | null>(() =>
    resolveTarget(deadlineAt, remainingSeconds),
  );
  const [secondsLeft, setSecondsLeft] = useState(() => {
    const target = resolveTarget(deadlineAt, remainingSeconds);
    return target === null ? 0 : Math.max(0, Math.ceil((target - Date.now()) / 1000));
  });
  const onExpireRef = useRef(onExpire);
  const onRemainingChangeRef = useRef(onRemainingChange);
  const expiryHandledRef = useRef(false);

  onExpireRef.current = onExpire;
  onRemainingChangeRef.current = onRemainingChange;

  useEffect(() => {
    const target = resolveTarget(deadlineAt, remainingSeconds);
    expiryHandledRef.current = false;
    setTargetTimestamp(target);
  }, [deadlineAt, remainingSeconds]);

  useEffect(() => {
    if (targetTimestamp === null) return;

    const tick = () => {
      const next = Math.max(0, Math.ceil((targetTimestamp - Date.now()) / 1000));
      setSecondsLeft(next);
      onRemainingChangeRef.current?.(next);

      if (next <= 0 && !expiryHandledRef.current) {
        expiryHandledRef.current = true;
        onExpireRef.current?.();
      }
    };

    tick();
    const interval = window.setInterval(tick, 500);
    return () => window.clearInterval(interval);
  }, [targetTimestamp]);

  if (targetTimestamp === null) return null;

  const isWarning = secondsLeft > 0 && secondsLeft <= warningThreshold;
  const isExpired = secondsLeft <= 0;

  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold tabular-nums',
        isExpired
          ? 'border-rose-200 bg-rose-50 text-rose-700'
          : isWarning
            ? 'border-amber-200 bg-amber-50 text-amber-800'
            : 'border-slate-200 bg-white text-slate-700',
        className,
      )}
      role="timer"
      aria-label={`${label}: ${formatCountdown(secondsLeft)}`}
    >
      <Clock className="size-4" aria-hidden="true" />
      <span>{formatCountdown(secondsLeft)}</span>
    </div>
  );
}
