import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import {
  AlertTriangle,
  ArrowLeft,
  MessageSquare,
  CheckCircle2,
  Clock,
  History,
  Loader2,
  RotateCcw,
  User,
  XCircle,
} from 'lucide-react';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';
import { ConfirmDialog } from '@/features/admin/components/ConfirmDialog';
import { getApiError } from '@/core/api/client';
import { cn } from '@/core/utils/cn';
import { useQueryClient } from '@tanstack/react-query';
import {
  debateSessionQueryKey,
  useCancelDebateSession,
  useDebateConfig,
  useDebateSession,
  useRetryDebateSession,
  useSkipDebateTurn,
  useStartDebateSession,
  useSubmitDebateTurn,
} from '../api/debate';
import { useDebateStream } from '../hooks/useDebateStream';
import { DebateStepper } from '../components/DebateStepper';
import { DebateTimer } from '../components/DebateTimer';
import { DebateTurnComposer } from '../components/DebateTurnComposer';
import {
  PHASE_LABELS,
  SESSION_STATUS_LABELS,
  SIDE_LABELS,
  type DebateSseEvent,
  type DebateTurn,
} from '../types';

function TurnBubble({
  turn,
  learnerLabel,
}: {
  turn: DebateTurn;
  learnerLabel: string;
}) {
  const isLearner = turn.speaker === 'learner';
  const isSkipped = turn.status === 'skipped';

  return (
    <article
      className={cn(
        'flex gap-3',
        isLearner ? 'sm:flex-row' : 'sm:flex-row-reverse',
      )}
      aria-label={`${isLearner ? 'Người học' : 'AI đối thủ'} - lượt ${turn.turn_index}`}
    >
      <div
        className={cn(
          'mt-0.5 grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold',
          isLearner ? 'bg-brand-100 text-brand-800' : 'bg-slate-200 text-slate-700',
        )}
        aria-hidden="true"
      >
        {isLearner ? <User className="size-4" /> : <MessageSquare className="size-4" strokeWidth={1.8} />}
      </div>
      <div
        className={cn(
          'max-w-[85%] rounded-2xl border px-4 py-3 shadow-xs',
          isLearner
            ? 'border-brand-100 bg-brand-50/60'
            : 'border-slate-200 bg-white',
        )}
      >
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500">
          <span className="text-slate-700">
            {isLearner ? learnerLabel : 'AI đối thủ'}
          </span>
          <span>· Lượt {turn.turn_index}</span>
          <span>· {PHASE_LABELS[turn.phase]}</span>
          <span
            className={cn(
              'rounded-full px-2 py-0.5',
              turn.side === 'pro'
                ? 'bg-blue-100 text-blue-800'
                : 'bg-rose-100 text-rose-800',
            )}
          >
            {SIDE_LABELS[turn.side]}
          </span>
          {turn.was_overtime ? (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">Nộp quá giờ</span>
          ) : null}
          {turn.moderation_flags && turn.moderation_flags.length > 0 ? (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">
              Cảnh báo thái độ nhẹ
            </span>
          ) : null}
        </div>
        {isSkipped ? (
          <p className="mt-1.5 text-sm text-slate-500 italic">Lượt này đã được ghi nhận bỏ trống.</p>
        ) : (
          <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-wrap text-slate-800">
            {turn.content ?? ''}
          </p>
        )}
      </div>
    </article>
  );
}

