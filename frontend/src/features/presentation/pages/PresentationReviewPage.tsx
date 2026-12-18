import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';
import { type PresentationReview } from '../types';
import {
  useEvaluatePresentation,
  type PresentationEvaluationFeedback,
} from '../api/presentation-evaluation';
import { savePresentationHistory } from '../api/presentation-history';
import {
  usePresentationSession,
  getPresentationAudioUrl,
  useRetryPresentation,
} from '../api/presentation-session';
import { PresentationWaveformPlayer } from '../components/PresentationWaveformPlayer';
import { Badge } from '@/components/ui/badge';
import { buttonVariants, Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/core/utils/cn';

const PresentationRadarChart = React.lazy(() =>
  import('../components/PresentationRadarChart').then((m) => ({
    default: m.PresentationRadarChart,
  })),
);

import {
  RotateCcw,
  Loader2,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  FileText,
  CheckCircle2,
  Clock,
  Subtitles,
  ChevronRight,
  Target,
  Layers,
  Volume2,
  Activity,
  Eye,
  Lightbulb,
  Mic,
  Sparkles,
} from 'lucide-react';

function formatDurationSeconds(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, '0');
  const seconds = (totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${seconds}`;
}

// Only true hesitation sounds — never regular grammatical words like 'là' or 'thì'
const PURE_FILLER_WORDS = new Set(['ờ', 'à', 'ừm', 'ơ', 'um', 'uh', 'er', 'ah']);

function HighlightedTranscript({ text, fillersCount }: { text: string; fillersCount: number }) {
  if (!text) {
    return (
      <span className="text-slate-400 italic">[Không ghi nhận được lời nói hoặc mic bị tắt]</span>
    );
  }

  // If AI reported 0 fillers, do NOT highlight any words!
  if (fillersCount <= 0) {
    return <span>{text}</span>;
  }

  const words = text.split(/(\s+)/);
  return (
    <>
      {words.map((word, i) => {
        const clean = word.toLowerCase().replace(/^[^\w\u00C0-\u1EF9]+|[^\w\u00C0-\u1EF9]+$/g, '');
        const isFiller = PURE_FILLER_WORDS.has(clean);
        if (isFiller) {
          return (
            <mark
              key={i}
              className="rounded bg-amber-100 px-1 py-0.5 font-semibold text-amber-900 border border-amber-300/60"
              title="Từ đệm phát hiện"
            >
              {word}
            </mark>
          );
        }
        return <span key={i}>{word}</span>;
      })}
    </>
  );
}

type ScoreTone = {
  label: string;
  badgeClass: string;
  ringColor: string;
};

function getScoreTone(score: number): ScoreTone {
  if (score >= 80) {
    return {
      label: 'Xuất sắc',
      badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      ringColor: '#059669',
    };
  }
  if (score >= 65) {
    return {
      label: 'Đạt chuẩn',
      badgeClass: 'border-blue-200 bg-blue-50 text-blue-700',
      ringColor: '#1447e6',
    };
  }
  return {
    label: 'Cần rèn luyện',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-700',
    ringColor: '#d97706',
  };
}

function ScoreRing({ score, color }: { score: number; color: string }) {
  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clampedScore / 100) * circumference;

  return (
    <div
      className="relative flex size-32 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_14px_34px_-18px_rgba(11,31,82,0.28)] ring-1 ring-slate-100 sm:size-36"
      role="img"
      aria-label={`Điểm tổng quan ${clampedScore} trên 100`}
    >
      <svg
        viewBox="0 0 120 120"
        className="absolute inset-0 size-full -rotate-90"
        aria-hidden="true"
      >
        <circle cx="60" cy="60" r={radius} fill="none" stroke="#edf1f8" strokeWidth="8" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="relative flex flex-col items-center justify-center">
        <span className="font-mono text-4xl leading-none font-black tracking-tight text-[#0b1f52] tabular-nums sm:text-[42px]">
          {clampedScore}
        </span>
        <span className="mt-1.5 text-[11px] font-semibold text-slate-400">/ 100 điểm</span>
      </div>
    </div>
  );
}

function MetricCard({
  icon,
  label,
  value,
  helper,
  helperClassName,
  progress,
  barClassName,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  helper: string;
  helperClassName: string;
  progress: number;
  barClassName: string;
}) {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition-colors hover:border-[#1447e6]/25 hover:shadow-[0_10px_24px_-18px_rgba(20,71,230,0.35)]">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold tracking-[0.08em] text-slate-500 uppercase">
          {label}
        </span>
        <span className="flex size-7 shrink-0 items-center justify-center rounded-lg border border-blue-100/80 bg-[#f5f8ff] text-[#1447e6]">
          {icon}
        </span>
      </div>
      <div className="mt-2 flex flex-wrap items-baseline gap-1.5">{value}</div>
      <div className="mt-auto pt-3">
        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
          <div
            className={cn('h-full rounded-full transition-all duration-500', barClassName)}
            style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
          />
        </div>
        <p className={cn('mt-2 text-[11px] leading-snug font-medium', helperClassName)}>{helper}</p>
      </div>
    </div>
  );
}

export function PresentationReviewPage() {
  const { id: paramSessionId } = useParams<{ id?: string }>();
  const location = useLocation();
  const routeState = location.state as {
    presentationReview?: PresentationReview;
    isHistoricalReview?: boolean;
  } | null;

  const initialRouteReview = routeState?.presentationReview;
  const activeSessionId = paramSessionId || initialRouteReview?.id;

  // Poll or query backend session from database
  const sessionQuery = usePresentationSession(activeSessionId);
  const retryMutation = useRetryPresentation();

  const sessionData = sessionQuery.data;
  const isServerProcessing = sessionData?.status === 'processing';
  const isServerFailed = sessionData?.status === 'failed';

  const [clientFeedback, setClientFeedback] = useState<PresentationEvaluationFeedback | null>(null);

  // Derive evalFeedback directly during render
  const evalFeedback: PresentationEvaluationFeedback | null = useMemo(() => {
    if (sessionData && sessionData.status === 'completed' && sessionData.overall_score !== null) {
      return {
        transcript: sessionData.transcript || '',
        words_per_minute: sessionData.words_per_minute ?? 0,
        fillers_count: sessionData.fillers_count ?? 0,
        overall_score: sessionData.overall_score ?? 0,
        is_reading_slides: sessionData.is_reading_slides ?? false,
        slide_coverage_score: sessionData.slide_coverage_score ?? 0,
        elaboration_quality: sessionData.elaboration_quality ?? '',
        voice_feedback: sessionData.voice_feedback ?? '',
        body_language_feedback: sessionData.body_language_feedback ?? '',
        strengths: sessionData.strengths ?? [],
        improvements: sessionData.improvements ?? [],
        actionable_tips: sessionData.actionable_tips ?? [],
      };
    }
    return clientFeedback || initialRouteReview?.feedback || null;
  }, [sessionData, clientFeedback, initialRouteReview?.feedback]);

  const presentationReview: PresentationReview | undefined = useMemo(() => {
    if (sessionData) {
      return {
        id: sessionData.id,
        fileName: sessionData.title || initialRouteReview?.fileName || 'Bài thuyết trình',
        duration: formatDurationSeconds(sessionData.duration_seconds),
        slideContent: sessionData.slide_content || initialRouteReview?.slideContent,
        transcript:
          evalFeedback?.transcript ||
          sessionData.transcript ||
          initialRouteReview?.transcript ||
          '',
        wordsPerMinute: evalFeedback
          ? evalFeedback.words_per_minute
          : (sessionData.words_per_minute ?? initialRouteReview?.wordsPerMinute ?? 0),
        fillers: evalFeedback
          ? evalFeedback.fillers_count
          : (sessionData.fillers_count ?? initialRouteReview?.fillers ?? 0),
        eyeContact: sessionData.eye_contact_percent ?? initialRouteReview?.eyeContact ?? 0,
        posture: sessionData.posture_score ?? initialRouteReview?.posture ?? 0,
        confidence: initialRouteReview?.confidence ?? null,
        language: (sessionData.language as 'vi' | 'en') || initialRouteReview?.language || 'vi',
        feedback: evalFeedback || undefined,
      };
    }

    if (initialRouteReview) {
      return {
        ...initialRouteReview,
        id: initialRouteReview.id,
        wordsPerMinute: evalFeedback
          ? evalFeedback.words_per_minute
          : initialRouteReview.wordsPerMinute,
        fillers: evalFeedback ? evalFeedback.fillers_count : initialRouteReview.fillers,
        transcript: evalFeedback?.transcript || initialRouteReview.transcript,
        feedback: evalFeedback || initialRouteReview.feedback,
      };
    }

    return undefined;
  }, [sessionData, initialRouteReview, evalFeedback]);

  const evaluatePresentation = useEvaluatePresentation();
  const evaluatedRef = useRef(false);

  useEffect(() => {
    // If it's a historical review, completed session, or feedback already exists, NEVER re-evaluate
    if (
      routeState?.isHistoricalReview ||
      (sessionData && sessionData.status === 'completed') ||
      evalFeedback !== null
    ) {
      return;
    }

    // If session ID looks like a backend UUID (has hyphens) and no feedback, background queue handles it
    if (presentationReview?.id?.includes('-')) {
      return;
    }

    if (
      presentationReview &&
      !evaluatedRef.current &&
      (presentationReview.audioBlob || presentationReview.slideContent)
    ) {
      evaluatedRef.current = true;
      const formData = new FormData();
      if (presentationReview.audioBlob instanceof Blob) {
        formData.append('audio', presentationReview.audioBlob, 'presentation-audio.webm');
      }
      formData.append(
        'slide_content',
        presentationReview.slideContent || '[Chưa có nội dung slide]',
      );
      formData.append('duration', presentationReview.duration || '01:00');
      formData.append('eye_contact_percent', String(presentationReview.eyeContact ?? 0));
      formData.append('posture_score', String(presentationReview.posture ?? 0));
      formData.append('language', presentationReview.language || 'vi');

      evaluatePresentation
        .mutateAsync(formData)
        .then((res) => {
          setClientFeedback(res);
        })
        .catch(() => undefined);
    }
  }, [
    presentationReview,
    routeState?.isHistoricalReview,
    sessionData,
    evalFeedback,
    evaluatePresentation,
  ]);

  // Audio URL — created inside an effect so repeated renders cannot leak blob URLs.
  const routeAudioBlob = initialRouteReview?.audioBlob;
  const [routeAudioUrl, setRouteAudioUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!(routeAudioBlob instanceof Blob)) {
      setRouteAudioUrl(null);
      return;
    }

    let objectUrl: string | null = null;
    try {
      objectUrl = URL.createObjectURL(routeAudioBlob);
      setRouteAudioUrl(objectUrl);
    } catch {
      setRouteAudioUrl(null);
    }

    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [routeAudioBlob]);

  const audioUrl = useMemo(() => {
    if (routeAudioUrl) {
      return routeAudioUrl;
    }
    if ((sessionData?.has_audio || sessionData?.audio_path) && activeSessionId) {
      return getPresentationAudioUrl(activeSessionId);
    }
    return null;
  }, [routeAudioUrl, sessionData?.has_audio, sessionData?.audio_path, activeSessionId]);

  // Save to legacy localStorage for safety
  useEffect(() => {
    if (presentationReview && !routeState?.isHistoricalReview && !isServerProcessing) {
      savePresentationHistory(presentationReview, presentationReview.id);
    }
  }, [presentationReview, routeState?.isHistoricalReview, isServerProcessing]);

  const handleRetry = () => {
    if (activeSessionId) {
      void retryMutation.mutateAsync(activeSessionId);
    }
  };

  const wordsCount = useMemo(() => {
    const text = presentationReview?.transcript || '';
    if (!text.trim()) return 0;
    return text.trim().split(/\s+/).length;
  }, [presentationReview?.transcript]);

  const slideCoverage = evalFeedback?.slide_coverage_score ?? 85;
  const wpm = presentationReview?.wordsPerMinute ?? 125;
  const fillers = presentationReview?.fillers ?? 0;
  const eyeContact = presentationReview?.eyeContact ?? 75;
  const posture = presentationReview?.posture ?? 80;

  // Accurate presentation status (fixes "5% but says good elaboration" bug)
  const slideStatus = useMemo(() => {
    if (slideCoverage < 30 || wordsCount < 15 || wpm < 50) {
      return {
        label: 'Chưa đủ nội dung',
        color: 'text-rose-700 bg-rose-50 border-rose-200',
        badgeText: 'Chưa đạt',
        feedback:
          'Bài thuyết trình quá ngắn hoặc chưa đi vào nội dung slide. Hãy dành thời gian phân tích và diễn giải từng ý chính trên slide.',
      };
    }
    if (slideCoverage < 60) {
      return {
        label: 'Chưa bao quát',
        color: 'text-amber-700 bg-amber-50 border-amber-200',
        badgeText: 'Cần mở rộng',
        feedback:
          'Mới chỉ bao quát một phần nhỏ ý chính trên slide. Cần trình bày đầy đủ các luận điểm, ví dụ và số liệu.',
      };
    }
    if (evalFeedback?.is_reading_slides) {
      return {
        label: 'Đọc thụ động slide',
        color: 'text-amber-700 bg-amber-50 border-amber-200',
        badgeText: 'Đọc slide',
        feedback:
          'Đang đọc nguyên văn nội dung trên slide. Nên chuyển sang tóm tắt ý chính và dùng ngôn từ tự nhiên để diễn giải.',
      };
    }
    return {
      label: 'Diễn giải tốt',
      color: 'text-emerald-700 bg-emerald-50 border-emerald-200',
      badgeText: 'Diễn giải tốt',
      feedback:
        evalFeedback?.elaboration_quality ||
        'Khả năng dùng ngôn từ tự nhiên để phân tích và mở rộng ý tưởng tốt, bám sát các ý chính trên slide.',
    };
  }, [
    slideCoverage,
    wordsCount,
    wpm,
    evalFeedback?.is_reading_slides,
    evalFeedback?.elaboration_quality,
  ]);

  // Radar chart data preparation
  const radarData = useMemo(() => {
    const wpmScore =
      wpm >= 115 && wpm <= 135 ? 95 : Math.max(30, Math.min(90, 100 - Math.abs(wpm - 125) * 1.5));

    let elaborationScore = 80;
    if (slideCoverage < 30 || wordsCount < 15 || wpm < 50) {
      elaborationScore = Math.max(10, Math.min(slideCoverage * 2, 35));
    } else if (slideCoverage < 60) {
      elaborationScore = Math.max(35, Math.min(slideCoverage, 55));
    } else if (evalFeedback?.is_reading_slides) {
      elaborationScore = 55;
    } else {
      elaborationScore = 88;
    }

    return [
      { label: 'Bao quát Slide', value: slideCoverage, shortLabel: 'Bao quát' },
      { label: 'Diễn giải & Ví dụ', value: elaborationScore, shortLabel: 'Diễn giải' },
      { label: 'Nhịp điệu giọng', value: Math.round(wpmScore), shortLabel: 'Giọng nói' },
      { label: 'Tương tác Camera', value: eyeContact, shortLabel: 'Ánh mắt' },
      { label: 'Ổn định tư thế', value: posture, shortLabel: 'Tư thế' },
    ];
  }, [slideCoverage, eyeContact, posture, wpm, wordsCount, evalFeedback?.is_reading_slides]);

  const overallScore =
    evalFeedback?.overall_score ?? presentationReview?.feedback?.overall_score ?? 85;

  const scoreTone = getScoreTone(overallScore);
  const wpmOptimal = wpm >= 115 && wpm <= 135;
  const wpmHelper = wpmOptimal
    ? 'Tối ưu (115–135 từ/phút)'
    : wpm < 115
      ? 'Hơi chậm (<115 từ/phút)'
      : 'Hơi nhanh (>135 từ/phút)';
  const fillersHelper =
    fillers === 0 ? 'Không có (Rất tốt)' : fillers <= 2 ? 'Ít (Tốt)' : 'Cần giảm';
  const voiceFallback =
    wpm < 115
      ? 'Tốc độ nói hiện tại khá chậm. Hãy tăng nhịp độ lên khoảng 115–135 từ/phút để bài nói thêm năng lượng và cuốn hút.'
      : wpm > 135
        ? 'Tốc độ nói hơi nhanh. Hãy chủ động ngắt nghỉ ngắn giữa các ý để người nghe dễ theo dõi hơn.'
        : 'Nhịp nói duy trì tốt, phát âm rõ ràng và dễ nghe.';
  const overallNarrative = useMemo(() => {
    if (evalFeedback?.is_reading_slides) {
      return 'Bạn truyền tải được nội dung nhưng còn phụ thuộc vào slide. Hãy thử tóm ý chính và diễn giải tự nhiên hơn ở phiên tới.';
    }
    if (overallScore >= 80 && fillers <= 2) {
      return 'Bài nói của bạn đã có nền tảng tốt: nội dung rõ ràng, nhịp điệu ổn định và ít từ đệm. Hãy giữ vững phong độ này.';
    }
    if (overallScore >= 65) {
      return 'Bài nói đã đạt yêu cầu cơ bản. Tập trung cải thiện các điểm còn yếu bên dưới để nâng điểm ở phiên tiếp theo.';
    }
    return 'Bài nói còn ngắn hoặc chưa bám sát nội dung slide. Hãy luyện lại với đầy đủ luận điểm và nhịp nói ổn định hơn.';
  }, [overallScore, fillers, evalFeedback?.is_reading_slides]);
  const elaborationStatus = useMemo(() => {
    if (slideCoverage < 30) {
      return {
        label: 'Chưa đủ nội dung',
        badgeClass: 'border-rose-200 bg-rose-50 text-rose-700',
      };
    }
    if (evalFeedback?.is_reading_slides) {
      return {
        label: 'Đọc slide',
        badgeClass: 'border-amber-200 bg-amber-50 text-amber-700',
      };
    }
    if (slideCoverage < 60) {
      return {
        label: 'Cần mở rộng',
        badgeClass: 'border-amber-200 bg-amber-50 text-amber-700',
      };
    }
    return {
      label: 'Diễn giải tốt',
      badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    };
  }, [slideCoverage, evalFeedback?.is_reading_slides]);
  const strengthItems =
    evalFeedback?.strengths && evalFeedback.strengths.length > 0
      ? evalFeedback.strengths
      : ['Tác phong tự tin trước máy quay', 'Tập trung nhìn thẳng camera'];
  const improvementItems = evalFeedback?.improvements ?? [];
  const actionableTips =
    evalFeedback?.actionable_tips && evalFeedback.actionable_tips.length > 0
      ? evalFeedback.actionable_tips
      : [
          'Trình bày đầy đủ nội dung slide thay vì chỉ nói câu chào mở đầu.',
          'Dành ít nhất 30–60 giây để phân tích và diễn giải từng trang slide.',
        ];

  return (
    <StudentPageLayout active="/practice/setup" title="Báo cáo luyện thuyết trình">
      <div className="mx-auto max-w-[1400px] space-y-5 pb-12 sm:space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500"
          >
            <Link to="/practice/setup" className="transition-colors hover:text-[#1447e6]">
              Phòng luyện tập
            </Link>
            <ChevronRight className="size-3.5 text-slate-300" />
            <span className="font-semibold text-[#0b1f52]">Báo cáo đánh giá</span>
            {routeState?.isHistoricalReview && (
              <Badge
                variant="outline"
                className="ml-1 rounded-full border-slate-200 bg-white px-2.5 py-0.5 text-[10px] font-semibold text-slate-600"
              >
                Bản ghi lịch sử đã chấm
              </Badge>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/practice/setup"
              className={cn(
                buttonVariants({ variant: 'outline', size: 'sm' }),
                'h-9 gap-1.5 rounded-xl border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50',
              )}
            >
              <ArrowLeft className="size-3.5" /> Về phòng luyện tập
            </Link>
            <Link
              to="/practice/setup"
              className={cn(
                buttonVariants({ variant: 'default', size: 'sm' }),
                'h-9 gap-1.5 rounded-xl bg-[#1447e6] px-3 text-xs font-bold text-white shadow-md shadow-[#1447e6]/20 hover:bg-[#0f39c4]',
              )}
            >
              <Sparkles className="size-3.5" /> Luyện phiên mới
            </Link>
          </div>
        </div>

        {sessionQuery.isLoading && !presentationReview && (
          <div className="rounded-[28px] border border-[#1447e6]/10 bg-white p-10 text-center shadow-[0_18px_50px_-38px_rgba(20,71,230,0.6)] sm:p-14">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl border border-blue-100 bg-blue-50 text-[#1447e6]">
              <Loader2 className="size-6 animate-spin" />
            </div>
            <h1 className="mt-4 text-lg font-extrabold text-[#0b1f52]">
              Đang tải kết quả bài thuyết trình...
            </h1>
            <p className="mt-1.5 text-sm text-slate-500">
              Hệ thống đang chuẩn bị báo cáo của bạn. Vui lòng chờ trong giây lát.
            </p>
          </div>
        )}

        {sessionQuery.isError && !presentationReview && !isServerProcessing && (
          <div className="rounded-[28px] border border-rose-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                <AlertTriangle className="size-6" />
              </div>
              <div className="flex-1">
                <h1 className="text-base font-extrabold text-[#0b1f52] sm:text-lg">
                  Không tìm thấy bài thuyết trình
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  Phiên thuyết trình này không tồn tại hoặc bạn không có quyền truy cập.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Link
                    to="/practice/setup"
                    className={cn(
                      buttonVariants({ variant: 'outline', size: 'sm' }),
                      'h-9 gap-1.5 rounded-xl text-xs font-semibold',
                    )}
                  >
                    <ArrowLeft className="size-3.5" /> Về phòng luyện tập
                  </Link>
                  <Link
                    to="/home"
                    className={cn(
                      buttonVariants({ variant: 'default', size: 'sm' }),
                      'h-9 rounded-xl bg-[#1447e6] text-xs font-bold hover:bg-[#0f39c4]',
                    )}
                  >
                    Về trang chủ
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {isServerProcessing && (
          <div className="relative overflow-hidden rounded-[28px] border border-[#1447e6]/10 bg-white p-6 shadow-[0_18px_50px_-38px_rgba(20,71,230,0.6)] sm:p-10">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-r from-[#1447e6]/10 via-[#eef3ff] to-transparent"
            />
            <div className="relative mx-auto max-w-2xl text-center">
              <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-[#1447e6] text-white shadow-lg shadow-[#1447e6]/25">
                <Loader2 className="size-7 animate-spin" />
              </div>
              <h1 className="mt-4 text-lg font-extrabold text-[#0b1f52] sm:text-xl">
                AI đang phân tích bài thuyết trình…
              </h1>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-500">
                Hệ thống đang bóc tách âm thanh, nhận diện ngữ điệu, đo độ dài ngắt nghỉ và đối
                chiếu từng trang slide của bạn.
              </p>
              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-left text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="size-4 shrink-0 text-emerald-600" />
                  <span>1. Tiếp nhận tệp âm thanh</span>
                </div>
                <div className="flex items-center gap-2 rounded-2xl border border-blue-200 bg-blue-50 px-3 py-2.5 text-left text-xs font-semibold text-blue-800">
                  <Loader2 className="size-4 shrink-0 animate-spin text-[#1447e6]" />
                  <span>2. Phân tích giọng &amp; từ đệm</span>
                </div>
                <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-xs font-medium text-slate-400">
                  <span className="flex size-4 shrink-0 items-center justify-center rounded-full border border-slate-300 text-[10px]">
                    3
                  </span>
                  <span>Tổng hợp đánh giá</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {isServerFailed && (
          <div className="rounded-[28px] border border-rose-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                <AlertTriangle className="size-6" />
              </div>
              <div className="flex-1">
                <h1 className="text-base font-extrabold text-[#0b1f52] sm:text-lg">
                  Không thể hoàn tất đánh giá AI
                </h1>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {sessionData?.error_message ||
                    'Trợ lý AI tạm thời bận hoặc gặp sự cố mạng. Vui lòng bấm thử lại.'}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  disabled={retryMutation.isPending}
                  onClick={handleRetry}
                  className="mt-4 h-9 gap-1.5 rounded-xl text-xs font-semibold"
                >
                  <RotateCcw
                    className={cn('size-3.5', retryMutation.isPending && 'animate-spin')}
                  />
                  <span>
                    {retryMutation.isPending ? 'Đang gửi lại...' : 'Thử chấm lại bài này'}
                  </span>
                </Button>
              </div>
            </div>
          </div>
        )}

        {presentationReview && !isServerProcessing && (
          <>
            <section className="overflow-hidden rounded-[28px] border border-[#1447e6]/10 bg-white shadow-[0_18px_50px_-38px_rgba(20,71,230,0.6)]">
              <div className="p-5 sm:p-6 lg:p-8">
                <div className="grid gap-6 lg:grid-cols-12 lg:items-stretch lg:gap-8">
                  <div className="lg:col-span-5">
                    <div className="flex h-full flex-col justify-center rounded-2xl border border-[#1447e6]/10 bg-gradient-to-br from-[#f2f6ff] via-[#f8faff] to-white p-5">
                      <div className="flex flex-wrap items-start gap-4 sm:flex-nowrap sm:gap-5">
                        <ScoreRing score={overallScore} color={scoreTone.ringColor} />
                        <div className="min-w-0 flex-1">
                          <p className="text-[11px] font-bold tracking-[0.16em] text-[#1447e6] uppercase">
                            Kết quả phiên luyện
                          </p>
                          <h1 className="mt-1.5 text-xl font-extrabold tracking-tight break-words text-[#0b1f52] sm:text-2xl">
                            {presentationReview.fileName || 'Báo cáo đánh giá thuyết trình'}
                          </h1>
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <Badge
                              variant="outline"
                              className={cn(
                                'rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                                scoreTone.badgeClass,
                              )}
                            >
                              {scoreTone.label}
                            </Badge>
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                              {presentationReview.language === 'en'
                                ? '🇬🇧 Tiếng Anh'
                                : '🇻🇳 Tiếng Việt'}
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                              <Clock className="size-3 text-slate-400" />
                              <span className="font-mono tabular-nums">
                                {presentationReview.duration}
                              </span>
                            </span>
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                              <span className="font-mono tabular-nums">{wordsCount}</span> từ phát
                              âm
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-7">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-bold text-[#0b1f52]">Chỉ số nổi bật</h2>
                      <span className="text-[11px] font-medium text-slate-400">
                        Nhịp nói tham chiếu: 115–135 từ/phút
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <MetricCard
                        icon={<Activity className="size-3.5" />}
                        label="Tốc độ nói"
                        value={
                          <>
                            <span className="font-mono text-2xl font-black text-[#0b1f52] tabular-nums">
                              {wpm}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500">
                              từ / phút
                            </span>
                          </>
                        }
                        helper={wpmHelper}
                        helperClassName={wpmOptimal ? 'text-emerald-600' : 'text-amber-600'}
                        progress={(wpm / 200) * 100}
                        barClassName={wpmOptimal ? 'bg-emerald-500' : 'bg-amber-500'}
                      />
                      <MetricCard
                        icon={<Mic className="size-3.5" />}
                        label="Từ đệm"
                        value={
                          <>
                            <span className="font-mono text-2xl font-black text-[#0b1f52] tabular-nums">
                              {fillers}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500">lần</span>
                          </>
                        }
                        helper={fillersHelper}
                        helperClassName={fillers <= 2 ? 'text-emerald-600' : 'text-amber-600'}
                        progress={fillers === 0 ? 100 : Math.max(20, 100 - fillers * 15)}
                        barClassName={fillers <= 2 ? 'bg-emerald-500' : 'bg-amber-500'}
                      />
                      <MetricCard
                        icon={<Eye className="size-3.5" />}
                        label="Giao tiếp mắt"
                        value={
                          <span className="font-mono text-2xl font-black text-[#0b1f52] tabular-nums">
                            {eyeContact}%
                          </span>
                        }
                        helper={`Tư thế: ${posture}/100`}
                        helperClassName="text-slate-500"
                        progress={eyeContact}
                        barClassName="bg-[#1447e6]"
                      />
                      <MetricCard
                        icon={<FileText className="size-3.5" />}
                        label="Bao quát Slide"
                        value={
                          <span className="font-mono text-2xl font-black text-[#0b1f52] tabular-nums">
                            {slideCoverage}%
                          </span>
                        }
                        helper={slideStatus.badgeText}
                        helperClassName={slideCoverage < 60 ? 'text-amber-600' : 'text-emerald-600'}
                        progress={slideCoverage}
                        barClassName={slideCoverage < 60 ? 'bg-amber-500' : 'bg-emerald-500'}
                      />
                    </div>
                  </div>
                </div>

                <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#1447e6]/10 bg-[#f5f8ff] px-4 py-3.5 sm:px-5">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-white text-[#1447e6] shadow-xs">
                    <Sparkles className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold tracking-[0.12em] text-[#1447e6] uppercase">
                      Nhận xét từ huấn luyện viên AI
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-slate-700">
                      {overallNarrative}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12 lg:gap-6">
              <div className="space-y-5 lg:col-span-7 lg:space-y-6">
                <section className="overflow-hidden rounded-[28px] border border-[#1447e6]/10 bg-white shadow-[0_18px_50px_-38px_rgba(20,71,230,0.6)]">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-blue-100 bg-[#eef3ff] text-[#1447e6]">
                        <Volume2 className="size-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-[#0b1f52]">Nghe lại bài nói</h2>
                        <p className="text-xs text-slate-500">
                          Tua đến đoạn cần nghe và đối chiếu với nội dung slide.
                        </p>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                      <span className="font-mono tabular-nums">{wordsCount}</span> từ phát âm
                    </span>
                  </div>

                  <div className="space-y-5 p-5 sm:p-6">
                    <PresentationWaveformPlayer
                      bare
                      audioUrl={audioUrl}
                      durationLabel={presentationReview.duration}
                      wpm={presentationReview.wordsPerMinute}
                      fillers={presentationReview.fillers}
                      aiSummary={
                        evalFeedback?.elaboration_quality ||
                        'Bài nói duy trì tốc độ và phát âm tự nhiên.'
                      }
                    />

                    <div className="border-t border-slate-100 pt-5">
                      <Tabs defaultValue="transcript" className="w-full">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <TabsList className="h-9 rounded-xl border border-slate-200/80 bg-slate-100 p-1">
                            <TabsTrigger
                              value="transcript"
                              className="h-7 gap-1.5 rounded-lg px-3 text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-[#0b1f52] data-[state=active]:shadow-xs"
                            >
                              <Subtitles className="size-3.5" /> Lời nói đã ghi nhận
                            </TabsTrigger>
                            <TabsTrigger
                              value="slide"
                              className="h-7 gap-1.5 rounded-lg px-3 text-xs font-semibold data-[state=active]:bg-white data-[state=active]:text-[#0b1f52] data-[state=active]:shadow-xs"
                            >
                              <FileText className="size-3.5" /> Slide đối chiếu
                            </TabsTrigger>
                          </TabsList>
                          {fillers > 0 && (
                            <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-700">
                              <span className="inline-block size-2 rounded-full bg-amber-400" />
                              <span>Vàng: vị trí từ đệm</span>
                            </div>
                          )}
                        </div>

                        <TabsContent value="transcript" className="mt-3">
                          <div className="max-h-80 overflow-y-auto rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:p-5">
                            <div className="text-sm leading-7 text-slate-700 select-text">
                              <HighlightedTranscript
                                text={presentationReview.transcript}
                                fillersCount={presentationReview.fillers}
                              />
                            </div>
                          </div>
                        </TabsContent>

                        <TabsContent value="slide" className="mt-3">
                          <div className="max-h-80 overflow-y-auto rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:p-5">
                            <div className="font-mono text-sm leading-7 whitespace-pre-wrap text-slate-700 select-text">
                              {presentationReview.slideContent ||
                                '[Chưa có nội dung văn bản slide]'}
                            </div>
                          </div>
                        </TabsContent>
                      </Tabs>
                    </div>
                  </div>
                </section>

                <section className="overflow-hidden rounded-[28px] border border-[#1447e6]/10 bg-white shadow-[0_18px_50px_-38px_rgba(20,71,230,0.6)]">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
                    <div className="flex items-center gap-3">
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-blue-100 bg-[#eef3ff] text-[#1447e6]">
                        <Activity className="size-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-bold text-[#0b1f52]">
                          Bản đồ năng lực thuyết trình
                        </h2>
                        <p className="text-xs text-slate-500">
                          Phân tích 5 trục kỹ năng theo thang điểm 0–100.
                        </p>
                      </div>
                    </div>
                    <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                      Tổng kết:{' '}
                      <strong className="font-mono font-bold text-[#0b1f52]">
                        {overallScore}/100
                      </strong>
                    </span>
                  </div>
                  <div className="grid items-center gap-4 p-4 sm:p-6 md:grid-cols-[minmax(0,1fr)_220px]">
                    <Suspense
                      fallback={<Skeleton className="mx-auto h-[260px] w-full rounded-2xl" />}
                    >
                      <PresentationRadarChart
                        bare
                        data={radarData}
                        overallScore={overallScore}
                        className="h-[260px] sm:h-[280px]"
                      />
                    </Suspense>
                    <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4">
                      {radarData.map((metric) => {
                        const value = Math.max(0, Math.min(100, Math.round(metric.value)));
                        const barClass =
                          value >= 80
                            ? 'bg-emerald-500'
                            : value >= 60
                              ? 'bg-[#1447e6]'
                              : 'bg-amber-500';
                        return (
                          <div key={metric.label}>
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span className="font-medium text-slate-600">{metric.label}</span>
                              <span className="font-mono font-bold text-[#0b1f52] tabular-nums">
                                {value}
                              </span>
                            </div>
                            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-200/70">
                              <div
                                className={cn('h-full rounded-full', barClass)}
                                style={{ width: `${value}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </section>
              </div>

              <div className="space-y-5 lg:col-span-5 lg:space-y-6">
                <section className="overflow-hidden rounded-[28px] border border-[#1447e6]/10 bg-white shadow-[0_18px_50px_-38px_rgba(20,71,230,0.6)]">
                  <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-blue-100 bg-[#eef3ff] text-[#1447e6]">
                      <Layers className="size-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-[#0b1f52]">Chẩn đoán chi tiết</h2>
                      <p className="text-xs text-slate-500">
                        Bốn trụ cột tạo nên phần trình bày thuyết phục.
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 px-5 sm:px-6">
                    <div className="py-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#eef3ff] text-[11px] font-bold text-[#1447e6]">
                            1
                          </span>
                          <h3 className="text-sm font-bold text-[#0b1f52]">
                            Bao quát Slide &amp; Số liệu
                          </h3>
                        </div>
                        <Badge
                          variant="outline"
                          className={cn(
                            'rounded-full border px-2.5 py-0.5 text-[10px] font-semibold',
                            slideStatus.color,
                          )}
                        >
                          {slideStatus.label} ({slideCoverage}%)
                        </Badge>
                      </div>
                      <p className="mt-2 pl-[34px] text-sm leading-relaxed text-slate-600">
                        {slideStatus.feedback}
                      </p>
                    </div>

                    <div className="py-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#eef3ff] text-[11px] font-bold text-[#1447e6]">
                            2
                          </span>
                          <h3 className="text-sm font-bold text-[#0b1f52]">
                            Diễn giải &amp; Kể chuyện
                          </h3>
                        </div>
                        <Badge
                          variant="outline"
                          className={cn(
                            'rounded-full border px-2.5 py-0.5 text-[10px] font-semibold',
                            elaborationStatus.badgeClass,
                          )}
                        >
                          {elaborationStatus.label}
                        </Badge>
                      </div>
                      <p className="mt-2 pl-[34px] text-sm leading-relaxed text-slate-600">
                        {slideCoverage < 30
                          ? 'Thời lượng bài nói quá ngắn để đánh giá khả năng dẫn chứng và kể chuyện. Hãy thực hành nói đầy đủ các luận điểm.'
                          : evalFeedback?.elaboration_quality ||
                            'Khả năng dùng ngôn từ tự nhiên để phân tích và mở rộng ý tưởng.'}
                      </p>
                    </div>

                    <div className="py-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#eef3ff] text-[11px] font-bold text-[#1447e6]">
                            3
                          </span>
                          <h3 className="text-sm font-bold text-[#0b1f52]">
                            Giọng nói &amp; Nhịp điệu
                          </h3>
                        </div>
                        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 tabular-nums">
                          {presentationReview.wordsPerMinute} wpm
                        </span>
                      </div>
                      <p className="mt-2 pl-[34px] text-sm leading-relaxed text-slate-600">
                        {evalFeedback?.voice_feedback || voiceFallback}
                      </p>
                    </div>

                    <div className="py-4 pb-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#eef3ff] text-[11px] font-bold text-[#1447e6]">
                            4
                          </span>
                          <h3 className="text-sm font-bold text-[#0b1f52]">
                            Ngôn ngữ cơ thể &amp; Ánh mắt
                          </h3>
                        </div>
                        <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 tabular-nums">
                          Mắt {presentationReview.eyeContact}% · Tư thế {presentationReview.posture}
                          /100
                        </span>
                      </div>
                      <p className="mt-2 pl-[34px] text-sm leading-relaxed text-slate-600">
                        {evalFeedback?.body_language_feedback ||
                          'Tác phong nhìn thẳng vào máy quay và giữ vai cân bằng tốt, tạo được sự tự tin cần thiết.'}
                      </p>
                    </div>
                  </div>
                </section>

                <section className="overflow-hidden rounded-[28px] border border-[#1447e6]/10 bg-white shadow-[0_18px_50px_-38px_rgba(20,71,230,0.6)]">
                  <div className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-2xl border border-blue-100 bg-[#eef3ff] text-[#1447e6]">
                      <Target className="size-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-[#0b1f52]">Kế hoạch cho phiên tới</h2>
                      <p className="text-xs text-slate-500">
                        Điều nên giữ và việc cần làm tiếp theo.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-5 p-5 sm:p-6">
                    <div>
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-[0.08em] text-emerald-800 uppercase">
                          <CheckCircle2 className="size-4 text-emerald-600" /> Bạn đã làm tốt
                        </h3>
                        <span className="font-mono text-[10px] font-semibold text-slate-400">
                          {strengthItems.length} điểm
                        </span>
                      </div>
                      <div className="space-y-2">
                        {strengthItems.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-start gap-2.5 rounded-2xl border border-emerald-100 bg-emerald-50/50 px-3.5 py-3 text-sm leading-relaxed text-slate-700"
                          >
                            <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                              <CheckCircle2 className="size-3.5" />
                            </span>
                            <span>{item}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {improvementItems.length > 0 && (
                      <div className="border-t border-slate-100 pt-4">
                        <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold tracking-[0.08em] text-amber-800 uppercase">
                          <AlertTriangle className="size-4 text-amber-600" /> Điều cần cải thiện
                        </h3>
                        <div className="space-y-2">
                          {improvementItems.map((item, idx) => (
                            <div
                              key={idx}
                              className="flex items-start gap-2.5 rounded-2xl border border-amber-100 bg-amber-50/50 px-3.5 py-3 text-sm leading-relaxed text-slate-700"
                            >
                              <span className="mt-2 size-1.5 shrink-0 rounded-full bg-amber-500" />
                              <span>{item}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="border-t border-slate-100 pt-4">
                      <div className="mb-2.5 flex items-center justify-between gap-2">
                        <h3 className="flex items-center gap-1.5 text-xs font-bold tracking-[0.08em] text-[#0b1f52] uppercase">
                          <Lightbulb className="size-4 text-[#1447e6]" /> Việc cần làm để tăng điểm
                        </h3>
                        <span className="rounded-full border border-blue-100 bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-[#1447e6]">
                          Gợi ý AI
                        </span>
                      </div>
                      <div className="space-y-2">
                        {actionableTips.map((tip, idx) => (
                          <div
                            key={idx}
                            className="flex items-start gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-3 text-sm leading-relaxed text-slate-700"
                          >
                            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#1447e6] text-[11px] font-bold text-white">
                              {idx + 1}
                            </span>
                            <span className="flex-1">{tip}</span>
                            <span className="inline-flex shrink-0 items-center self-start rounded-full border border-slate-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                              {idx === 0
                                ? 'Ưu tiên 1'
                                : idx === 1
                                  ? 'Ưu tiên 2'
                                  : `Bước ${idx + 1}`}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1447e6]/10 bg-[#f5f8ff] p-4">
                      <div>
                        <p className="text-sm font-bold text-[#0b1f52]">Sẵn sàng thử lại?</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          Áp dụng các gợi ý trên để nâng điểm ở phiên tiếp theo.
                        </p>
                      </div>
                      <Link
                        to="/practice/setup"
                        className={cn(
                          buttonVariants({ variant: 'default', size: 'sm' }),
                          'h-9 gap-1.5 rounded-xl bg-[#1447e6] px-3.5 text-xs font-bold text-white shadow-md shadow-[#1447e6]/20 hover:bg-[#0f39c4]',
                        )}
                      >
                        Luyện phiên mới <ArrowRight className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </>
        )}
      </div>
    </StudentPageLayout>
  );
}
