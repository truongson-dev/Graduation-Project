import { Check, Circle, Loader2, MinusCircle, XCircle } from 'lucide-react';
import { cn } from '@/core/utils/cn';
import {
  PHASE_LABELS,
  SIDE_LABELS,
  type DebateSessionStatus,
  type DebateTurn,
} from '../types';

interface DebateStepperProps {
  turns: DebateTurn[];
  currentTurnIndex: number;
  sessionStatus: DebateSessionStatus;
}

function TurnStatusIcon({ turn, isActive }: { turn: DebateTurn; isActive: boolean }) {
  if (turn.status === 'completed') {
    return <Check className="size-3.5" aria-hidden="true" />;
  }
  if (turn.status === 'skipped') {
    return <MinusCircle className="size-3.5" aria-hidden="true" />;
  }
  if (turn.status === 'failed') {
    return <XCircle className="size-3.5" aria-hidden="true" />;
  }
  if (turn.status === 'generating' || isActive) {
    return <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />;
  }
  return <Circle className="size-3" aria-hidden="true" />;
}

export function DebateStepper({ turns, currentTurnIndex, sessionStatus }: DebateStepperProps) {
  const sorted = [...turns].sort((a, b) => a.turn_index - b.turn_index);

  return (
    <ol
      className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6"
      aria-label="Tiến trình 6 lượt tranh biện"
    >
      {sorted.map((turn) => {
        const isActive = sessionStatus === 'in_progress' && turn.turn_index === currentTurnIndex;
        const isDone = turn.status === 'completed';
        const isSkipped = turn.status === 'skipped';
        const isFailed = turn.status === 'failed';

        return (
          <li
            key={turn.turn_index}
            aria-current={isActive ? 'step' : undefined}
            className={cn(
              'rounded-xl border p-2.5 text-xs transition-colors',
              isActive
                ? 'border-brand-300 bg-brand-50/80 text-brand-900 shadow-sm'
                : isDone
                  ? 'border-emerald-100 bg-emerald-50/50 text-slate-700'
                  : isFailed
                    ? 'border-rose-200 bg-rose-50/60 text-rose-800'
                    : isSkipped
                      ? 'border-slate-200 bg-slate-50 text-slate-500'
                      : 'border-slate-200 bg-white text-slate-600',
            )}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="font-bold">Lượt {turn.turn_index}</span>
              <span
                className={cn(
                  'flex size-5 items-center justify-center rounded-full',
                  isDone
                    ? 'bg-emerald-100 text-emerald-700'
                    : isFailed
                      ? 'bg-rose-100 text-rose-700'
                      : isActive
                        ? 'bg-brand-600 text-white'
                        : 'bg-slate-100 text-slate-500',
                )}
              >
                <TurnStatusIcon turn={turn} isActive={isActive} />
              </span>
            </div>
            <p className="mt-1 font-semibold">{PHASE_LABELS[turn.phase] ?? turn.phase}</p>
            <p className="mt-0.5 truncate text-[11px] opacity-80">{SIDE_LABELS[turn.side]}</p>
            <p className="mt-1 text-[11px] font-medium opacity-75">
              {turn.speaker === 'learner' ? 'Bạn' : 'AI đối thủ'}
              {turn.status === 'skipped' ? ' · Bỏ trống' : ''}
            </p>
          </li>
        );
      })}
    </ol>
  );
}
