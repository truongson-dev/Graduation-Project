import { EnergyIcon } from './GamificationIcons';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Loader2,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { apiClient, endpoints, getApiError } from '@/core/api/client';
import { useQueryClient } from '@tanstack/react-query';
import type {
  ExerciseAnswerResult,
  ExerciseQuestion,
  ExerciseStartResult,
  LessonExerciseResult,
} from '../types';
import { useAnswerLessonExercise, useFinishLessonExercise } from '../api/useLessonExercise';
import { useGamificationQuery, syncLivesToGamificationCache } from '../api/useGamification';
import { OutOfLivesPanel, useRefillCountdown } from './OutOfLivesPanel';

interface LessonExerciseProps {
  lessonId: number;
  title?: string;
  isAlreadyPassed?: boolean;
  onCompleted?: (result: LessonExerciseResult) => void;
  onExit?: () => void;
}

function optionLabel(index: number): string {
  return String.fromCharCode(65 + index);
}

function formatCorrectAnswer(question: ExerciseQuestion, correctAnswer: unknown): string {
  if (question.type === 'choice') {
    const index = Number(correctAnswer);
    const text = question.options[index];
    return text ? `${optionLabel(index)}. ${text}` : optionLabel(index);
  }
  if (question.type === 'true_false') {
    return correctAnswer ? 'Đúng' : 'Sai';
  }
  if (Array.isArray(correctAnswer)) {
    return correctAnswer.map(String).join(' → ');
  }
  return String(correctAnswer ?? '');
}

interface QuestionInputProps {
  question: ExerciseQuestion;
  result: ExerciseAnswerResult | null;
  disabled: boolean;
  onSubmit: (answer: unknown) => void;
}

