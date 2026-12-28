import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AlertTriangle, Loader2, Send, SkipForward } from 'lucide-react';
import { cn } from '@/core/utils/cn';
import { DebateTimer } from './DebateTimer';
import { PHASE_LABELS, SIDE_LABELS, type DebateTurn } from '../types';

interface DebateTurnComposerProps {
  turn: DebateTurn;
  maxInputChars: number;
  isSubmitting: boolean;
  isSkipping: boolean;
  error?: string | null;
  onSubmit: (content: string) => void | Promise<void>;
  onSkip: () => void | Promise<void>;
}

export function DebateTurnComposer({
  turn,
  maxInputChars,
  isSubmitting,
  isSkipping,
  error,
  onSubmit,
  onSkip,
}: DebateTurnComposerProps) {
  const [draft, setDraft] = useState('');
  const [remaining, setRemaining] = useState<number | null>(turn.remaining_seconds);
  const initialRemainingRef = useRef<number | null>(
    turn.remaining_seconds ??
      (turn.deadline_at
        ? (new Date(turn.deadline_at).getTime() - Date.now()) / 1000
        : null),
  );
  const resumeOvertime = initialRemainingRef.current !== null && initialRemainingRef.current <= 0;
  const expiredHandledRef = useRef(false);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  useEffect(() => {
    expiredHandledRef.current = false;
  }, [turn.id]);

  const handleExpire = () => {
    if (resumeOvertime || expiredHandledRef.current) return;
    expiredHandledRef.current = true;
    const trimmed = draftRef.current.trim();
    if (trimmed !== '') {
      void onSubmit(trimmed);
    } else {
      void onSkip();
    }
  };

  const trimmed = draft.trim();
  const isOverLimit = draft.length > maxInputChars;
  const canSubmit = !isSubmitting && !isSkipping && trimmed.length > 0 && !isOverLimit;
  const isWarning = !resumeOvertime && remaining !== null && remaining > 0 && remaining <= 30;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    void onSubmit(trimmed);
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wide text-brand-700 uppercase">
            Lượt của bạn
          </p>
          <h2 className="mt-0.5 font-display text-lg font-semibold text-slate-900">
            Lượt {turn.turn_index} · {PHASE_LABELS[turn.phase]} · {SIDE_LABELS[turn.side]}
          </h2>
        </div>
        <DebateTimer
          deadlineAt={turn.deadline_at}
          remainingSeconds={turn.remaining_seconds}
          label={`Thời gian lượt ${turn.turn_index}`}
          onExpire={handleExpire}
          onRemainingChange={setRemaining}
        />
      </div>

      {resumeOvertime ? (
        <div
          role="status"
          className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>
            Lượt này đã quá thời gian quy định nhưng phiên vẫn còn hiệu lực. Bạn có thể nộp tiếp nội
            dung; lượt sẽ được đánh dấu là nộp quá giờ.
          </span>
        </div>
      ) : isWarning ? (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900"
        >
          <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>Sắp hết giờ! Hệ thống sẽ tự nộp bản nháp hiện có (hoặc ghi nhận bỏ trống nếu trống).</span>
        </div>
      ) : null}

      <label htmlFor="debate-turn-content" className="mt-4 block text-sm font-medium text-slate-700">
        Nội dung lập luận
      </label>
      <textarea
        id="debate-turn-content"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        disabled={isSubmitting || isSkipping}
        rows={6}
        placeholder="Nhập luận điểm, lý lẽ và ví dụ của bạn..."
        className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm leading-relaxed text-slate-800 outline-none transition-shadow placeholder:text-slate-400 focus:border-brand-400 focus:ring-2 focus:ring-brand-100 disabled:bg-slate-50"
      />

      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className={cn(isOverLimit ? 'font-semibold text-rose-600' : 'text-slate-500')}>
          {draft.length}/{maxInputChars} ký tự
        </span>
        <span className="text-slate-500">
          {resumeOvertime ? 'Bạn vẫn có thể nộp tiếp lượt này.' : 'Nộp đủ 3 lượt (mỗi lượt ≥ 80 ký tự) để nhận XP.'}
        </span>
      </div>

      {isOverLimit ? (
        <p className="mt-2 text-xs font-medium text-rose-600" role="alert">
          Nội dung vượt quá giới hạn {maxInputChars} ký tự.
        </p>
      ) : null}

      {error ? (
        <p className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={() => void onSkip()}
          disabled={isSubmitting || isSkipping}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSkipping ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <SkipForward className="size-4" aria-hidden="true" />
          )}
          Bỏ lượt
        </button>
        <button
          type="submit"
          disabled={!canSubmit}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="size-4" aria-hidden="true" />
          )}
          Gửi lượt
        </button>
      </div>
    </form>
  );
}
