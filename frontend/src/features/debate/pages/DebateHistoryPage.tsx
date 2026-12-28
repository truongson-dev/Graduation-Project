import { useState } from 'react';
import { Link } from 'react-router';
import {
  ArrowRight,
  History,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';
import { PageBackButton } from '@/components/layout/PageBackButton';
import { ConfirmDialog } from '@/features/admin/components/ConfirmDialog';
import { getApiError } from '@/core/api/client';
import { cn } from '@/core/utils/cn';
import {
  useDebateSessions,
  useDeleteDebateSession,
  useRetryDebateSession,
} from '../api/debate';
import {
  PHASE_LABELS,
  SESSION_STATUS_LABELS,
  SIDE_LABELS,
  type DebateSession,
  type DebateSessionStatus,
} from '../types';

const BAND_LABELS: Record<string, string> = {
  needs_foundation: 'Cần xây nền',
  developing: 'Đang hình thành',
  good: 'Khá',
  strong: 'Tốt',
  excellent: 'Xuất sắc',
};

function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function statusBadgeClass(status: DebateSessionStatus): string {
  switch (status) {
    case 'completed':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    case 'failed':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    case 'judging':
    case 'in_progress':
      return 'border-brand-200 bg-brand-50 text-brand-700';
    case 'cancelled':
      return 'border-slate-200 bg-slate-100 text-slate-600';
    default:
      return 'border-amber-200 bg-amber-50 text-amber-700';
  }
}

export function DebateHistoryPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [language, setLanguage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DebateSession | null>(null);

  const sessionsQuery = useDebateSessions({
    page,
    per_page: 10,
    ...(status !== '' ? { status } : {}),
    ...(language !== '' ? { language } : {}),
  });
  const retryMutation = useRetryDebateSession();
  const deleteMutation = useDeleteDebateSession();

  const sessions = sessionsQuery.data?.data ?? [];
  const meta = sessionsQuery.data?.meta;

  const handleRetry = async (id: string) => {
    setErrorMessage(null);
    try {
      await retryMutation.mutateAsync(id);
    } catch (error) {
      setErrorMessage(getApiError(error, 'Không thể chấm lại phiên này. Vui lòng thử lại.').message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setErrorMessage(null);
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      setDeleteTarget(null);
      if (sessions.length === 1 && page > 1) {
        setPage((previous) => Math.max(1, previous - 1));
      }
    } catch (error) {
      setDeleteTarget(null);
      setErrorMessage(getApiError(error, 'Không thể xóa phiên này. Vui lòng thử lại.').message);
    }
  };

  return (
    <StudentPageLayout active="/practice/setup" title="Lịch sử phản biện" maxWidth="max-w-5xl">
      <div className="mb-4">
        <PageBackButton to="/practice/setup" label="Các chế độ luyện tập" />
      </div>

      <header className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display flex items-center gap-2 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            <History className="size-6 text-brand-600" aria-hidden="true" />
            Lịch sử phản biện
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Xem lại các phiên đã chơi, mở báo cáo hoặc chấm lại phiên bị lỗi.
          </p>
        </div>
        <Link
          to="/practice/setup/debate"
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-2"
        >
          <Plus className="size-4" aria-hidden="true" />
          Luyện tập mới
        </Link>
      </header>

      <div className="mb-4 flex flex-wrap gap-2">
        <select
          aria-label="Lọc theo trạng thái"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
        >
          <option value="">Mọi trạng thái</option>
          {Object.entries(SESSION_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="Lọc theo ngôn ngữ"
          value={language}
          onChange={(event) => {
            setLanguage(event.target.value);
            setPage(1);
          }}
          className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
        >
          <option value="">Mọi ngôn ngữ</option>
          <option value="vi">Tiếng Việt</option>
          <option value="en">English</option>
        </select>
      </div>

      {errorMessage ? (
        <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {errorMessage}
        </p>
      ) : null}

      {sessionsQuery.isLoading ? (
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          Đang tải lịch sử phản biện...
        </div>
      ) : sessionsQuery.isError ? (
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
          Không thể tải lịch sử phản biện. Vui lòng thử lại.
        </div>
      ) : sessions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
          <p className="font-display text-lg font-semibold text-slate-900">Chưa có phiên phản biện nào</p>
          <p className="mt-1 text-sm text-slate-600">
            Bắt đầu phiên đầu tiên để rèn tư duy phản biện cùng AI đối thủ.
          </p>
          <Link
            to="/practice/setup/debate"
            className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground"
          >
            Bắt đầu ngay <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {sessions.map((session) => {
            const isTerminal = ['completed', 'cancelled', 'failed'].includes(session.status);
            const canOpen = session.status === 'preparing' || session.status === 'in_progress' || session.status === 'judging';

            return (
              <article
                key={session.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                      <span
                        className={cn(
                          'rounded-full border px-2.5 py-0.5',
                          statusBadgeClass(session.status),
                        )}
                      >
                        {SESSION_STATUS_LABELS[session.status]}
                      </span>
                      <span
                        className={cn(
                          'rounded-full px-2.5 py-0.5',
                          session.learner_side === 'pro'
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-rose-100 text-rose-800',
                        )}
                      >
                        {SIDE_LABELS[session.learner_side]}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-600">
                        {session.language === 'vi' ? 'Tiếng Việt' : 'English'}
                      </span>
                      {session.turns[0] ? (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-600">
                          {PHASE_LABELS[session.turns[0].phase]}
                        </span>
                      ) : null}
                    </div>
                    <h2 className="font-display mt-2 text-base font-semibold text-slate-900">
                      {session.topic_text}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Tạo lúc {formatDateTime(session.created_at)}
                      {session.status === 'completed' && session.overall_score !== null
                        ? ` · ${session.overall_score}/100 · ${BAND_LABELS[session.score_band ?? ''] ?? session.score_band ?? '—'}`
                        : ''}
                      {session.xp_awarded > 0 ? ` · +${session.xp_awarded} XP` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {session.status === 'completed' ? (
                      <Link
                        to={`/practice/debate/${session.id}/review`}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary-2"
                      >
                        Xem báo cáo <ArrowRight className="size-3.5" aria-hidden="true" />
                      </Link>
                    ) : null}
                    {canOpen ? (
                      <Link
                        to={`/practice/debate/${session.id}`}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 text-xs font-semibold text-brand-800 hover:bg-brand-100"
                      >
                        Mở phiên
                      </Link>
                    ) : null}
                    {session.status === 'failed' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleRetry(session.id)}
                          disabled={retryMutation.isPending}
                          className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                        >
                          {retryMutation.isPending ? (
                            <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <RotateCcw className="size-3.5" aria-hidden="true" />
                          )}
                          Chấm lại
                        </button>
                        <Link
                          to={`/practice/debate/${session.id}/review`}
                          className="inline-flex min-h-9 items-center rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          Chi tiết
                        </Link>
                      </>
                    ) : null}
                    {isTerminal ? (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(session)}
                        aria-label={`Xóa phiên ${session.topic_text}`}
                        className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                        Xóa
                      </button>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {meta && meta.last_page > 1 ? (
        <div className="mt-5 flex items-center justify-between text-sm">
          <span className="text-slate-500">
            Trang {meta.current_page}/{meta.last_page} · {meta.total} phiên
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={meta.current_page <= 1}
              onClick={() => setPage((previous) => Math.max(1, previous - 1))}
              className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 disabled:opacity-40"
            >
              Trước
            </button>
            <button
              type="button"
              disabled={meta.current_page >= meta.last_page}
              onClick={() => setPage((previous) => previous + 1)}
              className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 disabled:opacity-40"
            >
              Sau
            </button>
          </div>
        </div>
      ) : null}

      <ConfirmDialog
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Xóa phiên phản biện?"
        description="Phiên và báo cáo của phiên này sẽ bị xóa vĩnh viễn."
        confirmLabel="Xóa phiên"
        variant="danger"
        isLoading={deleteMutation.isPending}
      />
    </StudentPageLayout>
  );
}
