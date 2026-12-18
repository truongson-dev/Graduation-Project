import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  Download,
  Loader2,
  Presentation as PresentationIcon,
  RotateCw,
  X,
} from 'lucide-react';
import { ConfirmDialog } from '@/features/admin/components/ConfirmDialog';
import { toast } from '@/components/ui/sonner';
import { getApiError } from '@/core/api/client';
import { cn } from '@/core/utils/cn';
import {
  getAdminPresentationAudioUrl,
  useAdminPresentationDetail,
  useRetryAdminPresentationAi,
  type AdminPresentationSession,
} from '../api/adminPresentations';
import {
  buildRadarMetrics,
  formatDateTime,
  PresentationDetailErrorState,
  PresentationDetailSkeleton,
  PresentationFeedbackSection,
  PresentationMediaSection,
  PresentationMetadataFooter,
  PresentationNarrativeFeedbackSection,
  PresentationOverview,
  PresentationSlideCard,
  PresentationStatusBadge,
  PresentationStatusBanner,
  PresentationTranscriptCard,
} from './PresentationDetailSections';

export interface PresentationDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionId?: string | null;
  initialSession?: AdminPresentationSession | null;
  className?: string;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HV';
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? '') : '';
  return `${first}${last}`.toUpperCase();
}

function buildTranscriptFilename(title?: string | null): string {
  const slug = (title || 'phien-thuyet-trinh')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .toLowerCase();
  return `ban-ghi-${slug || 'phien-thuyet-trinh'}.txt`;
}

