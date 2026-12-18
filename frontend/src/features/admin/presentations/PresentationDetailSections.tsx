import type { ReactNode } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Eye,
  FileText,
  Gauge,
  Layers,
  Lightbulb,
  Loader2,
  Mic,
  PersonStanding,
  RotateCw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { cn } from '@/core/utils/cn';
import {
  PresentationRadarChart,
  type RadarDataPoint,
} from '@/features/presentation/components/PresentationRadarChart';
import { PresentationWaveformPlayer } from '@/features/presentation/components/PresentationWaveformPlayer';
import type { AdminPresentationSession } from '../api/adminPresentations';

const FILLER_WORD_REGEX =
  /(?<!\p{L})(ừm|ờ|à|thì|là|kiểu như|kiểu|nói chung là|ấy|tức là|dạ|hả|um|uh|er|ah|like|you know)(?!\p{L})/giu;
const FILLER_TEST_REGEX =
  /^(?:ừm|ờ|à|thì|là|kiểu như|kiểu|nói chung là|ấy|tức là|dạ|hả|um|uh|er|ah|like|you know)$/iu;

export function toNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function formatDuration(seconds?: number | null): string {
  const numeric = toNumber(seconds);
  if (numeric === null || numeric <= 0) return '00:00';
  const m = Math.floor(numeric / 60)
    .toString()
    .padStart(2, '0');
  const s = Math.floor(numeric % 60)
    .toString()
    .padStart(2, '0');
  return `${m}:${s}`;
}

export function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export type PresentationStatusKey = 'completed' | 'processing' | 'failed' | 'pending';

export function resolvePresentationStatus(status?: string | null): PresentationStatusKey {
  if (status === 'completed' || status === 'processing' || status === 'failed') {
    return status;
  }
  return 'pending';
}

const STATUS_META: Record<
  PresentationStatusKey,
  { label: string; badgeClass: string; dotClass: string }
> = {
  completed: {
    label: 'Hoàn thành',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    dotClass: 'bg-emerald-500',
  },
  processing: {
    label: 'Đang chấm AI',
    badgeClass: 'border-blue-200 bg-blue-50 text-blue-700',
    dotClass: 'bg-blue-500',
  },
  failed: {
    label: 'Lỗi chấm AI',
    badgeClass: 'border-rose-200 bg-rose-50 text-rose-700',
    dotClass: 'bg-rose-500',
  },
  pending: {
    label: 'Chờ xử lý',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-700',
    dotClass: 'bg-amber-500',
  },
};

export function PresentationStatusBadge({ status }: { status?: string | null }) {
  const key = resolvePresentationStatus(status);
  const meta = STATUS_META[key];

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold whitespace-nowrap',
        meta.badgeClass,
      )}
    >
      {key === 'processing' ? (
        <Loader2 className="size-3 animate-spin" aria-hidden="true" />
      ) : (
        <span className={cn('size-1.5 rounded-full', meta.dotClass)} aria-hidden="true" />
      )}
      {meta.label}
    </span>
  );
}

export function buildRadarMetrics(session: AdminPresentationSession | null): RadarDataPoint[] {
  if (!session) return [];

  if (session.radar_metrics && session.radar_metrics.length > 0) {
    return session.radar_metrics.map((metric) => ({
      ...metric,
      value: clampScore(toNumber(metric.value) ?? 0),
    }));
  }

  const wpm = toNumber(session.words_per_minute) ?? 0;

  return [
    {
      label: 'Bao quát Slide',
      shortLabel: 'Bao quát',
      value: clampScore(toNumber(session.slide_coverage_score) ?? 0),
    },
    {
      label: 'Diễn giải & Ví dụ',
      shortLabel: 'Diễn giải',
      value: clampScore(toNumber(session.overall_score) ?? 0),
    },
    {
      label: 'Nhịp điệu giọng',
      shortLabel: 'Giọng nói',
      value: clampScore((wpm / 160) * 100),
    },
    {
      label: 'Tương tác Camera',
      shortLabel: 'Ánh mắt',
      value: clampScore(toNumber(session.eye_contact_percent) ?? 0),
    },
    {
      label: 'Ổn định tư thế',
      shortLabel: 'Tư thế',
      value: clampScore(toNumber(session.posture_score) ?? 0),
    },
  ];
}

