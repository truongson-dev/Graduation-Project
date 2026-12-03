import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Eye, Loader2, Presentation, RotateCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTableExport } from '@/components/ui/data-table-export';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  useAdminPresentations,
  type AdminPresentationSession,
  type AdminPresentationsQueryParams,
} from '../api/adminPresentations';
import { AdminShell } from '../components/AdminShell';
import { AdminToolbar } from '../components/AdminToolbar';
import { PaginationBar } from '../components/PaginationBar';
import { PresentationDetailModal } from '../presentations/PresentationDetailModal';
import { PresentationFilters } from '../presentations/PresentationFilters';

const EMPTY_PRESENTATIONS_LIST: AdminPresentationSession[] = [];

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

  // Modal detail state
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [selectedSession, setSelectedSession] = useState<AdminPresentationSession | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Construct query params
  const queryParams: AdminPresentationsQueryParams = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      status: statusFilter || undefined,
      min_score: minScore !== '' ? Number(minScore) : undefined,
      max_score: maxScore !== '' ? Number(maxScore) : undefined,
      date_from: dateFrom || undefined,
      date_to: dateTo || undefined,
      page,
      per_page: 15,
    }),
    [debouncedSearch, statusFilter, minScore, maxScore, dateFrom, dateTo, page],
  );

  const { data: responseData, isPending, isError, refetch } = useAdminPresentations(queryParams);
  const presentations = responseData?.data ?? EMPTY_PRESENTATIONS_LIST;
  const meta = responseData?.meta;

  const handleResetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setStatusFilter('');
    setMinScore('');
    setMaxScore('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  const handleOpenDetail = (session: AdminPresentationSession) => {
    setSelectedSession(session);
    setSelectedSessionId(session.id);
    setIsModalOpen(true);
  };

  const handleCloseDetail = () => {
    setIsModalOpen(false);
    setSelectedSessionId(null);
    setSelectedSession(null);
  };

  const getStatusBadge = (status: string) => {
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
            className="gap-1.5 rounded-full border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700"
          >
            <Loader2 className="size-3 animate-spin text-blue-600" />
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
  };

  const getScoreBadge = (score: number | null | undefined) => {
    if (score === null || score === undefined) {
      return <span className="font-semibold text-slate-400">—</span>;
    }
    const colorClass =
      score >= 80
        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
        : score >= 65
          ? 'border-blue-200 bg-blue-50 text-blue-800'
          : 'border-amber-200 bg-amber-50 text-amber-800';

    return (
      <Badge
        variant="outline"
        className={`h-auto rounded-lg px-2 py-0.5 text-xs font-black ${colorClass}`}
      >
        {score}/100
      </Badge>
    );
  };

  const presentationExportColumns = useMemo(
    () => [
      {
        id: 'student',
        header: 'Học viên',
        accessor: (s: AdminPresentationSession) =>
          s.student?.name || s.user?.name || 'Học viên ẩn danh',
      },
      {
        id: 'email',
        header: 'Email',
        accessor: (s: AdminPresentationSession) => s.student?.email || s.user?.email || '',
      },
      {
        id: 'title',
        header: 'Tiêu đề bài nói',
        accessor: (s: AdminPresentationSession) => s.title || 'Bài thuyết trình không tiêu đề',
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
        id: 'status',
        header: 'Trạng thái',
        accessor: (s: AdminPresentationSession) =>
          s.status === 'completed'
            ? 'Hoàn thành'
            : s.status === 'processing'
              ? 'Đang chấm điểm'
              : s.status === 'failed'
                ? 'Lỗi xử lý'
                : 'Đang chuẩn bị',
      },
      {
        id: 'created_at',
        header: 'Ngày nộp',
        accessor: (s: AdminPresentationSession) =>
          s.created_at ? new Date(s.created_at).toLocaleString('vi-VN') : '—',
      },
    ],
    [],
  );

  return (
    <AdminShell
      title="Phiên thuyết trình"
      description="Giám sát chất lượng thuyết trình của học viên qua biểu đồ sóng âm, ma trận radar AI và đóng góp nhận xét của giảng viên."
      action={
        <div className="flex items-center gap-2">
          <DataTableExport
            data={presentations}
            columns={presentationExportColumns}
            title="Danh sách phiên thuyết trình"
            fileName="danh-sach-phien-thuyet-trinh"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="gap-2 rounded-xl border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <RotateCw className="size-3.5" />
            <span>Làm mới</span>
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {/* Search Toolbar */}
        <AdminToolbar
          placeholder="Tìm theo tiêu đề bài nói hoặc tên học viên..."
          value={searchInput}
          onChange={setSearchInput}
        />

        {/* Filters */}
        <PresentationFilters
          status={statusFilter}
          onStatusChange={(val) => {
            setStatusFilter(val);
            setPage(1);
          }}
          minScore={minScore}
          onMinScoreChange={(val) => {
            setMinScore(val);
            setPage(1);
          }}
          maxScore={maxScore}
          onMaxScoreChange={(val) => {
            setMaxScore(val);
            setPage(1);
          }}
          dateFrom={dateFrom}
          onDateFromChange={(val) => {
            setDateFrom(val);
            setPage(1);
          }}
          dateTo={dateTo}
          onDateToChange={(val) => {
            setDateTo(val);
            setPage(1);
          }}
          onReset={handleResetFilters}
        />

        {/* Error message */}
        {isError && (
          <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-800">
            <div className="flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0 text-rose-600" />
              <span>Không thể tải danh sách phiên thuyết trình. Vui lòng thử lại.</span>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              className="h-7 rounded-lg border-rose-300 text-xs font-bold text-rose-700 hover:bg-rose-100"
            >
              Thử lại
            </Button>
          </div>
        )}

        {/* Presentations Explorer Table */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <Table className="w-full text-left text-xs text-slate-700">
            <TableHeader className="border-b border-slate-100 bg-slate-50/75">
              <TableRow className="hover:bg-transparent">
                <TableHead className="px-5 py-3.5 text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Học viên
                </TableHead>
                <TableHead className="px-5 py-3.5 text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Tiêu đề bài nói
                </TableHead>
                <TableHead className="px-5 py-3.5 text-center text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Điểm tổng quan
                </TableHead>
                <TableHead className="px-5 py-3.5 text-center text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Tốc độ (WPM)
                </TableHead>
                <TableHead className="px-5 py-3.5 text-center text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Từ đệm
                </TableHead>
                <TableHead className="px-5 py-3.5 text-center text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Trạng thái
                </TableHead>
                <TableHead className="px-5 py-3.5 text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Ngày nộp
                </TableHead>
                <TableHead className="px-5 py-3.5 text-right text-[11px] font-black uppercase tracking-wider text-slate-500">
                  Thao tác
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-slate-100">
              {isPending ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-16 text-center text-slate-400">
                    <Loader2 className="mx-auto size-7 animate-spin text-indigo-600" />
                    <p className="mt-2 text-xs font-semibold">
                      Đang tải danh sách bài thuyết trình...
                    </p>
                  </TableCell>
                </TableRow>
              ) : presentations.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-16 text-center text-slate-400">
                    <Presentation className="mx-auto size-8 text-slate-300" />
                    <p className="mt-2 font-bold text-slate-600">
                      Không tìm thấy bài thuyết trình nào
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      Thử điều chỉnh bộ lọc hoặc từ khóa tìm kiếm.
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                presentations.map((session) => {
                  const studentName =
                    session.student?.name || session.user?.name || 'Học viên ẩn danh';
                  const studentEmail = session.student?.email || session.user?.email || '';

                  return (
                    <TableRow key={session.id} className="transition-colors hover:bg-slate-50/80">
                      {/* Student */}
                      <TableCell className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-black text-blue-700">
                            {studentName
                              .split(' ')
                              .map((p) => p[0])
                              .slice(-2)
                              .join('')
                              .toUpperCase()}
                          </span>
                          <div>
                            <p className="font-bold text-slate-800">{studentName}</p>
                            {studentEmail && (
                              <p className="text-[11px] text-slate-400">{studentEmail}</p>
                            )}
                          </div>
                        </div>
                      </TableCell>

                      {/* Title */}
                      <TableCell className="max-w-[240px] px-5 py-3.5">
                        <p className="truncate font-bold text-slate-800" title={session.title}>
                          {session.title || 'Chưa đặt tiêu đề'}
                        </p>
                        {session.slide_content && (
                          <p className="truncate text-[11px] text-slate-400">
                            Có tài liệu bài giảng
                          </p>
                        )}
                      </TableCell>

                      {/* Score */}
                      <TableCell className="px-5 py-3.5 text-center">
                        {getScoreBadge(session.overall_score)}
                      </TableCell>

                      {/* WPM */}
                      <TableCell className="px-5 py-3.5 text-center font-bold text-slate-700">
                        {session.words_per_minute !== null && session.words_per_minute !== undefined
                          ? session.words_per_minute
                          : '—'}
                      </TableCell>

                      {/* Fillers */}
                      <TableCell className="px-5 py-3.5 text-center">
                        {session.fillers_count !== null && session.fillers_count !== undefined ? (
                          <span
                            className={`font-bold ${
                              session.fillers_count > 5 ? 'text-amber-600' : 'text-slate-700'
                            }`}
                          >
                            {session.fillers_count}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </TableCell>

                      {/* Status */}
                      <TableCell className="px-5 py-3.5 text-center">
                        {getStatusBadge(session.status)}
                      </TableCell>

                      {/* Created At */}
                      <TableCell className="px-5 py-3.5 text-slate-500 whitespace-nowrap">
                        {session.created_at
                          ? new Date(session.created_at).toLocaleDateString('vi-VN')
                          : '—'}
                      </TableCell>

                      {/* Actions */}
                      <TableCell className="px-5 py-3.5 text-right whitespace-nowrap">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleOpenDetail(session)}
                          className="h-8 gap-1.5 rounded-xl px-2.5 text-xs font-bold text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          <Eye className="size-3.5" />
                          <span>Chi tiết</span>
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>

          {/* Pagination */}
          {meta?.last_page && meta.last_page > 1 && (
            <div className="border-t border-slate-100 p-4">
              <PaginationBar
                currentPage={meta.current_page}
                totalPages={meta.last_page}
                total={meta.total}
                perPage={meta.per_page}
                onPageChange={(newPage) => setPage(newPage)}
              />
            </div>
          )}
        </div>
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
    </AdminShell>
  );
}
