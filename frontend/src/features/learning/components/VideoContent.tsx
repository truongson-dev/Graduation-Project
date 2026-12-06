import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Gamepad2, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import { AppIcon as Icon } from '@/components/layout/AppIcon';
import type { LessonContent, ReviewGameQuestion, VideoCheckpoint } from '../types';

function toYouTubeEmbedUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id ? `https://www.youtube.com/embed/${id}?rel=0` : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (parsed.pathname.startsWith('/embed/')) {
        return rawUrl;
      }
      if (parsed.pathname.startsWith('/shorts/')) {
        const id = parsed.pathname.split('/')[2];
        return id ? `https://www.youtube.com/embed/${id}?rel=0` : null;
      }
      const id = parsed.searchParams.get('v');
      return id ? `https://www.youtube.com/embed/${id}?rel=0` : null;
    }
  } catch {
    return null;
  }
  return null;
}

function checkpointLabel(cp: VideoCheckpoint, index: number): string {
  if (typeof cp.time_seconds === 'number' && cp.time_seconds > 0) {
    const min = Math.floor(cp.time_seconds / 60);
    const sec = Math.floor(cp.time_seconds % 60)
      .toString()
      .padStart(2, '0');
    return `${min}:${sec}`;
  }
  if (typeof cp.time_percent === 'number' && cp.time_percent > 0) {
    return `${Math.round(cp.time_percent)}%`;
  }
  return `Mốc ${index + 1}`;
}

function isReviewAnswerCorrect(question: ReviewGameQuestion, answer: unknown): boolean {
  if (question.type === 'choice') return answer === question.correct;
  if (question.type === 'true_false') return answer === question.correct;
  if (question.type === 'fill_blank') {
    const value = String(answer ?? '').trim().toLocaleLowerCase();
    return [question.answer, ...(question.accepted_answers ?? [])].some((item) => item.trim().toLocaleLowerCase() === value);
  }
  if (question.type === 'arrange') return Array.isArray(answer) && answer.join('|') === question.correct_order.join('|');
  if (question.type === 'match') return Array.isArray(answer) && answer.every((item, index) => item === question.pairs[index]?.right);
  return false;
}