export function PresentationStatusBanner({
  session,
  isRetrying,
  onRetry,
}: {
  session: AdminPresentationSession;
  isRetrying: boolean;
  onRetry: () => void;
}) {
  const status = resolvePresentationStatus(session.status);

  if (status === 'failed') {
    return (
      <div
        role="alert"
        className="flex flex-col gap-4 rounded-2xl border border-rose-200 bg-gradient-to-r from-rose-50 via-rose-50/70 to-white p-4 sm:flex-row sm:items-start sm:justify-between sm:p-5"
      >
        <div className="flex items-start gap-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-rose-200/80 bg-rose-100 text-rose-600">
            <AlertTriangle className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-rose-900">Không thể hoàn tất chấm điểm AI</h3>
            <p className="mt-1 text-xs leading-relaxed font-medium text-rose-800">
              {session.error_message?.trim() || 'AI chưa thể chấm điểm bài thuyết trình này.'}
            </p>
            <p className="mt-1.5 text-[11px] leading-relaxed text-rose-700/80">
              Bạn có thể gửi yêu cầu chấm lại để AI phân tích lại bản ghi âm và nội dung slide của
              phiên này.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRetry}
          disabled={isRetrying}
          className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-bold text-white shadow-sm shadow-rose-600/20 transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isRetrying ? (
            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <RotateCw className="size-3.5" aria-hidden="true" />
          )}
          <span>{isRetrying ? 'Đang gửi yêu cầu...' : 'Chấm lại AI'}</span>
        </button>
      </div>
    );
  }

  if (status === 'processing') {
    const startedAt = session.started_processing_at || session.created_at;
    return (
      <div
        role="status"
        className="flex items-start gap-3.5 rounded-2xl border border-blue-200 bg-gradient-to-r from-blue-50 via-blue-50/60 to-white p-4 sm:p-5"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-blue-200/80 bg-blue-100 text-blue-600">
          <Loader2 className="size-5 animate-spin" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-blue-900">AI đang phân tích bài thuyết trình...</h3>
          <p className="mt-1 text-xs leading-relaxed text-blue-800/90">
            {startedAt ? `Bắt đầu xử lý lúc ${formatDateTime(startedAt)}. ` : ''}
            Kết quả sẽ tự động cập nhật khi AI hoàn tất, bạn không cần tải lại trang.
          </p>
        </div>
      </div>
    );
  }

  if (status === 'pending') {
    return (
      <div
        role="status"
        className="flex items-start gap-3.5 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 via-amber-50/60 to-white p-4 sm:p-5"
      >
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-amber-200/80 bg-amber-100 text-amber-600">
          <Clock className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-amber-900">Phiên đang chờ AI xử lý...</h3>
          <p className="mt-1 text-xs leading-relaxed text-amber-800/90">
            {session.created_at ? `Tạo lúc ${formatDateTime(session.created_at)}. ` : ''}
            Phiên sẽ sớm được đưa vào hàng đợi chấm điểm và tự động cập nhật khi có kết quả.
          </p>
        </div>
      </div>
    );
  }

  return null;
}

export function PresentationDetailSkeleton() {
  return (
    <div className="space-y-5" aria-busy="true" aria-label="Đang tải chi tiết phiên thuyết trình">
      <span className="sr-only">Đang tải dữ liệu bài thuyết trình...</span>
      <div className="h-20 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      <div className="grid animate-pulse gap-4 xl:grid-cols-[1.1fr_2fr]">
        <div className="h-44 rounded-2xl border border-slate-200 bg-white" />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="h-[124px] rounded-2xl border border-slate-200 bg-white p-4">
              <div className="h-3 w-16 rounded bg-slate-200" />
              <div className="mt-4 h-6 w-20 rounded bg-slate-200" />
              <div className="mt-3 h-1.5 w-full rounded bg-slate-100" />
            </div>
          ))}
        </div>
      </div>
      <div className="grid animate-pulse gap-4 lg:grid-cols-2">
        <div className="h-64 rounded-2xl border border-slate-200 bg-white" />
        <div className="h-64 rounded-2xl border border-slate-200 bg-white" />
      </div>
      <div className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white" />
    </div>
  );
}

