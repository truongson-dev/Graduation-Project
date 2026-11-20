import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Eye, Loader2, Presentation, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
            <span className="size-1.5 rounded-full bg-emerald-500" />
            Hoàn thành
          </span>
        );
      case 'processing':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
            <Loader2 className="size-3 animate-spin text-blue-600" />
            Đang chấm AI
          </span>
        );
      case 'failed':
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700">
            <span className="size-1.5 rounded-full bg-rose-500" />
            Lỗi chấm AI
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700">
            <span className="size-1.5 rounded-full bg-amber-500" />
            Chờ xử lý
          </span>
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
      <span
        className={`inline-block rounded-lg border px-2 py-0.5 text-xs font-black ${colorClass}`}
      >
        {score}/100
      </span>
    );
  };

  return (
    <AdminShell
      title="Phiên thuyết trình"
      description="Giám sát chất lượng thuyết trình của học viên qua biểu đồ sóng âm, ma trận radar AI và đóng góp nhận xét của giảng viên."
      action={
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
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="border-b border-slate-100 bg-slate-50/75 text-[11px] font-black uppercase tracking-wider text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3.5">
                    Học viên
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    Tiêu đề bài nói
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-center">
                    Điểm tổng quan
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-center">
                    Tốc độ (WPM)
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-center">
                    Từ đệm
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-center">
                    Trạng thái
                  </th>
                  <th scope="col" className="px-5 py-3.5">
                    Ngày nộp
                  </th>
                  <th scope="col" className="px-5 py-3.5 text-right">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {isPending ? (
                  <tr>
                    <td colSpan={8} className="py-16 text-center text-slate-400">
                      <Loader2 className="mx-auto size-7 animate-spin text-indigo-600" />
                      <p className="mt-2 text-xs font-semibold">
                        Đang tải danh sách bài thuyết trình...
                      </p>
                    </td>
                  </tr>
                ) : presentations.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-16 text-center text-slate-400">
                      <Presentation className="mx-auto size-8 text-slate-300" />
                      <p className="mt-2 font-bold text-slate-600">
                        Không tìm thấy bài thuyết trình nào
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Thử điều chỉnh bộ lọc hoặc từ khóa tìm kiếm.
                      </p>
                    </td>
                  </tr>
                ) : (
                  presentations.map((session) => {
                    const studentName =
                      session.student?.name || session.user?.name || 'Học viên ẩn danh';
                    const studentEmail = session.student?.email || session.user?.email || '';

                    return (
                      <tr key={session.id} className="transition-colors hover:bg-slate-50/80">
                        {/* Student */}
                        <td className="px-5 py-3.5">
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
                        </td>

                        {/* Title */}
                        <td className="max-w-[240px] px-5 py-3.5">
                          <p className="truncate font-bold text-slate-800" title={session.title}>
                            {session.title || 'Chưa đặt tiêu đề'}
                          </p>
                          {session.slide_content && (
                            <p className="truncate text-[11px] text-slate-400">
                              Có tài liệu bài giảng
                            </p>
                          )}
                        </td>

                        {/* Score */}
                        <td className="px-5 py-3.5 text-center">
                          {getScoreBadge(session.overall_score)}
                        </td>

                        {/* WPM */}
                        <td className="px-5 py-3.5 text-center font-bold text-slate-700">
                          {session.words_per_minute !== null &&
                          session.words_per_minute !== undefined
                            ? session.words_per_minute
                            : '—'}
                        </td>

                        {/* Fillers */}
                        <td className="px-5 py-3.5 text-center">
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
                        </td>

                        {/* Status */}
                        <td className="px-5 py-3.5 text-center">
                          {getStatusBadge(session.status)}
                        </td>

                        {/* Created At */}
                        <td className="px-5 py-3.5 text-slate-500 whitespace-nowrap">
                          {session.created_at
                            ? new Date(session.created_at).toLocaleDateString('vi-VN')
                            : '—'}
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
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
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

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