const ReviewQuestion: React.FC<{
  question: ReviewGameQuestion;
  answer: unknown;
  onAnswer: (answer: unknown, isCorrect: boolean) => void;
}> = ({ question, answer, onAnswer }) => {
  const [draft, setDraft] = useState('');
  const [ordered, setOrdered] = useState<string[]>([]);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);

  useEffect(() => {
    setDraft(''); setOrdered([]); setSelectedLeft(null); setMatched([]);
  }, [question]);

  if (question.type === 'choice') {
    return <div className="space-y-2">{question.options.map((opt, idx) => {
      const chosen = answer === idx;
      const show = answer !== null;
      const right = idx === question.correct;
      return <button key={opt} type="button" disabled={show} onClick={() => onAnswer(idx, right)} className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition sm:text-sm ${show && right ? 'border-emerald-500 bg-emerald-50 text-emerald-900' : show && chosen ? 'border-rose-400 bg-rose-50 text-rose-900' : 'border-slate-200 bg-white text-[#19345d] hover:border-[#0cb5b2] hover:bg-[#e9fbfa]/50 cursor-pointer'}`}><span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#f0f5fa] text-xs font-extrabold">{String.fromCharCode(65 + idx)}</span><span>{opt}</span></button>;
    })}</div>;
  }
  if (question.type === 'true_false') {
    return <div className="grid grid-cols-2 gap-3">{[true, false].map((value) => <button key={String(value)} type="button" disabled={answer !== null} onClick={() => onAnswer(value, value === question.correct)} className="rounded-xl border border-slate-200 bg-white px-4 py-4 text-sm font-extrabold text-[#19345d] hover:border-[#0cb5b2] hover:bg-[#e9fbfa] cursor-pointer">{value ? 'Đúng ✓' : 'Sai ✕'}</button>)}</div>;
  }
  if (question.type === 'fill_blank') {
    return <div className="flex gap-2"><input value={draft} disabled={answer !== null} onChange={(e) => setDraft(e.target.value)} placeholder="Nhập đáp án..." className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#0cb5b2]" /><button type="button" disabled={!draft.trim() || answer !== null} onClick={() => onAnswer(draft, isReviewAnswerCorrect(question, draft))} className="rounded-xl bg-[#0048bc] px-4 py-2.5 text-xs font-extrabold text-white disabled:opacity-50 cursor-pointer">Kiểm tra</button></div>;
  }
  if (question.type === 'arrange') {
    return <div className="space-y-3"><div className="flex min-h-12 flex-wrap gap-2 rounded-xl border border-dashed border-[#0cb5b2]/40 bg-white p-2">{ordered.length ? ordered.map((item) => <span key={item} className="rounded-lg bg-[#e9fbfa] px-2.5 py-1.5 text-xs font-bold text-[#087f7c]">{item}</span>) : <span className="text-xs text-slate-400">Chọn các bước theo thứ tự đúng</span>}</div><div className="flex flex-wrap gap-2">{question.items.map((item) => <button key={item} type="button" disabled={answer !== null || ordered.includes(item)} onClick={() => { const next = [...ordered, item]; setOrdered(next); if (next.length === question.items.length) onAnswer(next, isReviewAnswerCorrect(question, next)); }} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#19345d] hover:border-[#0cb5b2] disabled:opacity-50 cursor-pointer">{item}</button>)}</div></div>;
  }
  return <div className="space-y-3"><p className="text-xs font-bold text-slate-500">Chọn một ý bên trái, sau đó chọn ý tương ứng bên phải.</p><div className="grid gap-2 sm:grid-cols-2">{question.pairs.map((pair) => <button key={pair.left} type="button" disabled={answer !== null || matched.includes(pair.right)} onClick={() => setSelectedLeft(pair.left)} className={`rounded-xl border px-3 py-2 text-left text-xs font-bold ${selectedLeft === pair.left ? 'border-[#0cb5b2] bg-[#e9fbfa]' : 'border-slate-200 bg-white'} cursor-pointer`}>{pair.left}</button>)}{question.pairs.map((pair) => <button key={pair.right} type="button" disabled={answer !== null || matched.includes(pair.right) || !selectedLeft} onClick={() => { const next = [...matched, pair.right]; setMatched(next); setSelectedLeft(null); if (next.length === question.pairs.length) onAnswer(next, isReviewAnswerCorrect(question, next)); }} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs font-bold text-[#19345d] hover:border-[#0cb5b2] disabled:opacity-50 cursor-pointer">{pair.right}</button>)}</div></div>;
};

export const VideoContent: React.FC<{
  content: LessonContent;
  title: string;
  initialMode?: 'video' | 'game';
  isAlreadyPassed?: boolean;
  onComplete: () => void;
  onBackToRoadmap?: () => void;
  isSubmitting?: boolean;
}> = ({
  content,
  title,
  initialMode = 'video',
  isAlreadyPassed = false,
  onComplete,
  onBackToRoadmap,
  isSubmitting = false,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const source = content.url?.trim() || '';
  const youtubeEmbedUrl = source ? toYouTubeEmbedUrl(source) : null;
  const checkpoints = useMemo(
    () => (Array.isArray(content.checkpoints) ? content.checkpoints : []),
    [content.checkpoints],
  );
  const reviewQuestions = useMemo<ReviewGameQuestion[]>(() => {
    if (Array.isArray(content.review_game) && content.review_game.length > 0) {
      return content.review_game;
    }
    if (checkpoints.length === 0) return [];
    const first = checkpoints[0];
    const correctText = first.options[first.correct] ?? first.options[0] ?? '';
    const seed = [...title].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    const variant = seed % 4;
    const topic = title.replace(/^(giới thiệu|bài học)\s*/i, '').trim() || 'nội dung bài học';
    const concepts = checkpoints
      .map((cp) => cp.options[cp.correct] ?? cp.question)
      .filter(Boolean)
      .slice(0, 3);
    const arrangeSets = [
      ['Đặt câu hỏi', 'Thu thập bằng chứng', 'Phân tích và kết luận'],
      ['Mở đầu thu hút', 'Nêu luận điểm', 'Đưa ví dụ minh họa', 'Kết luận'],
      ['Lắng nghe', 'Làm rõ ý', 'Phản hồi phù hợp', 'Thống nhất bước tiếp theo'],
      ['Quan sát vấn đề', 'Đặt câu hỏi', 'Kiểm tra giả định', 'Tóm tắt điều đã hiểu'],
    ];
    const arrangeItems = arrangeSets[variant];
    const extraGames: ReviewGameQuestion[] = [
      { type: 'true_false', question: `Đúng hay sai: kiến thức về “${topic}” cần được kiểm chứng trước khi áp dụng?`, correct: true, explanation: first.explanation ?? 'Hãy dựa trên bằng chứng và bối cảnh cụ thể.' },
      ...(concepts.length >= 2 ? [{ type: 'match' as const, question: `Nối các ý chính liên quan đến “${topic}”.`, pairs: concepts.map((value, index) => ({ left: `Khái niệm ${index + 1}`, right: value })), explanation: 'Liên hệ khái niệm với ví dụ giúp ghi nhớ sâu hơn.' }] : []),
      { type: 'arrange' as const, question: `Sắp xếp các bước để vận dụng “${topic}” vào thực tế.`, items: arrangeItems, correct_order: arrangeItems, explanation: 'Thực hiện lần lượt từng bước sẽ giúp áp dụng kiến thức chắc chắn hơn.' },
      { type: 'fill_blank' as const, question: `Điền từ còn thiếu: Khi học “${topic}”, hãy dựa trên ______ thay vì suy đoán.`, answer: 'bằng chứng', accepted_answers: ['bằng chứng', 'chứng cứ', 'dữ liệu'], explanation: 'Bằng chứng giúp kết luận có căn cứ và đáng tin cậy.' },
    ];
    const rotated = extraGames.map((_, index) => extraGames[(index + variant) % extraGames.length]);
    return [
      ...checkpoints.map((cp) => ({ type: 'choice' as const, question: cp.question, options: cp.options, correct: cp.correct, explanation: cp.explanation })),
      ...rotated,
    ];
  }, [content.review_game, checkpoints, title]);

  const [watchedEnough, setWatchedEnough] = useState(Boolean(youtubeEmbedUrl));
  const [loadError, setLoadError] = useState(false);

  // In-video quick pause checkpoint state
  const [activeCheckpointIdx, setActiveCheckpointIdx] = useState<number | null>(null);
  const [checkpointAnswer, setCheckpointAnswer] = useState<number | null>(null);
  const [answeredCheckpoints, setAnsweredCheckpoints] = useState<Record<number, boolean>>({});
  const triggeredCheckpointsRef = useRef<Set<number>>(new Set());

  // Post-video Knowledge Review Mini-Game state
  const [gameOpen, setGameOpen] = useState(initialMode === 'game' && reviewQuestions.length > 0);
  const [gameStep, setGameStep] = useState(0);
  const [gameAnswer, setGameAnswer] = useState<unknown>(null);
  const [gameCorrectCount, setGameCorrectCount] = useState(0);
  const [gameCombo, setGameCombo] = useState(0);
  const [gameBestCombo, setGameBestCombo] = useState(0);
  const [gameFinished, setGameFinished] = useState(false);

  useEffect(() => {
    setWatchedEnough(Boolean(source ? toYouTubeEmbedUrl(source) : null));
    setLoadError(false);
    setActiveCheckpointIdx(null);
    setCheckpointAnswer(null);
    setAnsweredCheckpoints({});
    triggeredCheckpointsRef.current = new Set();
    setGameOpen(initialMode === 'game' && reviewQuestions.length > 0);
    setGameStep(0);
    setGameAnswer(null);
    setGameCorrectCount(0);
    setGameCombo(0);
    setGameBestCombo(0);
    setGameFinished(false);
  }, [source, initialMode, reviewQuestions.length]);

  const hasGame = reviewQuestions.length > 0;
  const allCheckpointsAnswered =
    checkpoints.length > 0 && checkpoints.every((_, idx) => Boolean(answeredCheckpoints[idx]));

  const openCheckpoint = (idx: number) => {
    videoRef.current?.pause();
    triggeredCheckpointsRef.current.add(idx);
    setActiveCheckpointIdx(idx);
    setCheckpointAnswer(null);
  };

  const handleVideoTimeUpdate = (event: React.SyntheticEvent<HTMLVideoElement>) => {
    const video = event.currentTarget;
    if (!(video.duration > 0)) return;

    const progressPercent = (video.currentTime / video.duration) * 100;
    if (progressPercent >= 90) {
      setWatchedEnough(true);
    }

    if (activeCheckpointIdx !== null || checkpoints.length === 0) return;

    const hitIndex = checkpoints.findIndex((cp, idx) => {
      if (triggeredCheckpointsRef.current.has(idx)) return false;
      if (typeof cp.time_seconds === 'number' && cp.time_seconds > 0) {
        return video.currentTime >= cp.time_seconds;
      }
      const targetPercent = typeof cp.time_percent === 'number' ? cp.time_percent : 50;
      return progressPercent >= targetPercent;
    });

    if (hitIndex !== -1) {
      openCheckpoint(hitIndex);
    }
  };

  const handleAnswerCheckpoint = (optionIdx: number) => {
    if (activeCheckpointIdx === null || checkpointAnswer !== null) return;
    const cp = checkpoints[activeCheckpointIdx];
    if (!cp) return;
    setCheckpointAnswer(optionIdx);
    setAnsweredCheckpoints((prev) => ({
      ...prev,
      [activeCheckpointIdx]: optionIdx === cp.correct,
    }));
  };

  const resumeAfterCheckpoint = () => {
    setActiveCheckpointIdx(null);
    setCheckpointAnswer(null);
    void videoRef.current?.play().catch(() => {});
  };

  const startReviewGame = () => {
    videoRef.current?.pause();
    setActiveCheckpointIdx(null);
    setGameOpen(true);
    setGameStep(0);
    setGameAnswer(null);
    setGameCorrectCount(0);
    setGameCombo(0);
    setGameBestCombo(0);
    setGameFinished(false);
  };

  const handleGameAnswer = (answer: unknown, isCorrect: boolean) => {
    if (gameAnswer !== null) return;
    setGameAnswer(answer);
    if (isCorrect) {
      const nextCombo = gameCombo + 1;
      setGameCorrectCount((c) => c + 1);
      setGameCombo(nextCombo);
      setGameBestCombo((best) => Math.max(best, nextCombo));
    } else {
      setGameCombo(0);
    }
  };

  const advanceGame = () => {
    if (gameStep < reviewQuestions.length - 1) {
      setGameStep((s) => s + 1);
      setGameAnswer(null);
    } else {
      setGameFinished(true);
    }
  };

  const activeCheckpoint =
    activeCheckpointIdx !== null ? checkpoints[activeCheckpointIdx] : null;

  if (gameOpen && hasGame) {
    const currentQ = reviewQuestions[gameStep];

    return (
      <div
        data-testid="video-review-game"
        className="mx-auto w-full max-w-[960px] rounded-2xl border border-[#0cb5b2]/25 bg-gradient-to-b from-[#e9fbfa]/70 via-white to-[#f0f5fa] p-5 shadow-sm sm:p-6"
      >
        {!gameFinished && currentQ ? (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0cb5b2] px-3 py-1 text-[11px] font-extrabold text-white">
                  <Gamepad2 className="size-3.5" />
                  GAME ÔN TẬP KIẾN THỨC
                </span>
                <span className="text-xs font-bold text-[#19345d]">
                  Câu {gameStep + 1}/{reviewQuestions.length}
                </span>
              </div>

              <div className="flex items-center gap-2">
                {gameCombo >= 2 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-700">
                    <Flame className="size-3.5" /> Combo x{gameCombo}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setGameOpen(false)}
                  className="text-xs font-semibold text-slate-500 hover:text-[#19345d] cursor-pointer"
                >
                  Quay lại video
                </button>
              </div>
            </div>

            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0048bc] to-[#0cb5b2] transition-all duration-300"
                style={{ width: `${((gameStep + 1) / reviewQuestions.length) * 100}%` }}
              />
            </div>

            <h3 className="text-base font-extrabold leading-snug text-[#19345d] sm:text-lg">
              {currentQ.question}
            </h3>

            <ReviewQuestion question={currentQ} answer={gameAnswer} onAnswer={handleGameAnswer} />

            {gameAnswer !== null && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#0cb5b2]/20 bg-white px-3.5 py-2.5">
                <div className="min-w-0 flex-1 text-xs">
                  <p
                    className={`font-extrabold ${
                      isReviewAnswerCorrect(currentQ, gameAnswer) ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {isReviewAnswerCorrect(currentQ, gameAnswer)
                      ? 'Chính xác! +1 điểm phản xạ'
                      : 'Chưa chuẩn xác lắm — ghi nhớ ý chính nhé:'}
                  </p>
                  {currentQ.explanation && (
                    <p className="mt-0.5 text-slate-600">{currentQ.explanation}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={advanceGame}
                  className="shrink-0 rounded-xl bg-[#0048bc] px-4 py-2 text-xs font-extrabold text-white transition hover:bg-[#003b9c] cursor-pointer"
                >
                  {gameStep < reviewQuestions.length - 1 ? 'Câu tiếp theo →' : 'Xem kết quả'}
                </button>
                {gameStep < reviewQuestions.length - 1 && (
                  <button
                    type="button"
                    onClick={() => setGameFinished(true)}
                    className="shrink-0 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Xem kết quả
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="py-4 text-center">
            <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#0cb5b2]/15 text-[#0aa39f]">
              <Trophy className="size-7" />
            </span>
            <h3 className="mt-3 text-xl font-extrabold text-[#19345d]">
              Hoàn thành thử thách ôn tập!
            </h3>
            <p className="mt-1 text-xs text-slate-600 sm:text-sm">
              Bạn trả lời đúng{' '}
              <strong className="text-[#087f7c]">
                {gameCorrectCount}/{reviewQuestions.length}
              </strong>{' '}
              câu hỏi · Combo cao nhất:{' '}
              <strong className="text-[#0048bc]">x{Math.max(1, gameBestCombo)}</strong>
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={startReviewGame}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-[#19345d] hover:bg-slate-50 cursor-pointer"
              >
                <RotateCcw className="size-3.5" /> Chơi lại
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isAlreadyPassed && onBackToRoadmap) {
                    onBackToRoadmap();
                  } else {
                    onComplete();
                  }
                }}
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0cb5b2] px-5 py-2.5 text-xs font-extrabold text-white shadow-md shadow-[#0cb5b2]/25 transition hover:bg-[#0aa39f] disabled:opacity-50 cursor-pointer sm:text-sm"
              >
                <Icon name="check_circle" className="text-base" />
                {isSubmitting
                  ? 'Đang lưu...'
                  : isAlreadyPassed
                    ? 'Quay lại lộ trình'
                    : 'Hoàn thành & Về lộ trình'}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="relative mx-auto w-full max-w-[960px] overflow-hidden rounded-2xl border border-[#0cb5b2]/20 bg-slate-950 shadow-sm">
        <div className="aspect-video max-h-[min(460px,calc(100dvh-265px))] w-full">
          {youtubeEmbedUrl ? (
            <iframe
              key={youtubeEmbedUrl}
              src={youtubeEmbedUrl}
              title={title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="size-full border-0"
            />
          ) : source && !loadError ? (
            <video
              ref={videoRef}
              key={source}
              controls
              playsInline
              preload="metadata"
              className="size-full object-contain"
              onError={() => setLoadError(true)}
              onTimeUpdate={handleVideoTimeUpdate}
              onEnded={() => {
                setWatchedEnough(true);
                if (hasGame) {
                  startReviewGame();
                }
              }}
            >
              <source src={source} type="video/mp4" />
              Trình duyệt của bạn không hỗ trợ phát video.
            </video>
          ) : (
            <div className="flex h-full flex-col items-center justify-center p-4 text-center text-slate-300">
              <Icon name="videocam_off" className="text-3xl text-slate-400" />
              <p className="mt-2 text-sm font-semibold">Không thể phát video bài giảng</p>
              <p className="mt-1 text-xs text-slate-400">
                Video chưa được cấu hình hoặc không tồn tại.
              </p>
            </div>
          )}
        </div>

        {/* In-Video Pause Checkpoint Quiz Overlay */}
        {activeCheckpoint && activeCheckpointIdx !== null && (
          <div
            data-testid="video-checkpoint-overlay"
            className="absolute inset-0 z-20 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm"
          >
            <div className="w-full max-w-lg rounded-2xl border border-[#0cb5b2]/30 bg-white p-4 text-[#19345d] shadow-2xl">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#e9fbfa] px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#087f7c]">
                  <Sparkles className="size-3" />
                  Dừng video · Trắc nghiệm nhanh ({checkpointLabel(activeCheckpoint, activeCheckpointIdx)})
                </span>
                <button
                  type="button"
                  onClick={resumeAfterCheckpoint}
                  className="text-[11px] font-semibold text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  Đóng
                </button>
              </div>

              <p className="mt-2 text-xs font-extrabold leading-snug text-[#19345d] sm:text-sm">
                {activeCheckpoint.question}
              </p>

              <div className="mt-2.5 space-y-1.5">
                {activeCheckpoint.options.map((opt, idx) => {
                  const isChosen = checkpointAnswer === idx;
                  const isRight = idx === activeCheckpoint.correct;
                  const showResult = checkpointAnswer !== null;

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={showResult}
                      onClick={() => handleAnswerCheckpoint(idx)}
                      className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${
                        showResult && isRight
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                          : showResult && isChosen && !isRight
                            ? 'border-rose-400 bg-rose-50 text-rose-900'
                            : 'border-slate-200 bg-white text-[#19345d] hover:border-[#0cb5b2] hover:bg-[#e9fbfa]/50 cursor-pointer'
                      }`}
                    >
                      <span className="flex size-5 shrink-0 items-center justify-center rounded-md bg-[#f0f5fa] text-[10px] font-extrabold">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="line-clamp-2">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {checkpointAnswer !== null && (
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f0f5fa] px-3 py-2">
                  <p className="min-w-0 flex-1 text-[11px] text-slate-600">
                    <strong
                      className={
                        checkpointAnswer === activeCheckpoint.correct
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }
                    >
                      {checkpointAnswer === activeCheckpoint.correct ? 'Chính xác! ' : 'Gợi ý: '}
                    </strong>
                    {activeCheckpoint.explanation}
                  </p>
                  <button
                    type="button"
                    onClick={resumeAfterCheckpoint}
                    className="shrink-0 rounded-lg bg-[#0cb5b2] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#0aa39f] cursor-pointer"
                  >
                    Tiếp tục xem video →
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Checkpoint Chips + Review Game / Complete Action Bar */}
      <div className="mx-auto flex w-full max-w-[960px] flex-wrap items-center justify-between gap-2.5 rounded-xl bg-[#f0f5fa] px-4 py-2.5">
        <div className="min-w-0 flex-1">
          {hasGame ? (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-[#19345d]">Điểm dừng hỏi nhanh:</span>
              {checkpoints.map((cp, idx) => {
                const done = idx in answeredCheckpoints;
                return (
                  <button
                    key={`${cp.question}-${idx}`}
                    type="button"
                    onClick={() => openCheckpoint(idx)}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold transition cursor-pointer ${
                      done
                        ? 'bg-[#0cb5b2] text-white'
                        : 'border border-[#0cb5b2]/30 bg-white text-[#087f7c] hover:border-[#0cb5b2]'
                    }`}
                  >
                    {done && <Icon name="check" className="text-xs" />}
                    Mốc {idx + 1} ({checkpointLabel(cp, idx)})
                  </button>
                );
              })}
            </div>
          ) : content.description ? (
            <p className="line-clamp-2 text-xs leading-relaxed text-slate-600">
              {content.description}
            </p>
          ) : !watchedEnough && !youtubeEmbedUrl ? (
            <span className="text-xs font-semibold text-slate-500">
              Hãy xem gần hết video để mở khóa bài tiếp theo.
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {hasGame && (
            <button
              type="button"
              onClick={startReviewGame}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0048bc] px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#003b9c] cursor-pointer"
            >
              <Gamepad2 className="size-3.5" />
              Game ôn tập
            </button>
          )}
          <button
            type="button"
            onClick={onComplete}
            disabled={hasGame || ((!watchedEnough && !allCheckpointsAnswered) || isSubmitting)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0cb5b2] px-4 py-2 text-xs font-extrabold text-white shadow-md shadow-[#0cb5b2]/25 transition hover:bg-[#0aa39f] disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
          >
            <Icon name="check_circle" className="text-base" />
            {isSubmitting ? 'Đang lưu...' : hasGame ? 'Chơi game để hoàn thành' : 'Hoàn thành'}
          </button>
        </div>
      </div>
    </div>
  );
};