export function PresentationDetailErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-white px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-500">
        <AlertTriangle className="size-6" aria-hidden="true" />
      </span>
      <p className="mt-4 text-sm font-bold text-slate-900">
        Không thể tải thông tin bài thuyết trình.
      </p>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
        Vui lòng thử lại hoặc đóng cửa sổ để xem phiên thuyết trình khác.
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-4 inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-4 text-xs font-bold text-white shadow-sm transition hover:bg-rose-700"
      >
        <RotateCw className="size-3.5" aria-hidden="true" />
        <span>Thử lại</span>
      </button>
    </div>
  );
}

interface ScoreGrade {
  label: string;
  badgeClass: string;
  dotClass: string;
  ringColor: string;
}

function getScoreGrade(score: number | null): ScoreGrade {
  if (score === null) {
    return {
      label: 'Chưa chấm điểm',
      badgeClass: 'border-slate-200 bg-slate-50 text-slate-600',
      dotClass: 'bg-slate-400',
      ringColor: '#cbd5e1',
    };
  }
  if (score >= 80) {
    return {
      label: 'Xuất sắc',
      badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      dotClass: 'bg-emerald-500',
      ringColor: '#059669',
    };
  }
  if (score >= 65) {
    return {
      label: 'Đạt chuẩn',
      badgeClass: 'border-blue-200 bg-blue-50 text-blue-700',
      dotClass: 'bg-blue-500',
      ringColor: '#1447e6',
    };
  }
  return {
    label: 'Cần rèn luyện',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-700',
    dotClass: 'bg-amber-500',
    ringColor: '#d97706',
  };
}

function buildScoreSummary(session: AdminPresentationSession, score: number | null): string {
  if (score === null) {
    return 'Phiên này chưa có điểm tổng quan. Bạn vẫn có thể xem các chỉ số chi tiết và gửi yêu cầu chấm lại nếu cần.';
  }

  const fillers = toNumber(session.fillers_count) ?? 0;
  const wpm = toNumber(session.words_per_minute);

  if (score >= 80) {
    return fillers <= 2
      ? 'Bài thuyết trình rất ấn tượng: nội dung rõ ràng, nhịp nói ổn định và kiểm soát từ đệm tốt.'
      : 'Bài thuyết trình có nền tảng tốt; hãy tiết chế từ đệm để nâng cao hơn nữa độ lưu loát.';
  }
  if (score >= 65) {
    return `Bài thuyết trình đạt yêu cầu cơ bản${
      wpm !== null ? ` với tốc độ ${Math.round(wpm)} từ/phút` : ''
    }. Tập trung cải thiện các chỉ số còn thấp để bứt phá ở phiên tiếp theo.`;
  }
  return 'Bài thuyết trình còn nhiều điểm cần cải thiện về nội dung, nhịp nói hoặc phong thái. Hãy tham khảo gợi ý chi tiết bên dưới để luyện tập thêm.';
}

function ScoreRing({ score }: { score: number | null }) {
  const grade = getScoreGrade(score);
  const clamped = score !== null ? clampScore(score) : 0;
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative flex size-32 shrink-0 items-center justify-center rounded-full bg-white shadow-[0_14px_34px_-18px_rgba(11,31,82,0.28)] ring-1 ring-slate-100 sm:size-36"
      role="img"
      aria-label={score !== null ? `Điểm tổng quan ${clamped} trên 100` : 'Chưa có điểm tổng quan'}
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
          stroke={grade.ringColor}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="relative flex flex-col items-center justify-center">
        {score !== null ? (
          <span className="font-mono text-4xl leading-none font-black tracking-tight text-[#0b1f52] tabular-nums">
            {clamped}
            <span className="ml-0.5 text-xs font-bold text-slate-400">/100</span>
          </span>
        ) : (
          <span className="font-mono text-4xl leading-none font-black text-slate-300">—</span>
        )}
        <span className="mt-1.5 text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
          Điểm tổng quan
        </span>
      </div>
    </div>
  );
}

