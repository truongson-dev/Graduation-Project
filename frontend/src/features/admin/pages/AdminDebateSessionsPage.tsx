import { useState } from 'react';
import {
  AlertTriangle,
  Download,
  Eye,
  Loader2,
  RotateCcw,
  Users,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/sonner';
import { getApiError } from '@/core/api/client';
import { cn } from '@/core/utils/cn';
import { AdminShell } from '../components/AdminShell';
import {
  downloadAdminDebateSessionsCsv,
  useAdminDebateSession,
  useAdminDebateSessions,
  useAdminDebateSessionStats,
  useBulkRetryAdminDebateSessions,
  useRetryAdminDebateSession,
  type AdminDebateSessionsParams,
} from '../api/adminDebate';
import type { AdminDebateSession } from '@/features/debate/types';
import {
  PHASE_LABELS,
  SIDE_LABELS,
} from '@/features/debate/types';

const STATUS_LABELS: Record<string, string> = {
  preparing: 'Chuẩn bị',
  in_progress: 'Đang tranh biện',
  judging: 'Đang chấm AI',
  completed: 'Hoàn thành',
  failed: 'Lỗi chấm AI',
  cancelled: 'Đã hủy',
};

const BAND_LABELS: Record<string, string> = {
  needs_foundation: 'Cần xây nền',
  developing: 'Đang hình thành',
  good: 'Khá',
  strong: 'Tốt',
  excellent: 'Xuất sắc',
};

function formatDateTime(value?: string | null): string {
  if (!value) return '—';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '—';
  return parsed.toLocaleString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function statusBadgeClass(status: string): string {
  switch (status) {
    case 'completed':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';
    case 'failed':
      return 'border-rose-200 bg-rose-50 text-rose-700';
    case 'cancelled':
      return 'border-slate-200 bg-slate-100 text-slate-600';
    case 'judging':
    case 'in_progress':
      return 'border-brand-200 bg-brand-50 text-brand-700';
    default:
      return 'border-amber-200 bg-amber-50 text-amber-700';
  }
}

function DetailModal({
  sessionId,
  onClose,
  onRetry,
  isRetrying,
}: {
  sessionId: string;
  onClose: () => void;
  onRetry: (id: string) => void;
  isRetrying: boolean;
}) {
  const detailQuery = useAdminDebateSession(sessionId);
  const session = detailQuery.data;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="debate-session-detail-title"
    >
      <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-slate-100 bg-white p-5 shadow-2xl sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2
              id="debate-session-detail-title"
              className="font-display text-lg font-semibold text-slate-900"
            >
              Chi tiết phiên phản biện
            </h2>
            {session ? (
              <p className="mt-1 text-sm text-slate-600">{session.topic_text}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-9 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Đóng
          </button>
        </div>

        {detailQuery.isLoading ? (
          <div className="mt-6 flex items-center gap-2 text-sm text-slate-500">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Đang tải chi tiết phiên...
          </div>
        ) : detailQuery.isError || !session ? (
          <p role="alert" className="mt-4 text-sm text-rose-700">
            Không thể tải chi tiết phiên.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs font-semibold text-slate-500">Học viên</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {session.user?.name ?? session.student?.name ?? '—'}
                </p>
                <p className="text-xs text-slate-500">
                  {session.user?.email ?? session.student?.email ?? ''}
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500">Trạng thái & điểm</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      'rounded-full border px-2 py-0.5 text-xs font-semibold',
                      statusBadgeClass(session.status),
                    )}
                  >
                    {STATUS_LABELS[session.status] ?? session.status}
                  </span>
                  {session.overall_score !== null ? (
                    <span className="text-sm font-bold text-slate-900">
                      {session.overall_score}/100 ·{' '}
                      {BAND_LABELS[session.score_band ?? ''] ?? session.score_band ?? '—'}
                    </span>
                  ) : null}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {session.language === 'vi' ? 'Tiếng Việt' : 'English'} ·{' '}
                  {SIDE_LABELS[session.learner_side]} · XP: {session.xp_awarded}
                </p>
              </div>
              {session.error_message ? (
                <div className="sm:col-span-2">
                  <p className="text-xs font-semibold text-rose-600">Lỗi AI</p>
                  <p className="mt-0.5 text-sm text-rose-700">{session.error_message}</p>
                </div>
              ) : null}
            </div>

            {session.report ? (
              <section className="rounded-xl border border-slate-200 p-3.5">
                <h3 className="text-sm font-semibold text-slate-900">Báo cáo chấm điểm</h3>
                <p className="mt-1 text-sm text-slate-700">{session.report.summary}</p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {Object.entries(session.report.criteria ?? {}).map(([key, criterion]) => (
                    <div key={key} className="rounded-lg bg-slate-50 p-2.5 text-xs">
                      <p className="font-semibold text-slate-800">
                        {criterion.label ?? key}: {criterion.score}/25
                      </p>
                      <p className="mt-0.5 text-slate-600">{criterion.comment}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-slate-500">
                  Rubric {session.report.rubric_version} · Prompt {session.report.prompt_version} · Model{' '}
                  {session.report.judge_model ?? session.judge_model ?? '—'}
                </p>
              </section>
            ) : null}

            <section className="rounded-xl border border-slate-200 p-3.5">
              <h3 className="text-sm font-semibold text-slate-900">Bản ghi hội thoại</h3>
              <div className="mt-3 space-y-2.5">
                {session.turns.map((turn) => (
                  <article key={turn.turn_index} className="rounded-lg border border-slate-100 bg-slate-50/60 p-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-500">
                      <span className="text-slate-800">
                        Lượt {turn.turn_index} · {PHASE_LABELS[turn.phase]} ·{' '}
                        {turn.speaker === 'learner' ? 'Người học' : 'AI đối thủ'}
                      </span>
                      <span>{turn.status}</span>
                      {turn.was_overtime ? (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">
                          Quá giờ
                        </span>
                      ) : null}
                      {turn.model ? <span>Model: {turn.model}</span> : null}
                      {turn.latency_ms !== null ? <span>Độ trễ: {turn.latency_ms}ms</span> : null}
                    </div>
                    <p className="mt-1 text-sm whitespace-pre-wrap text-slate-700">
                      {turn.status === 'skipped'
                        ? 'Bỏ trống'
                        : turn.content ?? turn.error_message ?? 'Không có nội dung'}
                    </p>
                  </article>
                ))}
              </div>
            </section>

            {session.status === 'failed' ? (
              <div className="flex justify-end">
                <Button
                  type="button"
                  onClick={() => onRetry(session.id)}
                  disabled={isRetrying}
                  className="min-h-10 rounded-xl bg-amber-600 px-4 text-sm font-semibold text-white hover:bg-amber-700"
                >
                  {isRetrying ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <RotateCcw className="size-4" aria-hidden="true" />
                  )}
                  Chấm lại
                </Button>
              </div>
            ) : null}
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminDebateSessionsPage() {
  const [filters, setFilters] = useState<AdminDebateSessionsParams>({
    search: '',
    status: '',
    language: '',
    side: '',
    score_band: '',
    days: 14,
    page: 1,
    per_page: 15,
  });
  const [searchInput, setSearchInput] = useState('');
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const listQuery = useAdminDebateSessions(filters);
  const statsQuery = useAdminDebateSessionStats(filters);
  const retryMutation = useRetryAdminDebateSession();
  const bulkRetryMutation = useBulkRetryAdminDebateSessions();

  const sessions = listQuery.data?.data ?? [];
  const meta = listQuery.data?.meta;
  const stats = statsQuery.data;
  const failedIds = sessions.filter((session) => session.status === 'failed').map((session) => session.id);

  const updateFilter = (patch: Partial<AdminDebateSessionsParams>) => {
    setFilters((previous) => ({ ...previous, ...patch, page: patch.page ?? 1 }));
  };

  const handleRetry = async (id: string) => {
    try {
      await retryMutation.mutateAsync(id);
      toast.success('Đã gửi lại phiên vào hàng đợi chấm điểm AI.');
    } catch (error) {
      toast.error(getApiError(error, 'Không thể chấm lại phiên.').message);
    }
  };

  const handleBulkRetry = async () => {
    if (failedIds.length === 0) return;
    try {
      const result = await bulkRetryMutation.mutateAsync(failedIds);
      toast.success(`Đã gửi lại ${result.data.retried_count} phiên lỗi.`);
    } catch (error) {
      toast.error(getApiError(error, 'Không thể chấm lại các phiên lỗi.').message);
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    try {
      const filename = await downloadAdminDebateSessionsCsv({
        ...filters,
        page: undefined,
        per_page: undefined,
      });
      toast.success(`Đã xuất tệp ${filename}.`);
    } catch (error) {
      toast.error(getApiError(error, 'Không thể xuất CSV.').message);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <AdminShell
      title="Phiên phản biện"
      description="Theo dõi phiên tranh biện, chấm lại phiên lỗi và xuất dữ liệu vận hành."
      action={
        <Button
          type="button"
          variant="outline"
          onClick={() => void handleExport()}
          disabled={isExporting}
          className="min-h-10 rounded-xl text-sm font-semibold"
        >
          {isExporting ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <Download className="size-4" aria-hidden="true" />
          )}
          Xuất CSV
        </Button>
      }
    >
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Tổng phiên</p>
          <p className="mt-1 font-mono text-2xl font-black text-slate-900">{stats?.total ?? 0}</p>
          <p className="mt-1 text-xs text-slate-500">
            Hoàn thành {stats?.completed ?? 0} · {stats?.completion_rate ?? 0}%
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Điểm trung bình</p>
          <p className="mt-1 font-mono text-2xl font-black text-slate-900">
            {stats?.average_score ?? 0}
          </p>
          <p className="mt-1 text-xs text-slate-500">Phiên đã hoàn thành</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">Phiên lỗi</p>
          <p className="mt-1 font-mono text-2xl font-black text-rose-600">{stats?.failed ?? 0}</p>
          <p className="mt-1 text-xs text-slate-500">
            Tỉ lệ lỗi {stats?.failure_rate ?? 0}% · Đang chấm {stats?.judging ?? 0}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-semibold text-slate-500">XP & chi phí AI</p>
          <p className="mt-1 font-mono text-2xl font-black text-slate-900">
            {stats?.xp_awarded_total ?? 0} XP
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {stats?.ai_usage.calls ?? 0} lượt gọi · ${Number(stats?.ai_usage.cost_usd ?? 0).toFixed(4)}
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <h2 className="text-sm font-semibold text-slate-800">Phân bố band điểm</h2>
          <div className="mt-2 space-y-1.5 text-xs">
            {(stats?.score_band_distribution ?? []).map((band) => (
              <div key={band.key} className="flex items-center justify-between gap-2">
                <span className="text-slate-600">{band.label}</span>
                <span className="font-semibold text-slate-900">{band.count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <h2 className="text-sm font-semibold text-slate-800">Ngôn ngữ & chủ đề nổi bật</h2>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            {(stats?.language_distribution ?? []).map((item) => (
              <span key={item.language} className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
                {item.language === 'vi' ? 'Tiếng Việt' : 'English'}: {item.count}
              </span>
            ))}
          </div>
          <div className="mt-2 space-y-1 text-xs text-slate-600">
            {(stats?.top_topics ?? []).slice(0, 3).map((topic) => (
              <div key={topic.topic_text} className="flex justify-between gap-2">
                <span className="truncate">{topic.topic_text}</span>
                <span className="font-semibold text-slate-900">{topic.count}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <h2 className="text-sm font-semibold text-slate-800">{filters.days ?? 14} ngày gần nhất</h2>
          <div className="mt-2 max-h-28 space-y-1 overflow-y-auto text-xs">
            {(stats?.trend ?? []).map((point) => (
              <div key={point.date} className="flex items-center justify-between gap-2">
                <span className="text-slate-500">{point.date}</span>
                <span className="font-semibold text-slate-800">
                  {point.total} phiên · {point.completed} xong
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-6">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              updateFilter({ search: searchInput.trim() });
            }}
            className="relative md:col-span-2"
          >
            <Users className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              type="search"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Tìm học viên hoặc chủ đề..."
              aria-label="Tìm kiếm phiên phản biện"
              className="min-h-10 rounded-xl pl-9 text-sm"
            />
          </form>
          <select
            aria-label="Lọc trạng thái phiên"
            value={filters.status ?? ''}
            onChange={(event) => updateFilter({ status: event.target.value })}
            className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">Mọi trạng thái</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <select
            aria-label="Lọc ngôn ngữ phiên"
            value={filters.language ?? ''}
            onChange={(event) => updateFilter({ language: event.target.value })}
            className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">Mọi ngôn ngữ</option>
            <option value="vi">Tiếng Việt</option>
            <option value="en">English</option>
          </select>
          <select
            aria-label="Lọc phe"
            value={filters.side ?? ''}
            onChange={(event) => updateFilter({ side: event.target.value })}
            className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="">Mọi phe</option>
            <option value="pro">Ủng hộ (Pro)</option>
            <option value="con">Phản đối (Con)</option>
          </select>
          <select
            aria-label="Lọc khoảng thời gian"
            value={String(filters.days ?? 14)}
            onChange={(event) =>
              updateFilter({ days: Number(event.target.value) as 7 | 14 | 30 })
            }
            className="min-h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm"
          >
            <option value="7">7 ngày</option>
            <option value="14">14 ngày</option>
            <option value="30">30 ngày</option>
          </select>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <select
            aria-label="Lọc band điểm"
            value={filters.score_band ?? ''}
            onChange={(event) => updateFilter({ score_band: event.target.value })}
            className="min-h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs"
          >
            <option value="">Mọi band điểm</option>
            {Object.entries(BAND_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <Button
            type="button"
            variant="outline"
            onClick={() => void handleBulkRetry()}
            disabled={failedIds.length === 0 || bulkRetryMutation.isPending}
            className="min-h-9 rounded-xl text-xs font-semibold"
          >
            {bulkRetryMutation.isPending ? (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <AlertTriangle className="size-3.5" aria-hidden="true" />
            )}
            Chấm lại phiên lỗi trên trang ({failedIds.length})
          </Button>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {listQuery.isLoading ? (
          <div className="flex items-center gap-2 p-6 text-sm text-slate-500">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Đang tải phiên phản biện...
          </div>
        ) : listQuery.isError ? (
          <div role="alert" className="p-6 text-sm text-rose-700">
            Không thể tải danh sách phiên phản biện.
          </div>
        ) : sessions.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">Chưa có phiên phản biện phù hợp.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3">Học viên</th>
                  <th className="px-3 py-3">Chủ đề</th>
                  <th className="px-3 py-3">Ngôn ngữ / Phe</th>
                  <th className="px-3 py-3">Trạng thái</th>
                  <th className="px-3 py-3">Điểm</th>
                  <th className="px-3 py-3">XP</th>
                  <th className="px-3 py-3">Ngày tạo</th>
                  <th className="px-4 py-3 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sessions.map((session: AdminDebateSession) => (
                  <tr key={session.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {session.user?.name ?? session.student?.name ?? '—'}
                      </p>
                      <p className="text-xs text-slate-500">
                        {session.user?.email ?? session.student?.email ?? ''}
                      </p>
                    </td>
                    <td className="max-w-xs px-3 py-3 text-xs text-slate-700">
                      <span className="line-clamp-2">{session.topic_text}</span>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600">
                      {session.language === 'vi' ? 'Tiếng Việt' : 'English'} ·{' '}
                      {session.learner_side === 'pro' ? 'Pro' : 'Con'}
                    </td>
                    <td className="px-3 py-3">
                      <Badge
                        variant="outline"
                        className={cn(
                          'rounded-full text-xs',
                          statusBadgeClass(session.status),
                        )}
                      >
                        {STATUS_LABELS[session.status] ?? session.status}
                      </Badge>
                    </td>
                    <td className="px-3 py-3 text-xs font-semibold text-slate-800">
                      {session.overall_score !== null
                        ? `${session.overall_score} · ${BAND_LABELS[session.score_band ?? ''] ?? session.score_band ?? '—'}`
                        : '—'}
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600">{session.xp_awarded}</td>
                    <td className="px-3 py-3 text-xs text-slate-500">
                      {formatDateTime(session.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedSessionId(session.id)}
                          aria-label={`Xem chi tiết phiên của ${session.user?.name ?? 'học viên'}`}
                          className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Eye className="size-3.5" aria-hidden="true" />
                          Chi tiết
                        </button>
                        {session.status === 'failed' ? (
                          <button
                            type="button"
                            onClick={() => void handleRetry(session.id)}
                            disabled={retryMutation.isPending}
                            className="inline-flex min-h-8 items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                          >
                            {retryMutation.isPending ? (
                              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                            ) : (
                              <RotateCcw className="size-3.5" aria-hidden="true" />
                            )}
                            Chấm lại
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {meta && meta.last_page > 1 ? (
        <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
          <span>
            Trang {meta.current_page}/{meta.last_page} · {meta.total} phiên
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={meta.current_page <= 1}
              onClick={() =>
                setFilters((previous) => ({ ...previous, page: Math.max(1, (previous.page ?? 1) - 1) }))
              }
              className="min-h-8 rounded-lg border border-slate-200 bg-white px-3 font-semibold text-slate-700 disabled:opacity-40"
            >
              Trước
            </button>
            <button
              type="button"
              disabled={meta.current_page >= meta.last_page}
              onClick={() =>
                setFilters((previous) => ({ ...previous, page: (previous.page ?? 1) + 1 }))
              }
              className="min-h-8 rounded-lg border border-slate-200 bg-white px-3 font-semibold text-slate-700 disabled:opacity-40"
            >
              Sau
            </button>
          </div>
        </div>
      ) : null}

      {selectedSessionId ? (
        <DetailModal
          sessionId={selectedSessionId}
          onClose={() => setSelectedSessionId(null)}
          onRetry={(id) => void handleRetry(id)}
          isRetrying={retryMutation.isPending}
        />
      ) : null}
    </AdminShell>
  );
}
