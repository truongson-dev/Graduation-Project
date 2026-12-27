import React, { useState } from 'react';
import { EnergyIcon } from './GamificationIcons';
import type { QuizQuestion } from '../types';
import { AppIcon as Icon } from '@/components/layout/AppIcon';
import { Progress } from '@/components/ui/progress';
import { getApiError } from '@/core/api/client';
import { useQuizAnswerCheck } from '../api/useQuizAnswerCheck';
import { useGamificationQuery } from '../api/useGamification';
import { OutOfLivesPanel } from './OutOfLivesPanel';

interface CheckedAnswer {
  correct: boolean;
  correctAnswer: number;
  explanation: string;
}

interface QuizContentProps {
  questions: QuizQuestion[];
  onSubmit: (answers: number[], sessionId: string) => void;
  isSubmitting?: boolean;
  lessonId?: number | string;
}

function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `quiz-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E'];

export const QuizContent: React.FC<QuizContentProps> = ({
  questions,
  onSubmit,
  isSubmitting = false,
  lessonId,
}) => {
  const [sessionId] = useState(createSessionId);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>(() => new Array(questions.length).fill(-1));
  const [checkedAnswers, setCheckedAnswers] = useState<Record<number, CheckedAnswer>>({});
  const [outOfLives, setOutOfLives] = useState(false);
  const [outOfLivesRefillAt, setOutOfLivesRefillAt] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [livesSnapshot, setLivesSnapshot] = useState<{
    count: number;
    max: number;
    refillAt?: string | null;
  } | null>(null);
  const checkAnswer = useQuizAnswerCheck(lessonId);
  const { data: gamification } = useGamificationQuery();

  const total = questions.length;
  const currentQuestion = questions[currentIndex];
  const selectedOption = answers[currentIndex];
  const isAnsweredAll = answers.every((a) => a !== -1);
  const checked = checkedAnswers[currentIndex] ?? null;
  const livesCount = livesSnapshot?.count ?? gamification?.lives_count ?? 5;
  const livesMax = livesSnapshot?.max ?? gamification?.lives_max ?? 5;
  const refillAt =
    outOfLivesRefillAt ?? gamification?.lives_refill_at ?? livesSnapshot?.refillAt ?? null;
  const isLockedByLives = outOfLives && !isAnsweredAll;

  const handleSelectOption = (optionIndex: number) => {
    if (checked || checkAnswer.isPending || outOfLives) return;
    const nextAnswers = [...answers];
    nextAnswers[currentIndex] = optionIndex;
    setAnswers(nextAnswers);
  };

  const handleNext = () => {
    if (!checked) return;
    if (currentIndex < total - 1) {
      setCurrentIndex((prev) => prev + 1);
      setActionError(null);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
      setActionError(null);
    }
  };

  const handleSubmit = () => {
    if (!isAnsweredAll) return;
    onSubmit(answers, sessionId);
  };

  const handleCheck = () => {
    if (selectedOption === -1 || checked || !lessonId || checkAnswer.isPending || isLockedByLives) {
      return;
    }
    setActionError(null);
    checkAnswer.mutate(
      { question_index: currentIndex, answer: selectedOption, session_id: sessionId },
      {
        onSuccess: (result) => {
          setCheckedAnswers((prev) => ({
            ...prev,
            [currentIndex]: {
              correct: result.correct,
              correctAnswer: result.correct_answer,
              explanation: result.explanation,
            },
          }));
          setLivesSnapshot({
            count: result.lives_count,
            max: result.lives_max,
            refillAt: result.lives_refill_at ?? null,
          });
          if (result.is_out_of_lives) {
            setOutOfLives(true);
            setOutOfLivesRefillAt(result.lives_refill_at ?? null);
          }
        },
        onError: (error) => {
          const info = getApiError(error, 'Không thể kiểm tra đáp án.');
          if (info.status === 422 && (info.fields.lives || info.fields.lives_count)) {
            setOutOfLives(true);
            setOutOfLivesRefillAt(gamification?.lives_refill_at ?? null);
          } else {
            setActionError(info.message);
          }
        },
      },
    );
  };

  if (!currentQuestion) {
    return <p className="text-sm text-slate-500">Chưa có câu hỏi trắc nghiệm nào.</p>;
  }

  const canAdvance = Boolean(checked) || (!lessonId && selectedOption !== -1);
  const canSubmit =
    isAnsweredAll && (Boolean(checked) || !lessonId || Boolean(checkedAnswers[currentIndex]));
  const isLastQuestion = currentIndex === total - 1;

  return (
    <div className="space-y-6">
      {/* Progress header */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-bold text-slate-500">
            Câu hỏi {currentIndex + 1} / {total}
          </span>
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
            <span className="text-xs font-extrabold text-blue-600">
              {Math.round(((currentIndex + 1) / total) * 100)}%
            </span>
          </div>
        </div>
        <Progress value={((currentIndex + 1) / total) * 100} className="mt-2.5 h-2" />
      </div>

      {/* Question Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
        <h3 className="text-base font-extrabold text-ink-1 sm:text-lg">{currentQuestion.text}</h3>

        <div className="mt-6 space-y-3">
          {currentQuestion.options.map((opt, idx) => {
            const isSelected = selectedOption === idx;
            const isCorrectAnswer = checked?.correctAnswer === idx;
            const isWrongSelected = Boolean(checked && !checked.correct && isSelected);
            const isDisabled = Boolean(checked) || checkAnswer.isPending || outOfLives;
            return (
              <button
                key={idx}
                type="button"
                disabled={isDisabled}
                onClick={() => handleSelectOption(idx)}
                className={`flex w-full items-center gap-4 rounded-xl border p-4 text-left transition disabled:cursor-default ${
                  isWrongSelected
                    ? 'border-rose-400 bg-rose-50 text-rose-900'
                    : isCorrectAnswer
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                      : isSelected
                        ? 'border-blue-600 bg-blue-50/70 text-blue-900 shadow-sm ring-2 ring-blue-500/20'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-blue-200 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                    isCorrectAnswer
                      ? 'bg-emerald-500 text-white'
                      : isWrongSelected
                        ? 'bg-rose-500 text-white'
                        : isSelected
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {OPTION_LABELS[idx] ?? idx + 1}
                </span>
                <span className="text-sm font-semibold leading-relaxed">{opt}</span>
              </button>
            );
          })}
        </div>
      </div>

      {actionError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
          {actionError}
        </div>
      )}

      {checked && (
        <div
          className={`rounded-2xl border p-4 text-sm ${
            checked.correct
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          <p className="font-extrabold">{checked.correct ? 'Chính xác!' : 'Chưa đúng'}</p>
          {!checked.correct && (
            <p className="mt-1">
              Đáp án đúng: {OPTION_LABELS[checked.correctAnswer] ?? checked.correctAnswer + 1}
            </p>
          )}
          {checked.explanation && (
            <p className="mt-1 text-xs leading-relaxed">{checked.explanation}</p>
          )}
          {!checked.correct && (
            <p className="mt-1 text-xs font-semibold text-rose-600">
              Đã trừ 1 năng lượng · Còn {livesCount}/{livesMax} năng lượng
            </p>
          )}
        </div>
      )}

      {outOfLives && isAnsweredAll && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-800">
          Bạn đã hết năng lượng, nhưng đã trả lời xong tất cả câu hỏi nên vẫn có thể nộp bài.
        </div>
      )}

      {isLockedByLives ? (
        <OutOfLivesPanel
          livesCount={livesCount}
          livesMax={livesMax}
          refillAt={refillAt}
          description="Mỗi câu trả lời sai trừ 1 năng lượng. Bạn cần đợi năng lượng hồi phục để tiếp tục làm bài trắc nghiệm."
          testId="quiz-out-of-lives"
        />
      ) : (
        /* Navigation and Submit */
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handlePrev}
            disabled={currentIndex === 0 || isSubmitting}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Icon name="arrow_back" className="text-sm" />
            <span>Câu trước</span>
          </button>

          {lessonId && !checked ? (
            <button
              type="button"
              onClick={handleCheck}
              disabled={selectedOption === -1 || checkAnswer.isPending || outOfLives}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-sm transition hover:bg-primary-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {checkAnswer.isPending ? 'Đang kiểm tra...' : 'Kiểm tra đáp án'}
            </button>
          ) : !isLastQuestion ? (
            <button
              type="button"
              onClick={handleNext}
              disabled={!canAdvance}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-primary-foreground shadow-sm transition hover:bg-primary-2 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span>Câu tiếp theo</span>
              <Icon name="arrow_forward" className="text-sm" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!canSubmit || isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-extrabold text-white shadow-md shadow-emerald-600/20 transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isSubmitting ? (
                <>
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  <span>Đang nộp bài...</span>
                </>
              ) : (
                <>
                  <Icon name="send" className="text-base" />
                  <span>Nộp bài trắc nghiệm</span>
                </>
              )}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