function MetricTile({
  icon,
  iconClass,
  label,
  value,
  unit,
  helper,
  helperClass = 'text-slate-500',
  progress,
  barClass = 'bg-indigo-500',
  highlightClass,
}: {
  icon: ReactNode;
  iconClass: string;
  label: string;
  value: string;
  unit?: string;
  helper: string;
  helperClass?: string;
  progress?: number | null;
  barClass?: string;
  highlightClass?: string;
}) {
  const hasProgress = typeof progress === 'number' && Number.isFinite(progress);

  return (
    <div
      className={cn(
        'flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition-colors hover:border-indigo-200',
        highlightClass,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[10px] leading-tight font-bold tracking-[0.06em] text-slate-500 uppercase">
          {label}
        </span>
        <span
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-xl border',
            iconClass,
          )}
        >
          {icon}
        </span>
      </div>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="text-xl font-black tracking-tight text-[#0b1f52] tabular-nums">
          {value}
        </span>
        {unit && value !== '—' && (
          <span className="text-[10px] font-medium text-slate-400">{unit}</span>
        )}
      </div>
      <div className="mt-auto pt-3">
        {hasProgress && (
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={cn('h-full rounded-full transition-all duration-500', barClass)}
              style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
            />
          </div>
        )}
        <p className={cn('mt-2 text-[10px] leading-snug font-medium', helperClass)}>{helper}</p>
      </div>
    </div>
  );
}