const ExerciseQuestionInput: React.FC<QuestionInputProps> = ({
  question,
  result,
  disabled,
  onSubmit,
}) => {
  const [draft, setDraft] = useState('');
  const [ordered, setOrdered] = useState<string[]>([]);
  const [selectedLeft, setSelectedLeft] = useState<number | null>(null);
  const [matches, setMatches] = useState<Record<number, string>>({});

  if (question.type === 'choice') {
    const selected = result ? Number(result.selected_answer) : null;
    const correct = result ? Number(result.correct_answer) : null;

    return (
      <div className="space-y-2">
        {question.options.map((opt, idx) => {
          const isCorrect = result !== null && correct === idx;
          const isWrongSelected = result !== null && selected === idx && correct !== idx;
          return (
            <button
              key={`${idx}-${opt}`}
              type="button"
              disabled={disabled || result !== null}
              onClick={() => onSubmit(idx)}
              className={`flex w-full cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition disabled:cursor-default sm:text-sm ${
                isCorrect
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                  : isWrongSelected
                    ? 'border-rose-400 bg-rose-50 text-rose-900'
                    : 'border-slate-200 bg-white text-ink-1 hover:border-brand-600 hover:bg-brand-50/50'
              }`}
            >
              <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-xs font-extrabold">
                {optionLabel(idx)}
              </span>
              <span>{opt}</span>
            </button>
          );
        })}
      </div>
    );
  }

  if (question.type === 'true_false') {
    return (
      <div className="grid grid-cols-2 gap-3">
        {[true, false].map((value) => {
          const isCorrect = result !== null && Boolean(result.correct_answer) === value;
          const isWrongSelected =
            result !== null &&
            Boolean(result.selected_answer) === value &&
            Boolean(result.correct_answer) !== value;
          return (
            <button
              key={String(value)}
              type="button"
              disabled={disabled || result !== null}
              onClick={() => onSubmit(value)}
              className={`cursor-pointer rounded-xl border px-4 py-4 text-sm font-extrabold transition disabled:cursor-default ${
                isCorrect
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                  : isWrongSelected
                    ? 'border-rose-400 bg-rose-50 text-rose-900'
                    : 'border-slate-200 bg-white text-ink-1 hover:border-brand-600 hover:bg-brand-50'
              }`}
            >
              {value ? 'Đúng ✓' : 'Sai ✕'}
            </button>
          );
        })}
      </div>
    );
  }

  if (question.type === 'fill_blank') {
    return (
      <div className="flex gap-2">
        <input
          value={draft}
          disabled={disabled || result !== null}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && draft.trim() && result === null && !disabled) {
              event.preventDefault();
              onSubmit(draft.trim());
            }
          }}
          placeholder="Nhập đáp án..."
          className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-brand-600 disabled:bg-slate-50"
        />
        <button
          type="button"
          disabled={!draft.trim() || disabled || result !== null}
          onClick={() => onSubmit(draft.trim())}
          className="cursor-pointer rounded-xl bg-primary px-4 py-2.5 text-xs font-extrabold text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          Kiểm tra
        </button>
      </div>
    );
  }

  if (question.type === 'arrange') {
    return (
      <div className="space-y-3">
        <div className="flex min-h-12 flex-wrap gap-2 rounded-xl border border-dashed border-brand-600/40 bg-white p-2">
          {ordered.length ? (
            ordered.map((item) => (
              <span
                key={item}
                className="rounded-lg bg-brand-50 px-2.5 py-1.5 text-xs font-bold text-brand-700"
              >
                {item}
              </span>
            ))
          ) : (
            <span className="text-xs text-slate-400">Chọn các bước theo thứ tự đúng</span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {question.items.map((item) => (
            <button
              key={item}
              type="button"
              disabled={disabled || result !== null || ordered.includes(item)}
              onClick={() => {
                const next = [...ordered, item];
                setOrdered(next);
                if (next.length === question.items.length) {
                  onSubmit(next);
                }
              }}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-ink-1 hover:border-brand-600 disabled:cursor-default disabled:opacity-50"
            >
              {item}
            </button>
          ))}
        </div>
        {ordered.length > 0 && result === null && !disabled && (
          <button
            type="button"
            onClick={() => setOrdered([])}
            className="cursor-pointer text-xs font-semibold text-slate-500 hover:text-ink-1"
          >
            Chọn lại
          </button>
        )}
      </div>
    );
  }

  const usedRights = new Set(Object.values(matches));
  return (
    <div className="space-y-3">
      <p className="text-xs font-bold text-slate-500">
        Chọn một ý bên trái, sau đó chọn ý tương ứng bên phải.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        <div className="space-y-2">
          {question.left_items.map((left, leftIndex) => (
            <button
              key={`left-${leftIndex}-${left}`}
              type="button"
              disabled={disabled || result !== null || matches[leftIndex] !== undefined}
              onClick={() => setSelectedLeft(leftIndex)}
              className={`w-full cursor-pointer rounded-xl border px-3 py-2 text-left text-xs font-bold transition disabled:cursor-default ${
                selectedLeft === leftIndex
                  ? 'border-brand-600 bg-brand-50 text-brand-700'
                  : 'border-slate-200 bg-white text-ink-1'
              }`}
            >
              <span className="block">{left}</span>
              {matches[leftIndex] && (
                <span className="mt-0.5 block text-xs font-semibold text-emerald-600">
                  → {matches[leftIndex]}
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          {question.right_items.map((right, rightIndex) => (
            <button
              key={`right-${rightIndex}-${right}`}
              type="button"
              disabled={
                disabled || result !== null || usedRights.has(right) || selectedLeft === null
              }
              onClick={() => {
                if (selectedLeft === null) return;
                const nextMatches = { ...matches, [selectedLeft]: right };
                setMatches(nextMatches);
                setSelectedLeft(null);
                if (Object.keys(nextMatches).length === question.left_items.length) {
                  onSubmit(question.left_items.map((_, index) => nextMatches[index]));
                }
              }}
              className="w-full cursor-pointer rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs font-bold text-ink-1 hover:border-brand-600 disabled:cursor-default disabled:opacity-50"
            >
              {right}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export const LessonExercise: React.FC<LessonExerciseProps> = ({
  lessonId,
  title,
  isAlreadyPassed = false,
  onCompleted,
  onExit,
}) => {
  const queryClient = useQueryClient();
  const { data: gamification } = useGamificationQuery();
  const answerMutation = useAnswerLessonExercise(lessonId);
  const finishMutation = useFinishLessonExercise(lessonId);

  const [session, setSession] = useState<ExerciseStartResult | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answerResult, setAnswerResult] = useState<ExerciseAnswerResult | null>(null);
  const [outOfLives, setOutOfLives] = useState(false);
  const [outOfLivesRefillAt, setOutOfLivesRefillAt] = useState<string | null>(null);
  const [finishResult, setFinishResult] = useState<LessonExerciseResult | null>(null);
  const [isRetrying, setIsRetrying] = useState(false);
  const activeLessonRef = useRef<number | null>(null);

  const loadSession = useCallback(
    async (options: { isRetry?: boolean } = {}) => {
      if (options.isRetry) {
        setIsRetrying(true);
      } else {
        setIsLoading(true);
      }
      setLoadError(null);
      setActionError(null);

      try {
        const response = await apiClient.post<{ data: ExerciseStartResult }>(
          endpoints.learning.exerciseStart(lessonId),
        );
        const data = response.data.data;
        syncLivesToGamificationCache(queryClient, data);
        setSession(data);
        setCurrentIndex(0);
        setAnswerResult(null);
        setOutOfLives(false);
        setOutOfLivesRefillAt(null);
        setFinishResult(null);
      } catch (error) {
        const info = getApiError(error, 'Không thể bắt đầu bài tập.');
        if (info.status === 422 && (info.fields.lives || info.fields.lives_count)) {
          setOutOfLives(true);
          setSession(null);
          setOutOfLivesRefillAt(gamification?.lives_refill_at ?? null);
          setLoadError(null);
        } else {
          setLoadError(info.message);
        }
      } finally {
        setIsLoading(false);
        setIsRetrying(false);
      }
    },
    [gamification?.lives_refill_at, lessonId, queryClient],
  );

  useEffect(() => {
    if (activeLessonRef.current === lessonId) return;
    activeLessonRef.current = lessonId;
    void loadSession();
    // Only re-run when switching lessons; loadSession reads the latest gamification refill time on retry.
  }, [lessonId, loadSession]);

  const question = session?.questions[currentIndex] ?? null;
  const total = session?.total_questions ?? session?.questions.length ?? 0;
  const livesCount = gamification?.lives_count ?? session?.lives_count ?? 0;
  const livesMax = gamification?.lives_max ?? session?.lives_max ?? 5;
  const refillAt =
    outOfLivesRefillAt ??
    answerResult?.lives_refill_at ??
    gamification?.lives_refill_at ??
    session?.lives_refill_at ??
    null;
  const remainingRefillMs = useRefillCountdown(outOfLives ? refillAt : null);
  const canRetryAfterLives = !refillAt || remainingRefillMs <= 0;

  const handleAnswer = (answer: unknown) => {
    if (!session || answerResult || answerMutation.isPending || outOfLives) return;
    setActionError(null);
    answerMutation.mutate(
      {
        attempt_id: session.attempt_id,
        question_index: currentIndex,
        answer,
      },
      {
        onSuccess: (result) => {
          setAnswerResult(result);
          if (result.is_out_of_lives) {
            setOutOfLives(true);
            setOutOfLivesRefillAt(result.lives_refill_at ?? refillAt);
          }
        },
        onError: (error) => {
          const info = getApiError(error, 'Không thể kiểm tra đáp án.');
          if (info.status === 422 && (info.fields.lives || info.fields.lives_count)) {
            setOutOfLives(true);
            setOutOfLivesRefillAt(gamification?.lives_refill_at ?? refillAt);
          } else {
            setActionError(info.message);
          }
        },
      },
    );
  };

  const handleFinish = () => {
    if (!session || finishMutation.isPending) return;
    setActionError(null);
    finishMutation.mutate(
      { attempt_id: session.attempt_id },
      {
        onSuccess: (result) => {
          setFinishResult(result);
        },
        onError: (error) => {
          const info = getApiError(error, 'Không thể nộp bài tập.');
          if (info.status === 422 && (info.fields.lives || info.fields.lives_count)) {
            setOutOfLives(true);
            setOutOfLivesRefillAt(gamification?.lives_refill_at ?? refillAt);
          } else {
            setActionError(info.message);
          }
        },
      },
    );
  };

  const handleNext = () => {
    if (!answerResult) return;
    if (currentIndex < total - 1) {
      setCurrentIndex((index) => index + 1);
      setAnswerResult(null);
      setActionError(null);
      return;
    }
    handleFinish();
  };

  const handleRetry = () => {
    void loadSession({ isRetry: true });
  };

  const progressPercent = useMemo(
    () => (total > 0 ? Math.round(((currentIndex + 1) / total) * 100) : 0),
    [currentIndex, total],
  );

  if (isLoading) {
    return (
      <div
        data-testid="lesson-exercise"
        className="flex min-h-[320px] items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-500"
      >
        <span className="inline-flex items-center gap-2">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Đang chuẩn bị bài tập...
        </span>
      </div>
    );
  }

  if (loadError) {
    return (
      <div
        data-testid="lesson-exercise"
        className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center"
      >
        <AlertTriangle className="mx-auto size-8 text-rose-500" aria-hidden="true" />
        <h3 className="mt-3 text-base font-extrabold text-rose-900">Không thể tải bài tập</h3>
        <p className="mt-1 text-xs text-rose-700">{loadError}</p>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="cursor-pointer rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600"
            >
              Quay lại bài học
            </button>
          )}
          <button
            type="button"
            onClick={() => void loadSession()}
            className="cursor-pointer rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground"
          >
            Thử lại
          </button>
        </div>
      </div>
    );
  }

  if (outOfLives) {
    return (
      <div
        data-testid="lesson-exercise"
        className="mx-auto w-full max-w-[960px] space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6"
      >
        {answerResult && (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs">
            <p className="font-bold text-amber-800">Chưa chính xác</p>
            {answerResult.explanation && (
              <p className="mt-0.5 text-slate-600">{answerResult.explanation}</p>
            )}
          </div>
        )}
        <OutOfLivesPanel
          livesCount={livesCount}
          livesMax={livesMax}
          refillAt={refillAt}
          canRetry={canRetryAfterLives}
          isRetrying={isRetrying}
          onRetry={handleRetry}
          onExit={onExit}
        />
      </div>
    );
  }

  if (finishResult) {
    const passed = finishResult.passed;
    return (
      <div
        data-testid="lesson-exercise"
        className="mx-auto w-full max-w-[960px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
      >
        <div className="px-4 py-8 text-center sm:py-10">
          <span
            className={`mx-auto flex size-12 items-center justify-center rounded-2xl ${
              passed ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
            }`}
          >
            {passed ? (
              <ClipboardCheck className="size-6" aria-hidden="true" />
            ) : (
              <XCircle className="size-6" aria-hidden="true" />
            )}
          </span>
          <h3 className="mt-3 text-lg font-extrabold text-ink-1">
            {passed ? 'Hoàn thành bài tập!' : 'Chưa đạt điểm yêu cầu'}
          </h3>
          <p className="mt-1 text-xs text-slate-600 sm:text-sm">
            Bạn trả lời đúng{' '}
            <strong className="text-brand-700">
              {finishResult.correct_count}/{finishResult.total_questions}
            </strong>{' '}
            câu hỏi · Điểm số <strong>{finishResult.score}/100</strong>
          </p>
          {passed && finishResult.xp_earned > 0 && (
            <p className="mt-1 text-xs font-bold text-amber-600">
              Nhận được +{finishResult.xp_earned} XP
            </p>
          )}
          {!passed && (
            <p className="mt-1 text-xs text-slate-500">
              Hãy xem lại nội dung bài học và thử lại để đạt điểm yêu cầu.
            </p>
          )}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleRetry}
              disabled={isRetrying}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-ink-1 transition hover:bg-slate-50 disabled:opacity-50"
            >
              {isRetrying ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <RotateCcw className="size-3.5" aria-hidden="true" />
              )}
              Làm lại
            </button>
            {passed ? (
              <button
                type="button"
                onClick={() => onCompleted?.(finishResult)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-extrabold text-primary-foreground shadow-sm transition hover:bg-primary-2 sm:text-sm"
              >
                <CheckCircle2 className="size-4" aria-hidden="true" />
                {isAlreadyPassed ? 'Học tiếp' : 'Hoàn thành bài học'}
              </button>
            ) : (
              onExit && (
                <button
                  type="button"
                  onClick={onExit}
                  className="cursor-pointer rounded-xl bg-primary px-5 py-2.5 text-xs font-extrabold text-primary-foreground shadow-sm transition hover:bg-primary-2"
                >
                  Quay lại bài học
                </button>
              )
            )}
          </div>
        </div>
      </div>
    );
  }

  if (!session || !question) {
    return (
      <div
        data-testid="lesson-exercise"
        className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500"
      >
        Bài tập chưa có câu hỏi nào.
      </div>
    );
  }

  return (
    <div
      data-testid="lesson-exercise"
      className="mx-auto w-full max-w-[960px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-brand-600">
            <ClipboardList className="size-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-extrabold text-ink-1">Bài tập ôn tập</p>
            <p className="text-xs font-semibold text-slate-500 tabular-nums">
              Câu {currentIndex + 1}/{total}
              {title ? ` · ${title}` : ''}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className="inline-flex items-center gap-1 rounded-full border border-brand-100 bg-white px-2.5 py-1 text-xs font-bold text-brand-700"
            aria-label={`${livesCount} trên ${livesMax} năng lượng`}
          >
            <EnergyIcon level={livesCount / Math.max(1, livesMax)} className="h-4 w-5" />
            <span className="tabular-nums">
              {livesCount}/{livesMax}
            </span>
          </span>
          {onExit && (
            <button
              type="button"
              onClick={onExit}
              className="cursor-pointer rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 hover:text-ink-1"
            >
              Quay lại bài học
            </button>
          )}
        </div>
      </div>

      <div className="space-y-4 p-4 sm:p-6">
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <h3 className="text-base font-extrabold leading-snug text-ink-1 sm:text-lg">
          {question.question}
        </h3>

        <ExerciseQuestionInput
          key={`${session.attempt_id}-${currentIndex}`}
          question={question}
          result={answerResult}
          disabled={answerMutation.isPending || outOfLives}
          onSubmit={handleAnswer}
        />

        {answerMutation.isPending && (
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            Đang kiểm tra đáp án...
          </p>
        )}

        {actionError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
            {actionError}
          </div>
        )}

        {answerResult && (
          <div
            className={`rounded-xl border px-4 py-3 ${
              answerResult.correct
                ? 'border-emerald-200 bg-emerald-50/60'
                : 'border-amber-200 bg-amber-50/70'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1 text-xs">
                <p
                  className={`font-bold ${
                    answerResult.correct ? 'text-emerald-700' : 'text-amber-800'
                  }`}
                >
                  {answerResult.correct
                    ? 'Chính xác!'
                    : `Chưa chính xác — đáp án đúng: ${formatCorrectAnswer(question, answerResult.correct_answer)}`}
                </p>
                {answerResult.explanation && (
                  <p className="mt-0.5 text-slate-600">{answerResult.explanation}</p>
                )}
                {!answerResult.correct && !answerResult.is_out_of_lives && (
                  <p className="mt-0.5 font-semibold text-rose-600">
                    Đã trừ 1 năng lượng · Còn {answerResult.lives_count}/{answerResult.lives_max}{' '}
                    năng lượng
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={handleNext}
                  disabled={finishMutation.isPending}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground transition hover:bg-primary-2 disabled:opacity-50"
                >
                  {finishMutation.isPending && (
                    <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                  )}
                  {currentIndex < total - 1 ? 'Câu tiếp theo →' : 'Xem kết quả'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
