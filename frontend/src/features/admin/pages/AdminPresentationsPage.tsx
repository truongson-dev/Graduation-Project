import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Download,
  Eye,
  FileText,
  Loader2,
  MessageSquare,
  Mic,
  Presentation,
  RotateCw,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DataTable,
  DataTableColumnHeader,
  createDataTableColumnHelper,
} from '@/components/ui/data-table';
import { toast } from '@/components/ui/sonner';
import { getApiError } from '@/core/api/client';
import {
  downloadAdminPresentationsCsv,
  useAdminPresentationStats,
  useAdminPresentations,
  useBulkRetryAdminPresentations,
  useDeleteAdminPresentation,
  useRetryAdminPresentationAi,
  type AdminPresentationSession,
  type AdminPresentationStatsParams,
  type AdminPresentationsQueryParams,
} from '../api/adminPresentations';
import { AdminShell } from '../components/AdminShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ModerationActionDialog } from '../components/ModerationActionDialog';
import {
  PresentationAnalyticsSection,
  type PresentationAnalyticsDays,
} from '../presentations/PresentationAnalyticsSection';
import { PresentationDetailModal } from '../presentations/PresentationDetailModal';
import { PresentationFilters } from '../presentations/PresentationFilters';
import { PresentationKpiRow } from '../presentations/PresentationKpiRow';

const EMPTY_PRESENTATIONS_LIST: AdminPresentationSession[] = [];

function getStudentName(session: AdminPresentationSession): string {
  return session.student?.name || session.user?.name || 'Học viên ẩn danh';
}

function getStudentEmail(session: AdminPresentationSession): string {
  return session.student?.email || session.user?.email || '';
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HV';
  return parts
    .map((part) => part[0])
    .slice(-2)
    .join('')
    .toUpperCase();
}

function getStatusLabel(status: string): string {
  switch (status) {
    case 'completed':
      return 'Hoàn thành';
    case 'processing':
      return 'Đang chấm AI';
    case 'failed':
      return 'Lỗi chấm AI';
    default:
      return 'Chờ xử lý';
  }
}