export function PresentationOverview({ session }: { session: AdminPresentationSession }) {
  const score = toNumber(session.overall_score);
  const normalizedScore = score !== null ? clampScore(score) : null;
  const grade = getScoreGrade(normalizedScore);
  const summary = buildScoreSummary(session, normalizedScore);

  const wpm = toNumber(session.words_per_minute);
  const fillers = toNumber(session.fillers_count) ?? 0;
  const durationSeconds =
    toNumber(session.duration_seconds) ?? toNumber(session.audio_duration_seconds);
  const eyeContact = toNumber(session.eye_contact_percent);
  const posture = toNumber(session.posture_score);
  const coverage = toNumber(session.slide_coverage_score);

  const wpmHint =
    wpm === null
      ? 'Chưa có dữ liệu tốc độ'
      : wpm < 115
        ? 'Hơi chậm · Lý tưởng 115–135'
        : wpm > 135
          ? 'Hơi nhanh · Lý tưởng 115–135'
          : 'Trong khoảng lý tưởng 115–135';
  const wpmInRange = wpm !== null && wpm >= 115 && wpm <= 135;

  const fillersHint =
    fillers === 0
      ? 'Không phát hiện từ đệm'
      : fillers <= 5
        ? 'Mức ổn, tiếp tục duy trì'
        : 'Nên hạn chế từ đệm khi nói';

  const eyeHint =
    eyeContact === null
      ? 'Chưa có dữ liệu tương tác'
      : eyeContact >= 80
        ? 'Rất tốt, duy trì ánh nhìn'
        : eyeContact >= 65
          ? 'Ổn định, có thể cải thiện thêm'
          : 'Cần tăng tương tác với camera';

  const postureHint =
    posture === null
      ? 'Chưa có dữ liệu tư thế'
      : posture >= 80
        ? 'Rất vững vàng và tự tin'
        : posture >= 65
          ? 'Ổn định, giữ thẳng người hơn'
          : 'Cần luyện thêm tư thế đứng';

  const coverageHint =
    coverage === null
      ? 'Chưa có dữ liệu bao quát slide'
      : coverage >= 80
        ? 'Bao quát tốt nội dung slide'
        : coverage >= 65
          ? 'Đạt chuẩn, có thể mở rộng thêm'
          : 'Cần bổ sung nội dung từ slide';

  return (
    <section aria-label="Tổng quan chỉ số phiên thuyết trình" className="space-y-4">
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-br from-white via-white to-indigo-50/70 p-5 shadow-[0_10px_30px_-24px_rgba(20,71,230,0.35)] sm:p-6">
        <div
          className="pointer-events-none absolute -top-16 -right-10 size-44 rounded-full bg-indigo-100/50 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:gap-6">
          <ScoreRing score={normalizedScore} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.08em] text-slate-500 uppercase">
              <Award className="size-3.5 text-indigo-600" aria-hidden="true" />
              <span>Điểm tổng quan</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold',
                  grade.badgeClass,
                )}
              >
                <span className={cn('size-1.5 rounded-full', grade.dotClass)} aria-hidden="true" />
                {grade.label}
              </span>
              {session.is_reading_slides && (
                <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                  Đọc slide
                </span>
              )}
            </div>
            <p className="mt-2.5 max-w-2xl text-xs leading-relaxed text-slate-600 sm:text-sm">
              {summary}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <MetricTile
          icon={<Gauge className="size-4" aria-hidden="true" />}
          iconClass="border-blue-100 bg-blue-50 text-blue-600"
          label="Tốc độ (WPM)"
          value={wpm !== null ? `${Math.round(wpm)}` : '—'}
          unit="từ/phút"
          helper={wpmHint}
          helperClass={wpmInRange ? 'text-emerald-600' : 'text-slate-500'}
          progress={wpm !== null ? (wpm / 160) * 100 : null}
          barClass={wpmInRange ? 'bg-emerald-500' : 'bg-blue-500'}
        />
        <MetricTile
          icon={<AlertTriangle className="size-4" aria-hidden="true" />}
          iconClass={
            fillers > 5
              ? 'border-amber-200 bg-amber-100 text-amber-700'
              : 'border-amber-100 bg-amber-50 text-amber-600'
          }
          label="Từ đệm (Fillers)"
          value={fillers.toString()}
          unit="từ"
          helper={fillersHint}
          helperClass={fillers > 5 ? 'text-amber-700' : 'text-slate-500'}
          progress={fillers * 10}
          barClass={fillers === 0 ? 'bg-emerald-500' : 'bg-amber-500'}
          highlightClass={fillers > 5 ? 'border-amber-300 bg-amber-50/60' : undefined}
        />
        <MetricTile
          icon={<Clock className="size-4" aria-hidden="true" />}
          iconClass="border-emerald-100 bg-emerald-50 text-emerald-600"
          label="Thời lượng"
          value={durationSeconds !== null ? formatDuration(durationSeconds) : '—'}
          helper={durationSeconds !== null ? 'Thời lượng bài thuyết trình' : 'Chưa có thời lượng'}
        />
        <MetricTile
          icon={<Eye className="size-4" aria-hidden="true" />}
          iconClass="border-sky-100 bg-sky-50 text-sky-600"
          label="Tương tác camera"
          value={eyeContact !== null ? `${clampScore(eyeContact)}%` : '—'}
          helper={eyeHint}
          helperClass={
            eyeContact !== null && eyeContact >= 80 ? 'text-emerald-600' : 'text-slate-500'
          }
          progress={eyeContact}
          barClass={
            eyeContact !== null && eyeContact >= 80
              ? 'bg-emerald-500'
              : eyeContact !== null && eyeContact >= 65
                ? 'bg-blue-500'
                : 'bg-amber-500'
          }
        />
        <MetricTile
          icon={<PersonStanding className="size-4" aria-hidden="true" />}
          iconClass="border-violet-100 bg-violet-50 text-violet-600"
          label="Ổn định tư thế"
          value={posture !== null ? `${clampScore(posture)}/100` : '—'}
          helper={postureHint}
          helperClass={posture !== null && posture >= 80 ? 'text-emerald-600' : 'text-slate-500'}
          progress={posture}
          barClass={
            posture !== null && posture >= 80
              ? 'bg-emerald-500'
              : posture !== null && posture >= 65
                ? 'bg-blue-500'
                : 'bg-amber-500'
          }
        />
        <MetricTile
          icon={<Layers className="size-4" aria-hidden="true" />}
          iconClass="border-indigo-100 bg-indigo-50 text-indigo-600"
          label="Bao quát slide"
          value={coverage !== null ? `${clampScore(coverage)}/100` : '—'}
          helper={coverageHint}
          helperClass={coverage !== null && coverage >= 80 ? 'text-emerald-600' : 'text-slate-500'}
          progress={coverage}
          barClass={
            coverage !== null && coverage >= 80
              ? 'bg-emerald-500'
              : coverage !== null && coverage >= 65
                ? 'bg-blue-500'
                : 'bg-amber-500'
          }
        />
      </div>
    </section>
  );
}

