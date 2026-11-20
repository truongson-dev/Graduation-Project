import React, { useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle,
  Clock,
  FileText,
  Lightbulb,
  Loader2,
  Mic,
  Presentation as PresentationIcon,
  X,
} from 'lucide-react';
import { PresentationWaveformPlayer } from '@/features/presentation/components/PresentationWaveformPlayer';
import {
  PresentationRadarChart,
  type RadarDataPoint,
} from '@/features/presentation/components/PresentationRadarChart';
import {
  getAdminPresentationAudioUrl,
  useAdminPresentationDetail,
  type AdminPresentationSession,
} from '../api/adminPresentations';
import { TeacherNotesForm } from './TeacherNotesForm';

export interface PresentationDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionId?: string | null;
  initialSession?: AdminPresentationSession | null;
  className?: string;
}

const DEFAULT_RADAR_METRICS: RadarDataPoint[] = [
  { label: 'Bao quát Slide', value: 0, shortLabel: 'Bao quát' },
  { label: 'Diễn giải & Ví dụ', value: 0, shortLabel: 'Diễn giải' },
  { label: 'Nhịp điệu giọng', value: 0, shortLabel: 'Giọng nói' },
  { label: 'Tương tác Camera', value: 0, shortLabel: 'Ánh mắt' },
  { label: 'Ổn định tư thế', value: 0, shortLabel: 'Tư thế' },
];

const FILLER_WORD_REGEX =
  /(?<!\p{L})(ừm|ờ|à|thì|là|kiểu như|kiểu|nói chung là|ấy|tức là|dạ|hả|um|uh|er|ah|like|you know)(?!\p{L})/giu;
const FILLER_TEST_REGEX =
  /^(?:ừm|ờ|à|thì|là|kiểu như|kiểu|nói chung là|ấy|tức là|dạ|hả|um|uh|er|ah|like|you know)$/iu;

function formatDuration(seconds?: number): string {
  if (!seconds || Number.isNaN(seconds) || seconds <= 0) return '00:00';
  const m = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const s = Math.floor(seconds % 60)
    .toString()
    .padStart(2, '0');
  return `${m}:${s}`;
}