export function DebateSessionPage() {
  const { id = '' } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const sessionQuery = useDebateSession(id);
  const configQuery = useDebateConfig();
  const startMutation = useStartDebateSession();
  const submitMutation = useSubmitDebateTurn();
  const skipMutation = useSkipDebateTurn();
  const cancelMutation = useCancelDebateSession();
  const retryMutation = useRetryDebateSession();
  const { stream, stop, isStreaming, error: streamNetworkError } = useDebateStream();

  const [streamText, setStreamText] = useState('');
  const [streamError, setStreamError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [composerError, setComposerError] = useState<string | null>(null);
  const [confirmCancelOpen, setConfirmCancelOpen] = useState(false);
  const autoStreamedKeyRef = useRef<string | null>(null);

  const session = sessionQuery.data;
  const turns = useMemo(
    () => (session ? [...session.turns].sort((a, b) => a.turn_index - b.turn_index) : []),
    [session],
  );
  const currentTurn = turns.find((turn) => turn.turn_index === session?.current_turn_index) ?? null;
  const maxInputChars = configQuery.data?.limits.max_input_chars ?? 2000;

  useEffect(() => {
    if (session?.status === 'completed') {
      navigate(`/practice/debate/${session.id}/review`, { replace: true });
    }
  }, [navigate, session?.id, session?.status]);

  useEffect(() => () => stop(), [stop]);

  useEffect(() => {
    if (!session || (session.status !== 'preparing' && session.status !== 'in_progress')) {
      return;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [session]);

  const handleStart = useCallback(async () => {
    setActionError(null);
    try {
      await startMutation.mutateAsync(id);
    } catch (error) {
      setActionError(getApiError(error, 'Không thể bắt đầu phiên tranh biện. Vui lòng thử lại.').message);
    }
  }, [id, startMutation]);

  const runAiStream = useCallback(async () => {
    setStreamText('');
    setStreamError(null);

    await stream(id, {
      onEvent: (event: DebateSseEvent) => {
        if (event.type === 'text_delta') {
          setStreamText((previous) => previous + event.delta);
          return;
        }

        if (event.type === 'error') {
          setStreamError(event.message);
          void queryClient.invalidateQueries({ queryKey: debateSessionQueryKey(id) });
          return;
        }

        if (event.type === 'done') {
          setStreamText('');
          setStreamError(null);
          void queryClient.invalidateQueries({ queryKey: debateSessionQueryKey(id) });
        }
      },
    });
  }, [id, queryClient, stream]);

  useEffect(() => {
    if (session?.status !== 'in_progress' || !currentTurn) return;
    if (currentTurn.speaker !== 'ai' || currentTurn.status !== 'pending') return;
    const key = `${session.id}:${currentTurn.turn_index}`;
    if (autoStreamedKeyRef.current === key) return;
    autoStreamedKeyRef.current = key;
    void runAiStream();
  }, [currentTurn, runAiStream, session]);

  const handleSubmitTurn = async (content: string) => {
    setComposerError(null);
    try {
      await submitMutation.mutateAsync({ id, content });
      setStreamText('');
    } catch (error) {
      setComposerError(getApiError(error, 'Không thể gửi lượt của bạn. Vui lòng thử lại.').message);
    }
  };

  const handleSkipTurn = async () => {
    setComposerError(null);
    try {
      await skipMutation.mutateAsync(id);
    } catch (error) {
      setComposerError(getApiError(error, 'Không thể bỏ qua lượt này. Vui lòng thử lại.').message);
    }
  };

  const handleConfirmCancel = async () => {
    setActionError(null);
    try {
      await cancelMutation.mutateAsync(id);
      setConfirmCancelOpen(false);
      navigate('/practice/debate/history');
    } catch (error) {
      setConfirmCancelOpen(false);
      setActionError(getApiError(error, 'Không thể hủy phiên tranh biện. Vui lòng thử lại.').message);
    }
  };

  const handleRetrySession = async () => {
    setActionError(null);
    try {
      await retryMutation.mutateAsync(id);
    } catch (error) {
      setActionError(getApiError(error, 'Không thể gửi lại phiên chấm điểm. Vui lòng thử lại.').message);
    }
  };

  const handleRetryAiTurn = () => {
    setStreamError(null);
    autoStreamedKeyRef.current = `${id}:${currentTurn?.turn_index ?? 0}`;
    void runAiStream();
  };

  if (sessionQuery.isLoading) {
    return (
      <StudentPageLayout active="/practice/setup" title="Phản biện với AI" maxWidth="max-w-6xl">
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Đang tải phiên tranh biện...
        </div>
      </StudentPageLayout>
    );
  }

  if (sessionQuery.isError || !session) {
    return (
      <StudentPageLayout active="/practice/setup" title="Phản biện với AI" maxWidth="max-w-6xl">
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
          Không thể tải phiên tranh biện hoặc bạn không có quyền truy cập phiên này.
          <div className="mt-3">
            <Link to="/practice/debate/history" className="font-semibold underline">
              Quay lại lịch sử
            </Link>
          </div>
        </div>
      </StudentPageLayout>
    );
  }

  const learnerLabel = `Bạn (${SIDE_LABELS[session.learner_side]})`;
  const finishedTurns = turns.filter(
    (turn) =>
      turn.status === 'completed' ||
      turn.status === 'skipped' ||
      (turn.speaker === 'ai' && turn.status === 'failed'),
  );
  const hasOvertimeTurn = turns.some((turn) => turn.speaker === 'learner' && turn.was_overtime);
  const showAiLiveBubble =
    session.status === 'in_progress' &&
    currentTurn?.speaker === 'ai' &&
    (isStreaming || streamText !== '' || currentTurn.status === 'generating');
  const aiErrorMessage = streamError ?? streamNetworkError;
  const isOpenSession = session.status === 'preparing' || session.status === 'in_progress';

  return (
    <StudentPageLayout active="/practice/setup" title="Phản biện với AI" maxWidth="max-w-6xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/practice/debate/history"
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Lịch sử phản biện
        </Link>
        {isOpenSession ? (
          <button
            type="button"
            onClick={() => setConfirmCancelOpen(true)}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-rose-200 bg-white px-3 text-xs font-semibold text-rose-600 hover:bg-rose-50"
          >
            <XCircle className="size-4" aria-hidden="true" />
            Hủy phiên
          </button>
        ) : null}
      </div>

      <header className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span className="rounded-full bg-brand-50 px-2.5 py-1 text-brand-700">
                {session.language === 'vi' ? 'Tiếng Việt' : 'English'}
              </span>
              <span
                className={cn(
                  'rounded-full px-2.5 py-1',
                  session.learner_side === 'pro'
                    ? 'bg-blue-100 text-blue-800'
                    : 'bg-rose-100 text-rose-800',
                )}
              >
                Phe của bạn: {SIDE_LABELS[session.learner_side]}
              </span>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
                {SESSION_STATUS_LABELS[session.status]}
              </span>
            </div>
            <h1 className="font-display mt-2 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
              {session.topic_text}
            </h1>
          </div>
        </div>

        {hasOvertimeTurn ? (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs text-amber-900">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>Có lượt được nộp sau thời gian quy định và đã được đánh dấu quá giờ.</span>
          </div>
        ) : null}

        {actionError ? (
          <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
            {actionError}
          </p>
        ) : null}

        <div className="mt-4">
          <DebateStepper
            turns={turns}
            currentTurnIndex={session.current_turn_index}
            sessionStatus={session.status}
          />
        </div>
      </header>

      {session.status === 'preparing' ? (
        <section className="mt-5 rounded-2xl border border-brand-100 bg-gradient-to-br from-white to-brand-50/50 p-5 shadow-sm sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold tracking-wide text-brand-700 uppercase">Thời gian chuẩn bị</p>
              <h2 className="font-display mt-1 text-xl font-semibold text-slate-900">
                Sẵn sàng lập luận cho phe {SIDE_LABELS[session.learner_side]}
              </h2>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-slate-600">
                Ghi lại các luận điểm và ví dụ bạn muốn dùng. Khi hết giờ chuẩn bị hoặc bấm bắt đầu
                ngay, lượt 1 sẽ mở và đồng hồ lượt của bạn bắt đầu.
              </p>
            </div>
            <DebateTimer
              deadlineAt={session.prep_ends_at}
              remainingSeconds={session.prep_remaining_seconds}
              label="Thời gian chuẩn bị"
              onExpire={() => {
                if (!startMutation.isPending) void handleStart();
              }}
            />
          </div>
          <button
            type="button"
            onClick={() => void handleStart()}
            disabled={startMutation.isPending}
            className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary-2 disabled:opacity-50"
          >
            {startMutation.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            ) : (
              <Clock className="size-4" aria-hidden="true" />
            )}
            Bắt đầu ngay
          </button>
        </section>
      ) : null}

      {session.status === 'judging' ? (
        <section className="mt-5 flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <Loader2 className="size-8 animate-spin text-brand-600" aria-hidden="true" />
          <h2 className="font-display mt-3 text-lg font-semibold text-slate-900">
            AI đang phân tích phiên tranh biện...
          </h2>
          <p className="mt-1 max-w-md text-sm text-slate-600">
            Hệ thống đang chấm 4 tiêu chí và kiểm tra trích dẫn. Bạn có thể chờ tại đây; kết quả sẽ
            tự hiển thị khi hoàn tất.
          </p>
        </section>
      ) : null}

      {session.status === 'failed' ? (
        <section className="mt-5 rounded-2xl border border-rose-200 bg-rose-50 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <XCircle className="mt-0.5 size-5 shrink-0 text-rose-600" aria-hidden="true" />
            <div>
              <h2 className="font-display text-lg font-semibold text-rose-900">
                Chấm điểm phiên tranh biện thất bại
              </h2>
              <p className="mt-1 text-sm text-rose-800">
                {session.error_message ?? 'AI chưa thể chấm điểm phiên này. Bạn có thể bấm chấm lại.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleRetrySession()}
                  disabled={retryMutation.isPending}
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  {retryMutation.isPending ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <RotateCcw className="size-4" aria-hidden="true" />
                  )}
                  Chấm lại
                </button>
                <Link
                  to="/practice/debate/history"
                  className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-rose-200 bg-white px-4 text-sm font-semibold text-rose-700"
                >
                  <History className="size-4" aria-hidden="true" />
                  Về lịch sử
                </Link>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {session.status === 'cancelled' ? (
        <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <XCircle className="mx-auto size-8 text-slate-400" aria-hidden="true" />
          <h2 className="font-display mt-2 text-lg font-semibold text-slate-900">Phiên đã bị hủy</h2>
          <p className="mt-1 text-sm text-slate-600">
            {session.error_message ?? 'Phiên tranh biện này đã dừng và không có báo cáo.'}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Link
              to="/practice/setup/debate"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              Tạo phiên mới
            </Link>
            <Link
              to="/practice/debate/history"
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700"
            >
              Về lịch sử
            </Link>
          </div>
        </section>
      ) : null}

      {session.status !== 'preparing' && session.status !== 'cancelled' && finishedTurns.length > 0 ? (
        <section className="mt-5 space-y-4" aria-label="Nội dung tranh biện">
          {finishedTurns.map((turn) => (
            <TurnBubble key={turn.turn_index} turn={turn} learnerLabel={learnerLabel} />
          ))}
        </section>
      ) : null}

      {showAiLiveBubble ? (
        <section className="mt-4" aria-label="AI đối thủ đang trả lời">
          <div className="flex gap-3 sm:flex-row-reverse">
            <div className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-full bg-slate-200 text-slate-700">
              <MessageSquare className="size-4" strokeWidth={1.8} aria-hidden="true" />
            </div>
            <div className="max-w-[85%] rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
                <span className="text-slate-700">AI đối thủ</span>
                {currentTurn ? (
                  <span>
                    · Lượt {currentTurn.turn_index} · {SIDE_LABELS[currentTurn.side]}
                  </span>
                ) : null}
              </div>
              {streamText ? (
                <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-wrap text-slate-800">
                  {streamText}
                </p>
              ) : (
                <p className="mt-1.5 flex items-center gap-2 text-sm text-slate-500">
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  AI đang suy nghĩ và soạn phản hồi...
                </p>
              )}
              {isStreaming && streamText ? (
                <span className="mt-1 inline-block h-4 w-1.5 animate-pulse bg-brand-600" aria-hidden="true" />
              ) : null}
            </div>
          </div>
        </section>
      ) : null}

      {session.status === 'in_progress' && currentTurn?.speaker === 'ai' && currentTurn.status === 'failed' ? (
        <section className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-amber-900">
                AI đối thủ chưa thể tạo phản hồi cho lượt {currentTurn.turn_index}.
              </p>
              <p className="mt-0.5 text-xs text-amber-800">
                {currentTurn.error_message ?? aiErrorMessage ?? 'Vui lòng bấm thử lại để tiếp tục phiên.'}
              </p>
              <button
                type="button"
                onClick={handleRetryAiTurn}
                disabled={isStreaming}
                className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
              >
                {isStreaming ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <RotateCcw className="size-4" aria-hidden="true" />
                )}
                Thử lại
              </button>
            </div>
          </div>
        </section>
      ) : null}

      {session.status === 'in_progress' &&
      currentTurn?.speaker === 'ai' &&
      currentTurn.status === 'pending' &&
      aiErrorMessage &&
      !isStreaming ? (
        <section className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-semibold text-amber-900">{aiErrorMessage}</p>
          <button
            type="button"
            onClick={handleRetryAiTurn}
            className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Thử lại
          </button>
        </section>
      ) : null}

      {session.status === 'in_progress' && currentTurn?.speaker === 'learner' && currentTurn.status === 'pending' ? (
        <section className="mt-5">
          <DebateTurnComposer
            key={currentTurn.id}
            turn={currentTurn}
            maxInputChars={maxInputChars}
            isSubmitting={submitMutation.isPending}
            isSkipping={skipMutation.isPending}
            error={composerError}
            onSubmit={handleSubmitTurn}
            onSkip={handleSkipTurn}
          />
        </section>
      ) : null}

      {session.status === 'completed' ? (
        <div className="mt-5 flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          Đang mở báo cáo kết quả...
        </div>
      ) : null}

      <ConfirmDialog
        open={confirmCancelOpen}
        onClose={() => setConfirmCancelOpen(false)}
        onConfirm={handleConfirmCancel}
        title="Hủy phiên tranh biện?"
        description="Phiên đang diễn ra sẽ bị hủy và không thể tiếp tục hoặc nhận báo cáo."
        confirmLabel="Hủy phiên"
        cancelLabel="Tiếp tục tranh biện"
        variant="danger"
        isLoading={cancelMutation.isPending}
      />
    </StudentPageLayout>
  );
}
