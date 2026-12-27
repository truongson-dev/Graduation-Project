import { EnergyIcon } from './GamificationIcons';
import React, { useEffect, useState } from 'react';
import { Clock, Loader2, RotateCcw } from 'lucide-react';
import { formatRefillTimer } from './LivesMetricPopover';

export function useRefillCountdown(targetIso?: string | null): number {
  const target = targetIso ? new Date(targetIso).getTime() : 0;
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!target || target <= Date.now()) return;
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [target]);

  if (!target) return 0;
  return Math.max(0, target - Math.max(now, Date.now() - 1000));
}

interface OutOfLivesPanelProps {
  livesCount: number;
  livesMax: number;
  refillAt?: string | null;
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryLabel?: string;
  canRetry?: boolean;
  isRetrying?: boolean;
  onExit?: () => void;
  exitLabel?: string;
  testId?: string;
}

export const OutOfLivesPanel: React.FC<OutOfLivesPanelProps> = ({
  livesCount,
  livesMax,
  refillAt,
  title = 'Bạn đã hết năng lượng',
  description = 'Mỗi câu trả lời sai trừ 1 năng lượng. Bạn cần đợi năng lượng hồi phục để tiếp tục làm bài tập.',
  onRetry,
  retryLabel = 'Làm lại bài tập',
  canRetry = true,
  isRetrying = false,
  onExit,
  exitLabel = 'Quay lại bài học',
  testId = 'exercise-out-of-lives',
}) => {
  const remainingMs = useRefillCountdown(refillAt);

  return (
    <div
      data-testid={testId}
      className="rounded-2xl border border-rose-200 bg-rose-50/70 px-4 py-5 text-center sm:px-6"
    >
      <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-white text-rose-500 shadow-xs">
        <EnergyIcon level={0} className="h-7 w-9" />
      </span>
      <h3 className="mt-3 text-base font-extrabold text-rose-900">{title}</h3>
      <p className="mt-1 text-xs leading-relaxed text-rose-800 sm:text-sm">{description}</p>
      <div className="mt-3 inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-bold text-rose-700">
        <Clock className="size-4" aria-hidden="true" />
        {remainingMs > 0 ? (
          <span className="tabular-nums">
            Năng lượng hồi phục sau {formatRefillTimer(remainingMs)}
          </span>
        ) : (
          <span>Năng lượng đã sẵn sàng hồi phục</span>
        )}
      </div>
      <p className="mt-2 text-xs font-semibold text-rose-600">
        0/{livesMax} năng lượng còn lại · Hồi đầy sau 24 giờ
      </p>
      {(onRetry || onExit) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
            >
              {exitLabel}
            </button>
          )}
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              disabled={!canRetry || isRetrying}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition hover:bg-primary-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isRetrying ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RotateCcw className="size-3.5" aria-hidden="true" />
              )}
              {retryLabel}
            </button>
          )}
        </div>
      )}
      {onRetry && !canRetry && livesCount <= 0 && (
        <p className="mt-2 text-xs text-rose-500">Nút làm lại sẽ bật khi đồng hồ về 00:00:00.</p>
      )}
    </div>
  );
};