function formatDuration(seconds?: number | null): string {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds) || seconds <= 0) return '—';
  const safeSeconds = Math.floor(seconds);
  const minutes = Math.floor(safeSeconds / 60)
    .toString()
    .padStart(2, '0');
  const remainder = (safeSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${remainder}`;
}

function formatDateTime(value?: string | null): { date: string; time: string } {
  if (!value) return { date: '—', time: '' };
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return { date: '—', time: '' };
  return {
    date: parsed.toLocaleDateString('vi-VN'),
    time: parsed.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
  };
}

function parseScoreValue(value: string): number | undefined {
  if (value === '') return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function renderStatusBadge(status: string) {
  switch (status) {
    case 'completed':
      return (
        <Badge
          variant="outline"
          className="gap-1.5 rounded-full border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700"
        >
          <span className="size-1.5 rounded-full bg-emerald-500" />
          Hoàn thành
        </Badge>
      );
    case 'processing':
      return (
        <Badge
          variant="outline"
          className="gap-1.5 rounded-full border-brand-200 bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700"
        >
          <Loader2 className="size-3 animate-spin text-brand-600" />
          Đang chấm AI
        </Badge>
      );
    case 'failed':
      return (
        <Badge
          variant="outline"
          className="gap-1.5 rounded-full border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700"
        >
          <span className="size-1.5 rounded-full bg-rose-500" />
          Lỗi chấm AI
        </Badge>
      );
    default:
      return (
        <Badge
          variant="outline"
          className="gap-1.5 rounded-full border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700"
        >
          <span className="size-1.5 rounded-full bg-amber-500" />
          Chờ xử lý
        </Badge>
      );
  }
}

function renderScoreBadge(score: number | null | undefined) {
  if (score === null || score === undefined) {
    return <span className="font-semibold text-slate-400">—</span>;
  }
  const colorClass =
    score >= 80
      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
      : score >= 65
        ? 'border-brand-200 bg-brand-50 text-brand-800'
        : 'border-amber-200 bg-amber-50 text-amber-800';

  return (
    <Badge
      variant="outline"
      className={`h-auto rounded-lg px-2 py-0.5 text-xs font-black tabular-nums ${colorClass}`}
    >
      {score}/100
    </Badge>
  );
}

export function AdminPresentationsPage() {
  // Search & Filter state
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [minScore, setMinScore] = useState('');
  const [maxScore, setMaxScore] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);
  const [days, setDays] = useState<PresentationAnalyticsDays>(7);

  // Selection & action state
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [retryTarget, setRetryTarget] = useState<AdminPresentationSession | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminPresentationSession | null>(null);
  const [isBulkRetryOpen, setIsBulkRetryOpen] = useState(false);
  const [isExportingCsv, setIsExportingCsv] = useState(false);

  // Modal detail state
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [selectedSession, setSelectedSession] = useState<AdminPresentationSession | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Debounce search
  useEffect(() => {
    const trimmed = searchInput.trim();
    const timer = setTimeout(() => {
      setDebouncedSearch((prev) => {
        if (prev !== trimmed) {
          setPage(1);
        }
        return trimmed;
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Construct list query params
  const listParams: AdminPresentationsQueryParams = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      status: statusFilter || undefined,
      min_score: parseScoreValue(minScore),
      max_score: parseScoreValue(maxScore),
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
      page,
      per_page: perPage,
    }),
    [debouncedSearch, statusFilter, minScore, maxScore, dateFrom, dateTo, page, perPage],
  );

  // Stats params intentionally exclude status so KPI cards show full breakdown
  const statsParams: AdminPresentationStatsParams = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      min_score: parseScoreValue(minScore),
      max_score: parseScoreValue(maxScore),
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
      days,
    }),
    [debouncedSearch, minScore, maxScore, dateFrom, dateTo, days],
  );

  // CSV export params exclude pagination
  const exportParams: AdminPresentationsQueryParams = useMemo(() => {
    const params: AdminPresentationsQueryParams = {};
    if (debouncedSearch) params.search = debouncedSearch;
    if (statusFilter) params.status = statusFilter;
    const min = parseScoreValue(minScore);
    if (min !== undefined) params.min_score = min;
    const max = parseScoreValue(maxScore);
    if (max !== undefined) params.max_score = max;
    if (dateFrom) params.date_from = dateFrom;
    if (dateTo) params.date_to = dateTo;
    return params;
  }, [debouncedSearch, statusFilter, minScore, maxScore, dateFrom, dateTo]);

  const listQuery = useAdminPresentations(listParams);
  const statsQuery = useAdminPresentationStats(statsParams);
  const retryAi = useRetryAdminPresentationAi();
  const deletePresentation = useDeleteAdminPresentation();
  const bulkRetry = useBulkRetryAdminPresentations();

  const presentations = listQuery.data?.data ?? EMPTY_PRESENTATIONS_LIST;
  const meta = listQuery.data?.meta;
  const stats = statsQuery.data;

  const isPending = Boolean(listQuery.isPending);
  const isError = Boolean(listQuery.isError);
  const isStatsPending = Boolean(statsQuery.isPending);
  const isRefreshing = Boolean(listQuery.isFetching || statsQuery.isFetching);
  const isLive = Boolean(stats && (stats.processing > 0 || stats.pending > 0));

  const failedOnPageIds = useMemo(
    () =>
      presentations.filter((session) => session.status === 'failed').map((session) => session.id),
    [presentations],
  );
  const selectedCount = selectedIds.size;
  const selectedFailedOnPageCount = failedOnPageIds.filter((id) => selectedIds.has(id)).length;
  const allFailedOnPageSelected =
    failedOnPageIds.length > 0 && selectedFailedOnPageCount === failedOnPageIds.length;
  const someFailedOnPageSelected =
    selectedFailedOnPageCount > 0 && selectedFailedOnPageCount < failedOnPageIds.length;
  const hasActiveFilters = Boolean(
    searchInput || statusFilter || minScore || maxScore || dateFrom || dateTo,
  );

  const handleRefresh = () => {
    void listQuery.refetch?.();
    void statsQuery.refetch?.();
  };

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('');
    setMinScore('');
    setMaxScore('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
    setSelectedIds(new Set<string>());
  };

  const toggleSelection = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const toggleSelectAllFailedOnPage = useCallback(() => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (failedOnPageIds.length > 0 && failedOnPageIds.every((id) => prev.has(id))) {
        for (const id of failedOnPageIds) next.delete(id);
      } else {
        for (const id of failedOnPageIds) next.add(id);
      }
      return next;
    });
  }, [failedOnPageIds]);

  const clearSelection = () => {
    setSelectedIds(new Set<string>());
  };

  const handleExportCsv = async () => {
    if (isExportingCsv) return;
    setIsExportingCsv(true);
    try {
      const filename = await downloadAdminPresentationsCsv(exportParams);
      toast.success(`Đã xuất file ${filename}`);
    } catch (error) {
      toast.error(getApiError(error, 'Không thể xuất file CSV. Vui lòng thử lại.').message);
    } finally {
      setIsExportingCsv(false);
    }
  };

  const handleOpenDetail = useCallback((session: AdminPresentationSession) => {
    setSelectedSession(session);
    setSelectedSessionId(session.id);
    setIsModalOpen(true);
  }, []);

  const handleCloseDetail = () => {
    setIsModalOpen(false);
    setSelectedSessionId(null);
    setSelectedSession(null);
  };

  const handleConfirmSingleRetry = () => {
    if (!retryTarget) return;
    const target = retryTarget;
    retryAi.mutate(target.id, {
      onSuccess: (response: { message?: string } | undefined) => {
        toast.success(response?.message ?? 'Đã gửi yêu cầu chấm lại AI.');
        setRetryTarget(null);
        setSelectedIds((prev) => {
          if (!prev.has(target.id)) return prev;
          const next = new Set(prev);
          next.delete(target.id);
          return next;
        });
      },
      onError: (error: unknown) => {
        toast.error(
          getApiError(error, 'Không thể chấm lại AI cho phiên này. Vui lòng thử lại.').message,
        );
      },
    });
  };

  const handleConfirmBulkRetry = () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    bulkRetry.mutate(ids, {
      onSuccess: (response) => {
        const baseMessage =
          response?.message ?? `Đã gửi yêu cầu chấm lại AI cho ${ids.length} phiên.`;
        const skippedCount = response?.data?.skipped_count ?? 0;
        toast.success(
          skippedCount > 0 ? `${baseMessage} (${skippedCount} phiên bị bỏ qua)` : baseMessage,
        );
        setIsBulkRetryOpen(false);
        setSelectedIds(new Set<string>());
      },
      onError: (error: unknown) => {
        toast.error(
          getApiError(error, 'Không thể chấm lại AI cho các phiên đã chọn. Vui lòng thử lại.')
            .message,
        );
      },
    });
  };

  const handleConfirmDelete = (note: string) => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    const trimmedReason = note.trim();
    deletePresentation.mutate(
      { id: target.id, reason: trimmedReason || undefined },
      {
        onSuccess: (response: { message?: string } | undefined) => {
          toast.success(response?.message ?? 'Đã xóa phiên thuyết trình.');
          if (selectedSessionId === target.id) {
            handleCloseDetail();
          }
          setSelectedIds((prev) => {
            if (!prev.has(target.id)) return prev;
            const next = new Set(prev);
            next.delete(target.id);
            return next;
          });
          setDeleteTarget(null);
        },
        onError: (error: unknown) => {
          toast.error(
            getApiError(error, 'Không thể xóa phiên thuyết trình. Vui lòng thử lại.').message,
          );
        },
      },
    );
  };

  const presentationColumns = useMemo(() => {
    const columnHelper = createDataTableColumnHelper<AdminPresentationSession>();

    return columnHelper.columns([
      columnHelper.display({
        id: 'select',
        header: () => (
          <div className="flex items-center justify-center">
            <input
              type="checkbox"
              aria-label="Chọn tất cả phiên lỗi trên trang"
              checked={allFailedOnPageSelected}
              disabled={failedOnPageIds.length === 0}
              onChange={toggleSelectAllFailedOnPage}
              ref={(element) => {
                if (element) {
                  element.indeterminate = someFailedOnPageSelected;
                }
              }}
              className="size-4 cursor-pointer rounded border-slate-300 accent-brand-600 disabled:cursor-not-allowed disabled:opacity-40"
            />
          </div>
        ),
        cell: ({ row }) => {
          const session = row.original;
          const isFailed = session.status === 'failed';
          const isSelected = selectedIds.has(session.id);

          return (
            <div className="flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
              <input
                type="checkbox"
                aria-label={
                  isFailed
                    ? `Chọn phiên lỗi ${session.title || session.id}`
                    : `Không thể chọn phiên ${session.title || session.id}`
                }
                title={
                  isFailed
                    ? 'Chọn phiên lỗi để chấm lại AI hàng loạt'
                    : 'Chỉ có thể chọn phiên lỗi để chấm lại AI'
                }
                checked={isFailed && isSelected}
                disabled={!isFailed}
                onChange={() => toggleSelection(session.id)}
                className="size-4 cursor-pointer rounded border-slate-300 accent-brand-600 disabled:cursor-not-allowed disabled:opacity-40"
              />
            </div>
          );
        },
        enableSorting: false,
        enableHiding: false,
      }),

      columnHelper.accessor((session) => getStudentName(session), {
        id: 'student',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="HỌC VIÊN" icon={User} />
        ),
        cell: ({ row }) => {
          const session = row.original;
          const studentName = getStudentName(session);
          const studentEmail = getStudentEmail(session);
          const avatarUrl = session.student?.avatar_url || session.user?.avatar_url;

          return (
            <div className="flex items-center gap-3 py-1">
              <Avatar className="size-9 shrink-0 ring-1 ring-slate-200">
                <AvatarImage src={avatarUrl ?? undefined} alt={studentName} />
                <AvatarFallback className="bg-brand-100 text-xs font-black text-brand-700">
                  {getInitials(studentName)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900 transition-colors group-hover:text-brand-700">
                  {studentName}
                </p>
                {studentEmail && <p className="truncate text-xs text-slate-400">{studentEmail}</p>}
              </div>
            </div>
          );
        },
        meta: { title: 'Học viên' },
      }),

      columnHelper.accessor((session) => session.title || 'Chưa đặt tiêu đề', {
        id: 'title',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="TIÊU ĐỀ BÀI NÓI" icon={FileText} />
        ),
        cell: ({ row }) => {
          const session = row.original;
          const isFailed = session.status === 'failed';
          const hasSlide = Boolean(session.has_slide_content) || Boolean(session.slide_content);

          return (
            <div className="min-w-[220px] max-w-[360px] space-y-1 py-0.5">
              <p
                className="truncate text-sm font-semibold text-slate-900 transition-colors group-hover:text-brand-700"
                title={session.title || 'Chưa đặt tiêu đề'}
              >
                {session.title || 'Chưa đặt tiêu đề'}
              </p>
              {(session.audio_available || hasSlide) && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {session.audio_available && (
                    <span
                      className="inline-flex items-center gap-1 rounded-md border border-brand-100 bg-brand-50 px-1.5 py-0.5 text-xs font-semibold text-brand-700"
                      title="Có bản ghi âm"
                    >
                      <Mic className="size-3" aria-hidden="true" />
                      Ghi âm
                    </span>
                  )}
                  {hasSlide && (
                    <span
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs font-semibold text-slate-600"
                      title="Có nội dung slide"
                    >
                      <FileText className="size-3" aria-hidden="true" />
                      Slide
                    </span>
                  )}
                </div>
              )}
              {isFailed && session.error_message && (
                <p
                  className="max-w-[320px] truncate text-xs font-medium text-rose-600"
                  title={session.error_message}
                >
                  {session.error_message}
                </p>
              )}
            </div>
          );
        },
        meta: { title: 'Tiêu đề bài nói' },
      }),

      columnHelper.accessor((session) => session.overall_score ?? -1, {
        id: 'overall_score',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="ĐIỂM TỔNG QUAN"
            icon={Sparkles}
            className="justify-center"
          />
        ),
        cell: ({ row }) => (
          <div className="flex items-center justify-center">
            {renderScoreBadge(row.original.overall_score)}
          </div>
        ),
        meta: { title: 'Điểm tổng quan' },
      }),

      columnHelper.accessor((session) => session.words_per_minute ?? -1, {
        id: 'words_per_minute',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="TỐC ĐỘ (WPM)"
            icon={Mic}
            className="justify-center"
          />
        ),
        cell: ({ row }) => {
          const wpm = row.original.words_per_minute;
          return (
            <div className="text-center text-xs font-bold text-slate-700 tabular-nums">
              {wpm !== null && wpm !== undefined ? wpm : '—'}
            </div>
          );
        },
        meta: { title: 'Tốc độ (WPM)' },
      }),

      columnHelper.accessor((session) => session.fillers_count ?? -1, {
        id: 'fillers_count',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="TỪ ĐỆM"
            icon={MessageSquare}
            className="justify-center"
          />
        ),
        cell: ({ row }) => {
          const fillers = row.original.fillers_count;
          return (
            <div className="text-center text-xs tabular-nums">
              {fillers !== null && fillers !== undefined ? (
                <span className={`font-bold ${fillers > 5 ? 'text-amber-600' : 'text-slate-700'}`}>
                  {fillers}
                </span>
              ) : (
                <span className="text-slate-400">—</span>
              )}
            </div>
          );
        },
        meta: { title: 'Từ đệm' },
      }),

      columnHelper.accessor((session) => session.status, {
        id: 'status',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="TRẠNG THÁI"
            icon={CheckCircle2}
            className="justify-center"
          />
        ),
        cell: ({ row }) => (
          <div className="flex items-center justify-center text-center">
            {renderStatusBadge(row.original.status)}
          </div>
        ),
        meta: { title: 'Trạng thái' },
      }),

      columnHelper.accessor((session) => session.created_at ?? '', {
        id: 'created_at',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="NGÀY NỘP"
            icon={Calendar}
            className="justify-center"
          />
        ),
        cell: ({ row }) => {
          const submitted = formatDateTime(row.original.created_at);
          return (
            <div className="flex flex-col items-center text-xs font-medium text-slate-600 tabular-nums">
              <span>{submitted.date}</span>
              {submitted.time && (
                <span className="text-xs text-slate-400">{submitted.time}</span>
              )}
            </div>
          );
        },
        meta: { title: 'Ngày nộp' },
      }),

      columnHelper.display({
        id: 'actions',
        header: () => (
          <div className="text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
            THAO TÁC
          </div>
        ),
        cell: ({ row }) => {
          const session = row.original;
          const isFailed = session.status === 'failed';
          const isProcessing = session.status === 'processing';

          return (
            <div
              className="flex items-center justify-end gap-1"
              onClick={(e) => e.stopPropagation()}
            >
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleOpenDetail(session)}
                className="h-8 cursor-pointer gap-1.5 rounded-xl px-2.5 text-xs font-bold text-brand-600 hover:bg-brand-50 hover:text-brand-800"
              >
                <Eye className="size-3.5" aria-hidden="true" />
                <span>Chi tiết</span>
              </Button>
              {isFailed && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setRetryTarget(session)}
                  title="Chấm lại AI cho phiên lỗi"
                  className="h-8 cursor-pointer gap-1.5 rounded-xl px-2.5 text-xs font-bold text-amber-700 hover:bg-amber-50 hover:text-amber-800"
                >
                  <RotateCw className="size-3.5" aria-hidden="true" />
                  <span>Chấm lại</span>
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setDeleteTarget(session)}
                disabled={isProcessing}
                title={
                  isProcessing
                    ? 'Không thể xóa phiên đang chấm AI. Vui lòng đợi hoàn tất.'
                    : 'Xóa phiên thuyết trình'
                }
                aria-label={`Xóa phiên thuyết trình ${session.title || session.id}`}
                className="size-8 cursor-pointer rounded-xl text-rose-600 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
              </Button>
            </div>
          );
        },
        enableSorting: false,
        enableHiding: false,
      }),
    ]);
  }, [
    allFailedOnPageSelected,
    failedOnPageIds,
    handleOpenDetail,
    selectedIds,
    someFailedOnPageSelected,
    toggleSelectAllFailedOnPage,
    toggleSelection,
  ]);

  const presentationExportColumns = useMemo(
    () => [
      {
        id: 'student',
        header: 'Học viên',
        accessor: (s: AdminPresentationSession) => getStudentName(s),
      },
      {
        id: 'email',
        header: 'Email',
        accessor: (s: AdminPresentationSession) => getStudentEmail(s),
      },
      {
        id: 'title',
        header: 'Tiêu đề bài nói',
        accessor: (s: AdminPresentationSession) => s.title || 'Bài thuyết trình không tiêu đề',
      },
      {
        id: 'status',
        header: 'Trạng thái',
        accessor: (s: AdminPresentationSession) => getStatusLabel(s.status),
      },
      {
        id: 'score',
        header: 'Điểm tổng quan',
        accessor: (s: AdminPresentationSession) =>
          typeof s.overall_score === 'number' ? `${s.overall_score}/100` : 'Chưa chấm',
      },
      {
        id: 'wpm',
        header: 'Tốc độ (WPM)',
        accessor: (s: AdminPresentationSession) =>
          s.words_per_minute !== undefined && s.words_per_minute !== null
            ? s.words_per_minute
            : '—',
      },
      {
        id: 'filler_words',
        header: 'Từ đệm',
        accessor: (s: AdminPresentationSession) => s.fillers_count ?? 0,
      },
      {
        id: 'duration',
        header: 'Thời lượng',
        accessor: (s: AdminPresentationSession) => formatDuration(s.duration_seconds),
      },
      {
        id: 'eye_contact',
        header: 'Giao tiếp mắt (%)',
        accessor: (s: AdminPresentationSession) =>
          s.eye_contact_percent !== undefined && s.eye_contact_percent !== null
            ? `${s.eye_contact_percent}%`
            : '—',
      },
      {
        id: 'posture',
        header: 'Tư thế',
        accessor: (s: AdminPresentationSession) =>
          s.posture_score !== undefined && s.posture_score !== null ? s.posture_score : '—',
      },
      {
        id: 'slide_coverage',
        header: 'Bao quát slide (%)',
        accessor: (s: AdminPresentationSession) =>
          s.slide_coverage_score !== undefined && s.slide_coverage_score !== null
            ? `${s.slide_coverage_score}%`
            : '—',
      },
      {
        id: 'reading_slides',
        header: 'Đọc slide',
        accessor: (s: AdminPresentationSession) =>
          s.is_reading_slides === true ? 'Có' : s.is_reading_slides === false ? 'Không' : '—',
      },
      {
        id: 'created_at',
        header: 'Ngày nộp',
        accessor: (s: AdminPresentationSession) =>
          s.created_at ? new Date(s.created_at).toLocaleString('vi-VN') : '—',
      },
      {
        id: 'error',
        header: 'Lỗi xử lý',
        accessor: (s: AdminPresentationSession) => s.error_message ?? '',
      },
    ],
    [],
  );

  const headerActions = (
    <div className="flex flex-wrap items-center gap-2">
      {isLive && (
        <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200/70 bg-brand-50 px-2.5 py-1.5 text-xs font-bold text-brand-700">
          <span className="relative flex size-2">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-500 opacity-60" />
            <span className="relative inline-flex size-2 rounded-full bg-primary" />
          </span>
          Tự động cập nhật
        </span>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={handleRefresh}
        className="h-8 cursor-pointer gap-1.5 rounded-xl border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50"
      >
        <RotateCw className={`size-3.5 ${isRefreshing ? 'animate-spin' : ''}`} aria-hidden="true" />
        <span>Làm mới</span>
      </Button>
      <Button
        type="button"
        size="sm"
        onClick={() => void handleExportCsv()}
        disabled={isExportingCsv}
        className="h-8 cursor-pointer gap-1.5 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground shadow-xs hover:bg-primary-2"
      >
        {isExportingCsv ? (
          <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        ) : (
          <Download className="size-3.5" aria-hidden="true" />
        )}
        <span>{isExportingCsv ? 'Đang xuất...' : 'Xuất CSV'}</span>
      </Button>
    </div>
  );

  const goToPage = (newPage: number) => {
    setPage(newPage);
    setSelectedIds(new Set<string>());
  };

  const tableHeader = (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-brand-200/60 bg-brand-50 text-brand-600 shadow-2xs">
          <Presentation className="size-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-base font-bold text-ink-1">Danh sách phiên thuyết trình</h2>
          <p className="text-xs text-slate-500">
            {typeof meta?.total === 'number'
              ? `${meta.total.toLocaleString('vi-VN')} phiên phù hợp với bộ lọc hiện tại.`
              : 'Theo dõi, chấm lại AI và quản lý dữ liệu bài thuyết trình.'}
          </p>
        </div>
      </div>
      {failedOnPageIds.length > 0 && (
        <Badge
          variant="outline"
          className="w-fit rounded-full border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700 tabular-nums"
        >
          {failedOnPageIds.length} phiên lỗi trên trang này
        </Badge>
      )}
    </div>
  );

  const currentPage = meta?.current_page ?? page;
  const lastPage = meta?.last_page ?? 1;

  const paginationFooter = meta ? (
    <div className="flex flex-col items-stretch justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-3 text-xs text-slate-600 sm:flex-row sm:items-center">
      <div className="w-full text-xs text-slate-500 sm:w-auto">
        Tổng số{' '}
        <strong className="font-semibold text-slate-800 tabular-nums">
          {(meta.total ?? 0).toLocaleString('vi-VN')}
        </strong>{' '}
        hàng
      </div>

      <div className="flex w-full items-center justify-between gap-3 border-t border-slate-100 pt-2.5 sm:w-auto sm:justify-end sm:gap-6 sm:border-t-0 sm:pt-0">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="whitespace-nowrap text-xs font-medium text-slate-500">Hàng/trang</span>
          <select
            aria-label="Số phiên mỗi trang"
            value={perPage}
            onChange={(event) => {
              setPerPage(Number(event.target.value));
              setPage(1);
              setSelectedIds(new Set<string>());
            }}
            className="h-8 cursor-pointer rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 shadow-2xs outline-none focus:border-brand-600"
          >
            {[10, 15, 25, 50].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <div className="whitespace-nowrap text-xs font-medium text-slate-700">
            Trang{' '}
            <strong className="font-semibold text-slate-900 tabular-nums">{currentPage}</strong> /{' '}
            <span className="tabular-nums">{lastPage}</span>
          </div>

          <div className="flex shrink-0 items-center space-x-1">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => goToPage(1)}
              disabled={currentPage <= 1}
              title="Trang đầu"
              aria-label="Trang đầu"
              className="size-8 cursor-pointer rounded-lg border-slate-200 bg-white p-0 text-slate-600 shadow-2xs hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronsLeft className="size-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => goToPage(currentPage - 1)}
              disabled={currentPage <= 1}
              title="Trang trước"
              aria-label="Trang trước"
              className="size-8 cursor-pointer rounded-lg border-slate-200 bg-white p-0 text-slate-600 shadow-2xs hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => goToPage(currentPage + 1)}
              disabled={currentPage >= lastPage}
              title="Trang sau"
              aria-label="Trang sau"
              className="size-8 cursor-pointer rounded-lg border-slate-200 bg-white p-0 text-slate-600 shadow-2xs hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronRight className="size-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => goToPage(lastPage)}
              disabled={currentPage >= lastPage}
              title="Trang cuối"
              aria-label="Trang cuối"
              className="size-8 cursor-pointer rounded-lg border-slate-200 bg-white p-0 text-slate-600 shadow-2xs hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronsRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  ) : null;

  const renderPresentationCard = (session: AdminPresentationSession) => {
    const studentName = getStudentName(session);
    const studentEmail = getStudentEmail(session);
    const isFailed = session.status === 'failed';
    const isProcessing = session.status === 'processing';
    const isSelected = selectedIds.has(session.id);
    const avatarUrl = session.student?.avatar_url || session.user?.avatar_url;
    const hasSlide = Boolean(session.has_slide_content) || Boolean(session.slide_content);
    const submitted = formatDateTime(session.created_at);
    const wpm = session.words_per_minute;
    const fillers = session.fillers_count;

    return (
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            {isFailed && (
              <div className="flex items-center" onClick={(event) => event.stopPropagation()}>
                <input
                  type="checkbox"
                  aria-label={`Chọn phiên lỗi ${session.title || session.id}`}
                  checked={isSelected}
                  onChange={() => toggleSelection(session.id)}
                  className="size-4 cursor-pointer rounded border-slate-300 accent-brand-600"
                />
              </div>
            )}
            <Avatar className="size-10 shrink-0 ring-1 ring-slate-200">
              <AvatarImage src={avatarUrl ?? undefined} alt={studentName} />
              <AvatarFallback className="bg-brand-100 text-xs font-bold text-brand-700">
                {getInitials(studentName)}
              </AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-bold text-slate-900">{studentName}</span>
              {studentEmail && (
                <span className="truncate text-xs text-slate-500">{studentEmail}</span>
              )}
            </div>
          </div>
          <div className="shrink-0">{renderStatusBadge(session.status)}</div>
        </div>

        <div className="space-y-1">
          <p className="line-clamp-2 text-sm font-semibold text-slate-800">
            {session.title || 'Chưa đặt tiêu đề'}
          </p>
          {(session.audio_available || hasSlide) && (
            <div className="flex flex-wrap items-center gap-1.5">
              {session.audio_available && (
                <span
                  className="inline-flex items-center gap-1 rounded-md border border-brand-100 bg-brand-50 px-1.5 py-0.5 text-xs font-semibold text-brand-700"
                  title="Có bản ghi âm"
                >
                  <Mic className="size-3" aria-hidden="true" />
                  Ghi âm
                </span>
              )}
              {hasSlide && (
                <span
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-xs font-semibold text-slate-600"
                  title="Có nội dung slide"
                >
                  <FileText className="size-3" aria-hidden="true" />
                  Slide
                </span>
              )}
            </div>
          )}
          {isFailed && session.error_message && (
            <p className="line-clamp-2 text-xs font-medium text-rose-600">
              {session.error_message}
            </p>
          )}
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
          <div className="space-y-1">
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Điểm
            </span>
            <div>{renderScoreBadge(session.overall_score)}</div>
          </div>
          <div className="space-y-1">
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              WPM
            </span>
            <span className="block text-xs font-bold text-slate-700 tabular-nums">
              {wpm !== null && wpm !== undefined ? wpm : '—'}
            </span>
          </div>
          <div className="space-y-1">
            <span className="block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Từ đệm
            </span>
            <span
              className={`block text-xs font-bold tabular-nums ${
                fillers !== null && fillers !== undefined && fillers > 5
                  ? 'text-amber-600'
                  : 'text-slate-700'
              }`}
            >
              {fillers !== null && fillers !== undefined ? fillers : '—'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
          <div className="flex items-center gap-1.5 tabular-nums">
            <Calendar className="size-3.5 text-slate-400" aria-hidden="true" />
            <span>
              {submitted.date}
              {submitted.time ? ` · ${submitted.time}` : ''}
            </span>
          </div>
          <div className="flex items-center gap-1" onClick={(event) => event.stopPropagation()}>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => handleOpenDetail(session)}
              className="h-8 cursor-pointer gap-1.5 rounded-xl px-2.5 text-xs font-bold text-brand-600 hover:bg-brand-50 hover:text-brand-800"
            >
              <Eye className="size-3.5" aria-hidden="true" />
              <span>Chi tiết</span>
            </Button>
            {isFailed && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setRetryTarget(session)}
                className="h-8 cursor-pointer gap-1.5 rounded-xl px-2.5 text-xs font-bold text-amber-700 hover:bg-amber-50 hover:text-amber-800"
              >
                <RotateCw className="size-3.5" aria-hidden="true" />
                <span>Chấm lại</span>
              </Button>
            )}
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => setDeleteTarget(session)}
              disabled={isProcessing}
              title={
                isProcessing
                  ? 'Không thể xóa phiên đang chấm AI. Vui lòng đợi hoàn tất.'
                  : 'Xóa phiên thuyết trình'
              }
              aria-label={`Xóa phiên thuyết trình ${session.title || session.id}`}
              className="size-8 cursor-pointer rounded-xl text-rose-600 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <AdminShell
      title="Quản lý thuyết trình AI"
      description="Giám sát phiên thuyết trình, phân tích chất lượng chấm điểm AI, chấm lại và quản lý dữ liệu bài nói của học viên."
      action={headerActions}
    >
      <div className="space-y-5">
        <PresentationKpiRow stats={stats} isPending={isStatsPending} />

        <PresentationAnalyticsSection
          stats={stats}
          isPending={isStatsPending}
          isFetching={Boolean(statsQuery.isFetching)}
          days={days}
          onDaysChange={setDays}
        />

        {/* Error message */}
        {isError && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-800 shadow-xs">
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0 text-rose-600" aria-hidden="true" />
              <span>Không thể tải danh sách phiên thuyết trình. Vui lòng thử lại.</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void listQuery.refetch?.()}
              className="h-7 shrink-0 cursor-pointer rounded-lg border-rose-300 bg-white text-xs font-bold text-rose-700 hover:bg-rose-100"
            >
              Thử lại
            </Button>
          </div>
        )}

        {/* Bulk action bar */}
        {selectedCount > 0 && (
          <div
            role="region"
            aria-label="Thao tác hàng loạt"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-200/70 bg-brand-50/80 px-4 py-3 shadow-xs"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-brand-900">
              <span className="flex size-7 items-center justify-center rounded-lg bg-white text-brand-600 shadow-2xs">
                <Sparkles className="size-3.5" aria-hidden="true" />
              </span>
              <span>Đã chọn {selectedCount} phiên lỗi</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearSelection}
                className="h-8 cursor-pointer rounded-lg px-2.5 text-xs font-semibold text-slate-600 hover:bg-white hover:text-slate-900"
              >
                Bỏ chọn
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => setIsBulkRetryOpen(true)}
                className="h-8 cursor-pointer gap-1.5 rounded-xl bg-primary px-3 text-xs font-bold text-primary-foreground hover:bg-primary-2"
              >
                <Sparkles className="size-3.5" aria-hidden="true" />
                <span>Chấm lại AI ({selectedCount})</span>
              </Button>
            </div>
          </div>
        )}

        {/* Presentations table — shared enterprise DataTable like Users / Community */}
        <DataTable
          header={tableHeader}
          columns={presentationColumns}
          data={presentations}
          searchValue={searchInput}
          onSearchChange={(value) => {
            setSearchInput(value);
            setSelectedIds(new Set<string>());
          }}
          searchPlaceholder="Tìm theo tiêu đề bài nói hoặc tên học viên..."
          toolbarHeader={
            <PresentationFilters
              embedded
              showReset={false}
              status={statusFilter}
              onStatusChange={(val) => {
                setStatusFilter(val);
                setPage(1);
                setSelectedIds(new Set<string>());
              }}
              minScore={minScore}
              onMinScoreChange={(val) => {
                setMinScore(val);
                setPage(1);
                setSelectedIds(new Set<string>());
              }}
              maxScore={maxScore}
              onMaxScoreChange={(val) => {
                setMaxScore(val);
                setPage(1);
                setSelectedIds(new Set<string>());
              }}
              dateFrom={dateFrom}
              onDateFromChange={(val) => {
                setDateFrom(val);
                setPage(1);
                setSelectedIds(new Set<string>());
              }}
              dateTo={dateTo}
              onDateToChange={(val) => {
                setDateTo(val);
                setPage(1);
                setSelectedIds(new Set<string>());
              }}
              onReset={handleResetFilters}
            />
          }
          hasExternalFilters={hasActiveFilters}
          onResetExternalFilters={handleResetFilters}
          enableRowSelection={false}
          enableColumnVisibility={true}
          enablePagination={false}
          enableExport={true}
          exportTitle="Danh sách phiên thuyết trình"
          exportFileName="danh-sach-phien-thuyet-trinh"
          exportColumns={presentationExportColumns}
          pageSize={100}
          isLoading={isPending}
          loadingRowCount={6}
          onRowClick={handleOpenDetail}
          renderCard={renderPresentationCard}
          emptyState={
            <div className="px-4 py-12 text-center">
              <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl border border-slate-200/60 bg-slate-100 text-slate-500">
                <Presentation className="size-6 text-slate-400" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-slate-800">
                Không tìm thấy bài thuyết trình nào
              </p>
              <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
                Thử điều chỉnh bộ lọc hoặc từ khóa tìm kiếm.
              </p>
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleResetFilters}
                  className="mt-4 h-8 cursor-pointer rounded-xl border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Xóa bộ lọc
                </Button>
              )}
            </div>
          }
          footer={paginationFooter}
        />
      </div>

      {/* Presentation Detail Modal */}
      {isModalOpen && (
        <PresentationDetailModal
          isOpen={isModalOpen}
          onClose={handleCloseDetail}
          sessionId={selectedSessionId}
          initialSession={selectedSession}
        />
      )}

      {/* Single retry confirmation */}
      <ConfirmDialog
        open={retryTarget !== null}
        onClose={() => {
          if (!retryAi.isPending) setRetryTarget(null);
        }}
        onConfirm={handleConfirmSingleRetry}
        title="Chấm lại AI cho phiên thuyết trình"
        description={
          retryTarget ? (
            <span>
              Hệ thống sẽ đưa phiên{' '}
              <strong className="font-semibold text-slate-700">
                {retryTarget.title || 'Chưa đặt tiêu đề'}
              </strong>{' '}
              của học viên{' '}
              <strong className="font-semibold text-slate-700">
                {getStudentName(retryTarget)}
              </strong>{' '}
              vào hàng chờ chấm điểm AI lại từ đầu.
            </span>
          ) : (
            ''
          )
        }
        confirmLabel="Chấm lại AI"
        cancelLabel="Hủy"
        variant="primary"
        isLoading={Boolean(retryAi.isPending)}
      />

      {/* Bulk retry confirmation */}
      <ConfirmDialog
        open={isBulkRetryOpen}
        onClose={() => {
          if (!bulkRetry.isPending) setIsBulkRetryOpen(false);
        }}
        onConfirm={handleConfirmBulkRetry}
        title={`Chấm lại AI cho ${selectedCount} phiên thuyết trình`}
        description="Các phiên lỗi đã chọn sẽ được xếp hàng chấm điểm AI lại. Những phiên không còn đủ điều kiện sẽ được bỏ qua và thông báo lại sau khi hoàn tất."
        confirmLabel="Chấm lại AI"
        cancelLabel="Hủy"
        variant="primary"
        isLoading={Boolean(bulkRetry.isPending)}
      />

      {/* Delete confirmation */}
      <ModerationActionDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
        title={
          deleteTarget
            ? `Xóa phiên thuyết trình "${deleteTarget.title || 'Chưa đặt tiêu đề'}"`
            : 'Xóa phiên thuyết trình'
        }
        description={
          deleteTarget ? (
            <span>
              Phiên của học viên{' '}
              <strong className="font-semibold text-slate-700">
                {getStudentName(deleteTarget)}
              </strong>{' '}
              sẽ bị xóa vĩnh viễn cùng bản ghi âm, nội dung slide, bản ghi lời nói và kết quả chấm
              AI. Hành động này không thể hoàn tác.
            </span>
          ) : (
            ''
          )
        }
        confirmLabel="Xóa vĩnh viễn"
        variant="danger"
        isLoading={Boolean(deletePresentation.isPending)}
        onConfirm={handleConfirmDelete}
      />
    </AdminShell>
  );
}