export const PresentationDetailModal: React.FC<PresentationDetailModalProps> = ({
  isOpen,
  onClose,
  sessionId,
  initialSession,
  className = '',
}) => {
  const [confirmRetryOpen, setConfirmRetryOpen] = useState(false);

  const queryResult = useAdminPresentationDetail(isOpen ? sessionId : null);
  const fetchedSession = queryResult?.data;
  const isPending = queryResult?.isPending ?? false;
  const isError = queryResult?.isError ?? false;
  const refetch = queryResult?.refetch ?? (() => {});

  const retryMutation = useRetryAdminPresentationAi();
  const isRetrying = retryMutation?.isPending ?? false;

  const session = fetchedSession || initialSession || null;
  const resolvedStatus = session?.status;
  const activeSessionId = session?.id || sessionId || null;
  const isLoadingInitial = isPending && !session && !isError;

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (confirmRetryOpen || isRetrying) return;
      onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, confirmRetryOpen, isRetrying]);

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setConfirmRetryOpen(false);
    }
  }, [isOpen]);

  const radarData = useMemo(() => buildRadarMetrics(session), [session]);

  const audioUrl = useMemo(() => {
    if (!session) return null;
    if (session.audio_url) return session.audio_url;
    if (session.audio_stream_url) return session.audio_stream_url;
    if (session.audio_available === false) return null;
    const generated = getAdminPresentationAudioUrl(session.id);
    return generated || null;
  }, [session]);

  const handleRequestRetry = () => {
    if (!activeSessionId || isRetrying) return;
    setConfirmRetryOpen(true);
  };

  const handleConfirmRetry = async () => {
    if (!activeSessionId || isRetrying || !retryMutation) return;

    const onSuccess = (response?: { message?: string } | null) => {
      toast.success(response?.message || 'Đã gửi yêu cầu chấm lại AI.');
      setConfirmRetryOpen(false);
    };

    const onError = (error: unknown) => {
      toast.error(
        getApiError(error, 'Không thể gửi yêu cầu chấm lại AI. Vui lòng thử lại.').message,
      );
    };

    if (typeof retryMutation.mutate === 'function') {
      retryMutation.mutate(activeSessionId, { onSuccess, onError });
      return;
    }

    if (typeof retryMutation.mutateAsync === 'function') {
      try {
        const response = await retryMutation.mutateAsync(activeSessionId);
        onSuccess(response);
      } catch (error) {
        onError(error);
      }
    }
  };

  const handleDownloadTranscript = () => {
    const transcript = session?.transcript;
    if (!transcript) return;

    if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      toast.error('Trình duyệt không hỗ trợ tải bản ghi.');
      return;
    }

    try {
      const blob = new Blob([transcript], { type: 'text/plain;charset=utf-8' });
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = buildTranscriptFilename(session?.title);
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
      toast.success('Đã tải bản ghi.');
    } catch (error) {
      toast.error(getApiError(error, 'Không thể tải bản ghi. Vui lòng thử lại.').message);
    }
  };

  const handleCopy = async (text: string, label: string) => {
    if (!text) return;

    if (
      typeof navigator === 'undefined' ||
      !navigator.clipboard ||
      typeof navigator.clipboard.writeText !== 'function'
    ) {
      toast.error('Trình duyệt không hỗ trợ sao chép tự động.');
      return;
    }

    try {
      await navigator.clipboard.writeText(text);
      toast.success(`Đã sao chép ${label}.`);
    } catch {
      toast.error(`Không thể sao chép ${label}. Vui lòng thử lại.`);
    }
  };

  const handleBackdropClick = () => {
    if (confirmRetryOpen || isRetrying || isLoadingInitial) return;
    onClose();
  };

  if (!isOpen) return null;

  const student = session?.student ?? session?.user ?? null;
  const studentName = student?.name?.trim() || 'Học viên ẩn danh';
  const studentEmail = student?.email?.trim();
  const avatarUrl = student?.avatar_url;
  const title = session?.title?.trim() || 'Chi tiết phiên thuyết trình';
  const hasTranscript = Boolean(session?.transcript?.trim());

  return (
    <>
      <div
        className={cn('fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5', className)}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-session-title"
      >
        <div
          className="fixed inset-0 bg-slate-950/55 backdrop-blur-[2px] transition-opacity"
          onClick={handleBackdropClick}
          data-testid="presentation-detail-backdrop"
          aria-hidden="true"
        />

        <div className="relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-white/70 bg-white shadow-[0_30px_90px_-25px_rgba(15,23,42,0.55)] ring-1 ring-slate-900/5">
          <header className="relative shrink-0 border-b border-slate-200/80 bg-gradient-to-r from-slate-50 via-white to-indigo-50/80 px-5 py-4 sm:px-7 sm:py-5">
            <div
              className="pointer-events-none absolute -top-16 -right-12 size-48 rounded-full bg-indigo-200/30 blur-3xl"
              aria-hidden="true"
            />
            <div className="relative flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 flex-1 items-start gap-3.5">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#1447e6] to-indigo-600 text-white shadow-lg shadow-indigo-600/20">
                  <PresentationIcon className="size-5.5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <h2
                    id="modal-session-title"
                    className="truncate font-display text-lg font-extrabold tracking-tight text-[#0b1f52] sm:text-xl"
                    title={title}
                  >
                    {title}
                  </h2>

                  {session ? (
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500">
                      <div className="flex min-w-0 items-center gap-2">
                        <div className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white bg-gradient-to-br from-indigo-500 to-blue-600 text-[10px] font-bold text-white shadow-sm">
                          {avatarUrl ? (
                            <img
                              src={avatarUrl}
                              alt={studentName}
                              className="size-full object-cover"
                            />
                          ) : (
                            <span>{getInitials(studentName)}</span>
                          )}
                        </div>
                        <div className="flex min-w-0 flex-wrap items-center gap-x-1.5">
                          <span className="font-semibold text-slate-800">{studentName}</span>
                          {studentEmail && (
                            <span className="truncate text-slate-400">· {studentEmail}</span>
                          )}
                        </div>
                      </div>
                      {session.created_at && (
                        <span className="inline-flex items-center gap-1.5 text-slate-400">
                          <Calendar className="size-3.5" aria-hidden="true" />
                          <span className="tabular-nums">{formatDateTime(session.created_at)}</span>
                        </span>
                      )}
                    </div>
                  ) : (
                    <p className="mt-1.5 text-xs text-slate-400">
                      Đang tải thông tin phiên thuyết trình...
                    </p>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
                {session && <PresentationStatusBadge status={session.status} />}

                {resolvedStatus === 'failed' && (
                  <button
                    type="button"
                    onClick={handleRequestRetry}
                    disabled={isRetrying}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 text-xs font-bold text-white shadow-sm shadow-rose-600/20 transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isRetrying ? (
                      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <RotateCw className="size-3.5" aria-hidden="true" />
                    )}
                    <span>{isRetrying ? 'Đang gửi...' : 'Chấm lại AI'}</span>
                  </button>
                )}

                {hasTranscript && (
                  <button
                    type="button"
                    onClick={handleDownloadTranscript}
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-700 shadow-xs transition hover:border-slate-300 hover:bg-slate-50"
                  >
                    <Download className="size-3.5" aria-hidden="true" />
                    <span>Tải bản ghi</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  disabled={isRetrying}
                  aria-label="Đóng cửa sổ"
                  className="inline-flex size-9 cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 shadow-xs transition hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <X className="size-4.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto bg-slate-50/60 px-5 py-5 sm:px-7 sm:py-6">
            {isLoadingInitial ? (
              <PresentationDetailSkeleton />
            ) : isError && !session ? (
              <PresentationDetailErrorState onRetry={() => refetch()} />
            ) : session ? (
              <div className="space-y-5">
                <PresentationStatusBanner
                  session={session}
                  isRetrying={isRetrying}
                  onRetry={handleRequestRetry}
                />
                <PresentationOverview session={session} />
                <PresentationMediaSection
                  session={session}
                  radarData={radarData}
                  audioUrl={audioUrl}
                />
                <PresentationTranscriptCard
                  transcript={session.transcript}
                  onCopy={(text) => void handleCopy(text, 'bản ghi')}
                />
                <PresentationSlideCard
                  session={session}
                  onCopy={(text) => void handleCopy(text, 'nội dung slide')}
                />
                <PresentationFeedbackSection session={session} />
                <PresentationNarrativeFeedbackSection session={session} />
                <PresentationMetadataFooter session={session} />
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {session && (
        <ConfirmDialog
          isOpen={confirmRetryOpen}
          onClose={() => {
            if (!isRetrying) setConfirmRetryOpen(false);
          }}
          onConfirm={handleConfirmRetry}
          title="Chấm lại phiên thuyết trình bằng AI?"
          description="Hệ thống sẽ gửi lại phiên này cho AI phân tích từ đầu. Quá trình chấm điểm có thể mất vài phút và kết quả sẽ tự động cập nhật."
          confirmLabel="Chấm lại AI"
          cancelLabel="Hủy"
          variant="primary"
          isLoading={isRetrying}
        />
      )}
    </>
  );
};