export function PresentationMediaSection({
  session,
  radarData,
  audioUrl,
}: {
  session: AdminPresentationSession;
  radarData: RadarDataPoint[];
  audioUrl: string | null;
}) {
  const durationSeconds =
    toNumber(session.duration_seconds) ?? toNumber(session.audio_duration_seconds);
  const durationLabel = formatDuration(durationSeconds);
  const overallScore = clampScore(toNumber(session.overall_score) ?? 0);
  const wpm = toNumber(session.words_per_minute) ?? 0;
  const fillers = toNumber(session.fillers_count) ?? 0;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section
        aria-label="Ghi âm và biểu đồ sóng âm"
        className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
      >
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 text-blue-600">
              <Volume2 className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#0b1f52]">Ghi âm & biểu đồ sóng âm</h3>
              <p className="text-[11px] text-slate-500">
                {audioUrl ? 'Nghe lại và theo dõi nhịp điệu phát âm' : 'Chưa có bản ghi âm'}
              </p>
            </div>
          </div>
          {audioUrl && (
            <a
              href={audioUrl}
              target="_blank"
              rel="noopener noreferrer"
              download
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-600 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800"
            >
              <Download className="size-3.5" aria-hidden="true" />
              <span>Tải âm thanh</span>
            </a>
          )}
        </div>
        <PresentationWaveformPlayer
          audioUrl={audioUrl}
          durationLabel={durationLabel}
          wpm={wpm}
          fillers={fillers}
          aiSummary={session.voice_feedback?.trim() || undefined}
          bare
        />
      </section>

      <section
        aria-label="Biểu đồ năng lực đa chiều"
        className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
      >
        <div className="mb-3 flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600">
              <Activity className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-[#0b1f52]">Biểu đồ năng lực đa chiều</h3>
              <p className="text-[11px] text-slate-500">Phân tích tương quan 5 tiêu chí</p>
            </div>
          </div>
          <span className="shrink-0 rounded-full border border-indigo-100 bg-indigo-50 px-2.5 py-1 font-mono text-[11px] font-bold text-indigo-700 tabular-nums">
            {toNumber(session.overall_score) !== null ? `${overallScore}/100` : '—'}
          </span>
        </div>
        <div className="flex-1">
          <PresentationRadarChart data={radarData} overallScore={overallScore} bare />
        </div>
        {radarData.length > 0 && (
          <div className="mt-2 flex flex-wrap justify-center gap-1.5 border-t border-slate-100 pt-3">
            {radarData.map((point) => (
              <span
                key={point.label}
                className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-500"
              >
                <span>{point.shortLabel || point.label}</span>
                <strong className="font-mono font-bold text-[#0b1f52] tabular-nums">
                  {clampScore(point.value)}
                </strong>
              </span>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function PresentationTranscriptCard({
  transcript,
  onCopy,
}: {
  transcript?: string | null;
  onCopy: (text: string) => void;
}) {
  const hasTranscript = Boolean(transcript?.trim());
  const transcriptWords = hasTranscript ? transcript!.trim().split(/\s+/).length : 0;
  const transcriptChars = transcript?.length ?? 0;

  return (
    <section
      aria-label="Bản ghi lời nói"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-indigo-100 bg-indigo-50 text-indigo-600">
            <FileText className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-[#0b1f52]">Bản ghi lời nói (Transcript)</h3>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {transcriptWords.toLocaleString('vi-VN')} từ ·{' '}
              {transcriptChars.toLocaleString('vi-VN')} ký tự
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
            <span className="inline-block size-2 rounded-full bg-amber-400" aria-hidden="true" />
            Màu vàng: Từ đệm (Filler words)
          </span>
          <button
            type="button"
            onClick={() => transcript && onCopy(transcript)}
            disabled={!hasTranscript}
            aria-label="Sao chép bản ghi"
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-600 shadow-xs transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Copy className="size-3.5" aria-hidden="true" />
            <span>Sao chép</span>
          </button>
        </div>
      </div>

      <div className="max-h-64 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-700">
        {hasTranscript ? (
          <div className="whitespace-pre-wrap">
            {transcript!.split(FILLER_WORD_REGEX).map((chunk, i) => {
              const isFiller = FILLER_TEST_REGEX.test(chunk);
              if (isFiller) {
                return (
                  <mark
                    key={i}
                    title="Từ đệm nhận diện bởi AI"
                    className="rounded border border-amber-300 bg-amber-200/80 px-1 py-0.5 font-bold text-amber-950"
                  >
                    {chunk}
                  </mark>
                );
              }
              return <span key={i}>{chunk}</span>;
            })}
          </div>
        ) : (
          <p className="text-xs text-slate-400 italic">
            Chưa có bản ghi văn bản hoặc bài nói chưa được chuyển đổi âm thanh thành văn bản.
          </p>
        )}
      </div>
    </section>
  );
}

export function PresentationSlideCard({
  session,
  onCopy,
}: {
  session: AdminPresentationSession;
  onCopy: (text: string) => void;
}) {
  const content = session.slide_content?.trim() ? session.slide_content : '';
  const hasSlideContent = Boolean(session.has_slide_content) || Boolean(content);

  return (
    <section
      aria-label="Tài liệu và slide đính kèm"
      className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-sky-100 bg-sky-50 text-sky-600">
            <Layers className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-[#0b1f52]">Tài liệu / Slide đính kèm</h3>
            <p className="text-[11px] text-slate-500 tabular-nums">
              {hasSlideContent
                ? content
                  ? `${content.length.toLocaleString('vi-VN')} ký tự`
                  : 'Đã ghi nhận tài liệu/slide'
                : 'Không có tài liệu/slide'}
            </p>
          </div>
        </div>
        {content && (
          <button
            type="button"
            onClick={() => onCopy(content)}
            aria-label="Sao chép nội dung slide"
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-600 shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
          >
            <Copy className="size-3.5" aria-hidden="true" />
            <span>Sao chép</span>
          </button>
        )}
      </div>

      {content ? (
        <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/70 p-4 text-sm leading-relaxed whitespace-pre-wrap text-slate-700">
          {content}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-4 py-8 text-center text-xs text-slate-400 italic">
          Chưa có tài liệu/slide đính kèm.
        </div>
      )}
    </section>
  );
}

function cleanList(items?: string[] | null): string[] {
  if (!Array.isArray(items)) return [];
  return items.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
}

export function PresentationFeedbackSection({ session }: { session: AdminPresentationSession }) {
  const strengths = cleanList(session.strengths);
  const improvements = cleanList(session.improvements);
  const tips = cleanList(session.actionable_tips);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <section
        aria-label="Điểm mạnh nổi bật"
        className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-5"
      >
        <div className="mb-3 flex items-center gap-2 text-emerald-800">
          <span className="flex size-8 items-center justify-center rounded-xl border border-emerald-200/70 bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="size-4" aria-hidden="true" />
          </span>
          <h3 className="text-xs font-black tracking-wider uppercase">Điểm mạnh nổi bật</h3>
        </div>
        {strengths.length > 0 ? (
          <ul className="space-y-2 text-xs leading-relaxed text-emerald-950">
            {strengths.map((item, idx) => (
              <li key={`strength-${idx}`} className="flex items-start gap-2.5">
                <span
                  className="mt-1.5 size-1.5 shrink-0 rounded-full bg-emerald-500"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-400 italic">Chưa có dữ liệu điểm mạnh.</p>
        )}
      </section>

      <section
        aria-label="Gợi ý cải thiện"
        className="rounded-2xl border border-blue-100 bg-blue-50/50 p-5"
      >
        <div className="mb-3 flex items-center gap-2 text-blue-800">
          <span className="flex size-8 items-center justify-center rounded-xl border border-blue-200/70 bg-blue-100 text-blue-600">
            <Lightbulb className="size-4" aria-hidden="true" />
          </span>
          <h3 className="text-xs font-black tracking-wider uppercase">Gợi ý cải thiện</h3>
        </div>
        {improvements.length > 0 || tips.length > 0 ? (
          <ul className="space-y-2 text-xs leading-relaxed text-blue-950">
            {improvements.map((item, idx) => (
              <li key={`improvement-${idx}`} className="flex items-start gap-2.5">
                <span
                  className="mt-1.5 size-1.5 shrink-0 rounded-full bg-blue-500"
                  aria-hidden="true"
                />
                <span>{item}</span>
              </li>
            ))}
            {tips.map((tip, idx) => (
              <li key={`tip-${idx}`} className="flex items-start gap-2.5 font-medium">
                <Sparkles className="mt-0.5 size-3.5 shrink-0 text-indigo-500" aria-hidden="true" />
                <span>Mẹo: {tip}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-slate-400 italic">Chưa có dữ liệu cải thiện.</p>
        )}
      </section>
    </div>
  );
}

function formatElaborationQuality(raw: unknown): string | null {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? String(raw) : null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  return null;
}

function NarrativeCard({
  icon,
  iconClass,
  title,
  text,
  className,
}: {
  icon: ReactNode;
  iconClass: string;
  title: string;
  text: string;
  className?: string;
}) {
  return (
    <section
      className={cn(
        'rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]',
        className,
      )}
    >
      <div className="mb-2.5 flex items-center gap-2.5">
        <span
          className={cn('flex size-8 items-center justify-center rounded-xl border', iconClass)}
        >
          {icon}
        </span>
        <h3 className="text-xs font-black tracking-wider text-slate-700 uppercase">{title}</h3>
      </div>
      <p className="text-xs leading-relaxed whitespace-pre-wrap text-slate-600">{text}</p>
    </section>
  );
}

export function PresentationNarrativeFeedbackSection({
  session,
}: {
  session: AdminPresentationSession;
}) {
  const voice = session.voice_feedback?.trim() || null;
  const body = session.body_language_feedback?.trim() || null;
  const elaboration = formatElaborationQuality(session.elaboration_quality as unknown);

  if (!voice && !body && !elaboration) return null;

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {voice && (
        <NarrativeCard
          icon={<Mic className="size-4" aria-hidden="true" />}
          iconClass="border-sky-100 bg-sky-50 text-sky-600"
          title="Phản hồi giọng nói"
          text={voice}
        />
      )}
      {body && (
        <NarrativeCard
          icon={<Eye className="size-4" aria-hidden="true" />}
          iconClass="border-violet-100 bg-violet-50 text-violet-600"
          title="Phản hồi ngôn ngữ cơ thể"
          text={body}
        />
      )}
      {elaboration && (
        <NarrativeCard
          icon={<Sparkles className="size-4" aria-hidden="true" />}
          iconClass="border-indigo-100 bg-indigo-50 text-indigo-600"
          title="Chất lượng diễn giải"
          text={elaboration}
          className={voice && body ? 'md:col-span-2' : undefined}
        />
      )}
    </div>
  );
}

export function PresentationMetadataFooter({ session }: { session: AdminPresentationSession }) {
  const language = session.language?.toLowerCase();
  const languageLabel =
    language === 'vi'
      ? 'Tiếng Việt'
      : language === 'en'
        ? 'English'
        : session.language
          ? session.language.toUpperCase()
          : '—';

  return (
    <footer
      aria-label="Thông tin phiên thuyết trình"
      className="rounded-2xl border border-slate-200/70 bg-slate-50/80 px-4 py-3"
    >
      <dl className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[11px] text-slate-500">
        <div className="flex items-center gap-1.5">
          <dt className="font-semibold text-slate-600">Ngôn ngữ:</dt>
          <dd>{languageLabel}</dd>
        </div>
        {session.created_at && (
          <div className="flex items-center gap-1.5">
            <dt className="font-semibold text-slate-600">Tạo lúc:</dt>
            <dd className="tabular-nums">{formatDateTime(session.created_at)}</dd>
          </div>
        )}
        {session.updated_at && (
          <div className="flex items-center gap-1.5">
            <dt className="font-semibold text-slate-600">Cập nhật:</dt>
            <dd className="tabular-nums">{formatDateTime(session.updated_at)}</dd>
          </div>
        )}
        {session.started_processing_at && (
          <div className="flex items-center gap-1.5">
            <dt className="font-semibold text-slate-600">Bắt đầu xử lý:</dt>
            <dd className="tabular-nums">{formatDateTime(session.started_processing_at)}</dd>
          </div>
        )}
        <div className="flex min-w-0 items-center gap-1.5">
          <dt className="font-semibold text-slate-600">Mã phiên:</dt>
          <dd
            className="max-w-[220px] truncate font-mono text-[10px] text-slate-500"
            title={session.id}
          >
            {session.id}
          </dd>
        </div>
      </dl>
    </footer>
  );
}