export const PresentationDetailModal: React.FC<PresentationDetailModalProps> = ({
  isOpen,
  onClose,
  sessionId,
  initialSession,
  className = '',
}) => {
  // Query detail if sessionId is provided
  const queryResult = useAdminPresentationDetail(isOpen ? sessionId : null);
  const fetchedSession = queryResult?.data;
  const isPending = queryResult?.isPending ?? false;
  const isError = queryResult?.isError ?? false;
  const refetch = queryResult?.refetch ?? (() => {});

  const session = fetchedSession || initialSession;

  // ESC to close modal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const studentName = session?.student?.name || session?.user?.name || 'Học viên ẩn danh';
  const studentEmail = session?.student?.email || session?.user?.email;

  // Radar metrics formatting
  const radarData: RadarDataPoint[] = useMemo(() => {
    if (session?.radar_metrics && session.radar_metrics.length > 0) {
      return session.radar_metrics;
    }
    if (!session) return DEFAULT_RADAR_METRICS;
    return [
      {
        label: 'Bao quát Slide',
        value: Number(session.slide_coverage_score ?? 0),
        shortLabel: 'Bao quát',
      },
      {
        label: 'Diễn giải & Ví dụ',
        value: Number(session.overall_score ?? 0),
        shortLabel: 'Diễn giải',
      },
      {
        label: 'Nhịp điệu giọng',
        value: Math.min(100, Math.round(((session.words_per_minute ?? 0) / 160) * 100)),
        shortLabel: 'Giọng nói',
      },
      {
        label: 'Tương tác Camera',
        value: Number(session.eye_contact_percent ?? 0),
        shortLabel: 'Ánh mắt',
      },
      {
        label: 'Ổn định tư thế',
        value: Number(session.posture_score ?? 0),
        shortLabel: 'Tư thế',
      },
    ];
  }, [session]);

  const audioUrl = useMemo(() => {
    if (!session?.id) return null;
    return (
      session.audio_url || session.audio_stream_url || getAdminPresentationAudioUrl(session.id)
    );
  }, [session]);

  if (!isOpen) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 ${className}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-session-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog Content */}
      <div className="relative flex max-h-[92vh] w-full max-w-5xl flex-col rounded-3xl border border-slate-200 bg-white shadow-2xl transition-all">
        {/* Sticky Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
              <PresentationIcon className="size-5" />
            </div>
            <div>
              <h2
                id="modal-session-title"
                className="text-base font-extrabold text-[#18345c] sm:text-lg"
              >
                {session?.title || 'Chi tiết phiên thuyết trình'}
              </h2>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-semibold text-slate-700">{studentName}</span>
                {studentEmail && <span>• {studentEmail}</span>}
                {session?.created_at && (
                  <span>• {new Date(session.created_at).toLocaleDateString('vi-VN')}</span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ"
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto p-6 text-slate-800">
          {isPending && !session ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-400">
              <Loader2 className="size-8 animate-spin text-indigo-600" />
              <p className="mt-3 text-sm font-semibold">Đang tải dữ liệu bài thuyết trình...</p>
            </div>
          ) : isError && !session ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-rose-700">
              <AlertTriangle className="mx-auto size-8 text-rose-500" />
              <p className="mt-2 text-sm font-bold">Không thể tải thông tin bài thuyết trình.</p>
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-3 rounded-xl bg-rose-600 px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-rose-700"
              >
                Thử lại
              </button>
            </div>
          ) : session ? (
            <>
              {/* Quick KPI stats */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                    <Award className="size-4 text-indigo-600" />
                    <span>Điểm tổng quan</span>
                  </div>
                  <p className="mt-1.5 text-2xl font-black text-[#18345c]">
                    {session.overall_score !== null && session.overall_score !== undefined
                      ? `${session.overall_score}/100`
                      : '—'}
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                    <Mic className="size-4 text-blue-600" />
                    <span>Tốc độ (WPM)</span>
                  </div>
                  <p className="mt-1.5 text-2xl font-black text-[#18345c]">
                    {session.words_per_minute ?? '—'}{' '}
                    <span className="text-xs font-normal text-slate-400">từ/phút</span>
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                    <AlertTriangle className="size-4 text-amber-500" />
                    <span>Từ đệm (Fillers)</span>
                  </div>
                  <p className="mt-1.5 text-2xl font-black text-[#18345c]">
                    {session.fillers_count ?? 0}{' '}
                    <span className="text-xs font-normal text-slate-400">từ</span>
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
                    <Clock className="size-4 text-emerald-600" />
                    <span>Thời lượng</span>
                  </div>
                  <p className="mt-1.5 text-2xl font-black text-[#18345c]">
                    {formatDuration(session.duration_seconds)}
                  </p>
                </div>
              </div>

              {/* Grid 2 Columns: Waveform Audio & Radar Chart */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {/* Audio Waveform Player */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-600">
                      Ghi âm & Biểu đồ sóng âm
                    </h3>
                    <span className="text-[11px] font-semibold text-slate-400">HTML5 Audio</span>
                  </div>
                  <PresentationWaveformPlayer
                    audioUrl={audioUrl}
                    durationLabel={formatDuration(session.duration_seconds)}
                    wpm={session.words_per_minute ?? 0}
                    fillers={session.fillers_count ?? 0}
                    aiSummary={session.voice_feedback || undefined}
                    bare
                  />
                </div>

                {/* Radar Chart */}
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-600">
                      Biểu đồ năng lực đa chiều
                    </h3>
                    <span className="text-[11px] font-semibold text-indigo-600">
                      {session.overall_score ?? 0} / 100 điểm
                    </span>
                  </div>
                  <PresentationRadarChart
                    data={radarData}
                    overallScore={session.overall_score ?? 0}
                    bare
                  />
                </div>
              </div>

              {/* Transcript with highlighted filler words */}
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                  <div className="flex items-center gap-2">
                    <FileText className="size-4 text-indigo-600" />
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-700">
                      Bản ghi lời nói (Transcript)
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500">
                    <span className="inline-block size-2 rounded-full bg-amber-400" />
                    <span>Màu vàng: Từ đệm (Filler words)</span>
                  </div>
                </div>

                <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/60 p-4 font-mono text-xs leading-relaxed text-slate-700">
                  {session.transcript ? (
                    <div className="whitespace-pre-wrap">
                      {session.transcript.split(FILLER_WORD_REGEX).map((chunk, i) => {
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
                    <p className="italic text-slate-400">
                      Chưa có bản ghi văn bản hoặc bài nói chưa được chuyển đổi âm thanh thành văn
                      bản.
                    </p>
                  )}
                </div>
              </div>

              {/* Strengths & Improvements / Tips */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {/* Strengths */}
                <div className="rounded-2xl border border-emerald-100 bg-emerald-50/40 p-4">
                  <div className="mb-2 flex items-center gap-2 font-bold text-emerald-800">
                    <CheckCircle className="size-4 text-emerald-600" />
                    <h4 className="text-xs uppercase tracking-wider">Điểm mạnh nổi bật</h4>
                  </div>
                  {session.strengths && session.strengths.length > 0 ? (
                    <ul className="space-y-1.5 text-xs text-emerald-950">
                      {session.strengths.map((str, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <span className="mt-1 size-1.5 shrink-0 rounded-full bg-emerald-500" />
                          <span>{str}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs italic text-slate-400">Chưa có dữ liệu điểm mạnh.</p>
                  )}
                </div>

                {/* Improvements & Actionable Tips */}
                <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-4">
                  <div className="mb-2 flex items-center gap-2 font-bold text-blue-800">
                    <Lightbulb className="size-4 text-blue-600" />
                    <h4 className="text-xs uppercase tracking-wider">Gợi ý cải thiện</h4>
                  </div>
                  {(session.improvements && session.improvements.length > 0) ||
                  (session.actionable_tips && session.actionable_tips.length > 0) ? (
                    <ul className="space-y-1.5 text-xs text-blue-950">
                      {(session.improvements ?? []).map((imp, idx) => (
                        <li key={`imp-${idx}`} className="flex items-start gap-2">
                          <span className="mt-1 size-1.5 shrink-0 rounded-full bg-blue-500" />
                          <span>{imp}</span>
                        </li>
                      ))}
                      {(session.actionable_tips ?? []).map((tip, idx) => (
                        <li key={`tip-${idx}`} className="flex items-start gap-2 font-medium">
                          <span className="mt-1 size-1.5 shrink-0 rounded-full bg-indigo-500" />
                          <span>Mẹo: {tip}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs italic text-slate-400">Chưa có dữ liệu cải thiện.</p>
                  )}
                </div>
              </div>

              {/* Instructor Notes Form */}
              <TeacherNotesForm
                sessionId={session.id}
                initialNotes={session.instructor_notes}
                reviewedByName={session.reviewed_by?.name || session.reviewedBy?.name}
                feedbackAt={session.instructor_feedback_at}
                onSuccess={() => refetch()}
              />
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
