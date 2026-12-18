import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AdminPresentationsPage } from './AdminPresentationsPage';

declare global {
  namespace Chai {
    interface Assertion {
      toBeInTheDocument(): Assertion;
    }
  }
}

expect.extend({
  toBeInTheDocument(received) {
    const pass = received !== null && received !== undefined;
    return {
      pass,
      message: () => `expected element ${pass ? 'not ' : ''}to be in document`,
    };
  },
});

vi.mock('../api/adminPresentations', () => ({
  useAdminPresentations: vi.fn(),
  useAdminPresentationStats: vi.fn(),
  useRetryAdminPresentationAi: vi.fn(),
  useDeleteAdminPresentation: vi.fn(),
  useBulkRetryAdminPresentations: vi.fn(),
  downloadAdminPresentationsCsv: vi.fn(),
  useAdminPresentationDetail: vi.fn(),
  getAdminPresentationAudioUrl: vi.fn((id: string) => `/api/v1/admin/presentations/${id}/audio`),
}));

vi.mock('@/features/auth/api/auth', () => ({
  useMe: () => ({ data: { id: 1, name: 'Admin User', roles: ['admin'] } }),
  useLogout: () => ({ mutate: vi.fn() }),
}));

vi.mock('@/components/ui/sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

import { toast } from '@/components/ui/sonner';
import {
  downloadAdminPresentationsCsv,
  useAdminPresentationDetail,
  useAdminPresentationStats,
  useAdminPresentations,
  useBulkRetryAdminPresentations,
  useDeleteAdminPresentation,
  useRetryAdminPresentationAi,
  type AdminPresentationSession,
  type AdminPresentationStats,
} from '../api/adminPresentations';

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

let refetchList: ReturnType<typeof vi.fn>;
let refetchStats: ReturnType<typeof vi.fn>;
let retryMutate: ReturnType<typeof vi.fn>;
let deleteMutate: ReturnType<typeof vi.fn>;
let bulkRetryMutate: ReturnType<typeof vi.fn>;

function buildStats(overrides: Partial<AdminPresentationStats> = {}): AdminPresentationStats {
  return {
    total: 120,
    completed: 100,
    processing: 8,
    pending: 4,
    failed: 8,
    completion_rate: 83.3,
    failure_rate: 6.7,
    average_score: 84.5,
    average_wpm: 132,
    average_fillers: 3.2,
    average_duration_seconds: 135,
    with_audio: 110,
    with_slide: 95,
    status_distribution: [
      { status: 'completed', count: 100 },
      { status: 'processing', count: 8 },
      { status: 'pending', count: 4 },
      { status: 'failed', count: 8 },
    ],
    score_distribution: [
      { label: '0-59', count: 2 },
      { label: '60-69', count: 5 },
      { label: '70-79', count: 13 },
      { label: '80-89', count: 40 },
      { label: '90-100', count: 40 },
    ],
    trend: [
      { date: '2026-12-10', total: 10, completed: 8, failed: 1 },
      { date: '2026-12-11', total: 12, completed: 10, failed: 0 },
      { date: '2026-12-12', total: 5, completed: 4, failed: 1 },
    ],
    top_students: [
      {
        user_id: 1,
        name: 'Lê Minh Anh',
        email: 'minhanh@example.com',
        sessions_count: 12,
        completed_count: 11,
        average_score: 91.2,
      },
      {
        user_id: 2,
        name: 'Nguyễn Văn A',
        email: 'a@example.com',
        sessions_count: 8,
        completed_count: 7,
        average_score: 78.4,
      },
    ],
    ...overrides,
  };
}

const BASE_SESSION: AdminPresentationSession = {
  id: 'uuid-101',
  title: 'Thuyết trình sản phẩm',
  status: 'completed',
  overall_score: 91,
  words_per_minute: 128,
  fillers_count: 3,
  duration_seconds: 125,
  created_at: '2026-11-19T09:30:00Z',
  student: { id: 1, name: 'Phạm Thu Trang', email: 'trang@example.com' },
  audio_available: true,
  has_slide_content: true,
};

function mockPresentations(
  sessions: AdminPresentationSession[],
  metaOverrides: Record<string, unknown> = {},
) {
  vi.mocked(useAdminPresentations).mockReturnValue({
    data: {
      data: sessions,
      meta: {
        current_page: 1,
        last_page: 1,
        total: sessions.length,
        per_page: 15,
        ...metaOverrides,
      },
    },
    isPending: false,
    isError: false,
    isFetching: false,
    refetch: refetchList,
  } as any);
}

function renderPage() {
  return render(
    <MemoryRouter>
      <AdminPresentationsPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  refetchList = vi.fn();
  refetchStats = vi.fn();
  retryMutate = vi.fn();
  deleteMutate = vi.fn();
  bulkRetryMutate = vi.fn();

  vi.mocked(useAdminPresentationStats).mockReturnValue({
    data: buildStats(),
    isPending: false,
    isError: false,
    isFetching: false,
    refetch: refetchStats,
  } as any);

  vi.mocked(useRetryAdminPresentationAi).mockReturnValue({
    mutate: retryMutate,
    mutateAsync: vi.fn(),
    isPending: false,
  } as any);

  vi.mocked(useDeleteAdminPresentation).mockReturnValue({
    mutate: deleteMutate,
    mutateAsync: vi.fn(),
    isPending: false,
  } as any);

  vi.mocked(useBulkRetryAdminPresentations).mockReturnValue({
    mutate: bulkRetryMutate,
    mutateAsync: vi.fn(),
    isPending: false,
  } as any);

  vi.mocked(downloadAdminPresentationsCsv).mockResolvedValue('phien-thuyet-trinh-2026-12-16.csv');

  vi.mocked(useAdminPresentationDetail).mockReturnValue({
    data: undefined,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as any);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('AdminPresentationsPage', () => {
  it('renders presentations table and status badges', () => {
    mockPresentations([BASE_SESSION]);
    renderPage();

    expect(screen.getByText('Phạm Thu Trang')).toBeInTheDocument();
    expect(screen.getByText('Thuyết trình sản phẩm')).toBeInTheDocument();
    expect(screen.getByText('91/100')).toBeInTheDocument();
    expect(screen.getAllByText('Hoàn thành').length).toBeGreaterThanOrEqual(2);
  });

  it('renders empty state when there are no presentations', () => {
    mockPresentations([]);
    renderPage();

    expect(screen.getByText('Không tìm thấy bài thuyết trình nào')).toBeInTheDocument();
  });

  it('renders KPI stats, analytics cards and updates stats range', () => {
    mockPresentations([BASE_SESSION]);
    renderPage();

    expect(screen.getByText('Tổng số phiên')).toBeInTheDocument();
    expect(screen.getByText('Điểm AI trung bình')).toBeInTheDocument();
    expect(screen.getByText('Tỷ lệ hoàn tất')).toBeInTheDocument();
    expect(screen.getByText('Thời lượng TB')).toBeInTheDocument();
    expect(screen.getByText('84.5')).toBeInTheDocument();
    expect(screen.getByText('02:15')).toBeInTheDocument();
    expect(screen.getByText('WPM TB: 132 · Từ đệm TB: 3.2')).toBeInTheDocument();
    expect(screen.getByText('Tự động cập nhật')).toBeInTheDocument();

    expect(screen.getByText('Xu hướng phiên thuyết trình')).toBeInTheDocument();
    expect(screen.getByText('Phân bố trạng thái')).toBeInTheDocument();
    expect(screen.getByText('Phân bố điểm tổng quan')).toBeInTheDocument();
    expect(screen.getByText('Học viên nổi bật')).toBeInTheDocument();
    expect(screen.getByText('Lê Minh Anh')).toBeInTheDocument();

    const statsCalls = vi.mocked(useAdminPresentationStats).mock.calls;
    const statsParams = statsCalls[statsCalls.length - 1]?.[0];
    expect(statsParams).toMatchObject({ days: 7 });
    expect(statsParams).not.toHaveProperty('status');

    fireEvent.click(screen.getByRole('button', { name: '30 ngày' }));
    expect(useAdminPresentationStats).toHaveBeenLastCalledWith(
      expect.objectContaining({ days: 30 }),
    );
  });

  it('retries a failed presentation after confirmation', () => {
    const failedSession: AdminPresentationSession = {
      ...BASE_SESSION,
      id: 'fail-1',
      title: 'Bài nói lỗi',
      status: 'failed',
      error_message: 'AI timeout',
      overall_score: null,
    };
    mockPresentations([failedSession]);
    renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Chấm lại' }));

    const dialog = screen.getByRole('alertdialog');
    expect(within(dialog).getByText('Chấm lại AI cho phiên thuyết trình')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Chấm lại AI' }));

    expect(retryMutate).toHaveBeenCalledWith('fail-1', expect.any(Object));
  });

  it('deletes a presentation with a reason after confirmation', async () => {
    mockPresentations([BASE_SESSION]);
    renderPage();

    fireEvent.click(
      screen.getByRole('button', { name: 'Xóa phiên thuyết trình Thuyết trình sản phẩm' }),
    );

    expect(await screen.findByText(/Xóa phiên thuyết trình/)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Ghi chú xử lý (không bắt buộc)'), {
      target: { value: 'Dữ liệu trùng lặp' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Xóa vĩnh viễn' }));

    await waitFor(() => {
      expect(deleteMutate).toHaveBeenCalledWith(
        { id: 'uuid-101', reason: 'Dữ liệu trùng lặp' },
        expect.any(Object),
      );
    });
  });

  it('selects failed sessions and bulk retries AI after confirmation', () => {
    const failedOne: AdminPresentationSession = {
      ...BASE_SESSION,
      id: 'fail-1',
      title: 'Bài nói lỗi 1',
      status: 'failed',
      overall_score: null,
    };
    const failedTwo: AdminPresentationSession = {
      ...BASE_SESSION,
      id: 'fail-2',
      title: 'Bài nói lỗi 2',
      status: 'failed',
      overall_score: null,
    };
    mockPresentations([failedOne, failedTwo, BASE_SESSION]);
    renderPage();

    const completedCheckbox = screen.getByRole('checkbox', {
      name: 'Không thể chọn phiên Thuyết trình sản phẩm',
    }) as HTMLInputElement;
    expect(completedCheckbox.disabled).toBe(true);

    fireEvent.click(screen.getByRole('checkbox', { name: 'Chọn phiên lỗi Bài nói lỗi 1' }));
    expect(screen.getByText('Đã chọn 1 phiên lỗi')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('checkbox', { name: 'Chọn tất cả phiên lỗi trên trang' }));
    expect(screen.getByText('Đã chọn 2 phiên lỗi')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Chấm lại AI (2)' }));

    const dialog = screen.getByRole('alertdialog');
    expect(within(dialog).getByText('Chấm lại AI cho 2 phiên thuyết trình')).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole('button', { name: 'Chấm lại AI' }));

    expect(bulkRetryMutate).toHaveBeenCalledTimes(1);
    const [ids] = bulkRetryMutate.mock.calls[0];
    expect(ids).toHaveLength(2);
    expect(ids).toEqual(expect.arrayContaining(['fail-1', 'fail-2']));
    expect(bulkRetryMutate).toHaveBeenCalledWith(expect.any(Array), expect.any(Object));
  });

  it('exports CSV with active filters and without pagination params', async () => {
    mockPresentations([BASE_SESSION]);
    renderPage();

    fireEvent.change(screen.getByLabelText('Chọn trạng thái phiên thuyết trình'), {
      target: { value: 'failed' },
    });
    fireEvent.change(screen.getByLabelText('Điểm tối thiểu'), {
      target: { value: '80' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Xuất CSV' }));

    await waitFor(() => {
      expect(downloadAdminPresentationsCsv).toHaveBeenCalledWith({
        status: 'failed',
        min_score: 80,
      });
    });

    const exportArgs = vi.mocked(downloadAdminPresentationsCsv).mock.calls[0]?.[0];
    expect(exportArgs).not.toHaveProperty('page');
    expect(exportArgs).not.toHaveProperty('per_page');
    expect(toast.success).toHaveBeenCalledWith('Đã xuất file phien-thuyet-trinh-2026-12-16.csv');

    expect(useAdminPresentations).toHaveBeenLastCalledWith(
      expect.objectContaining({ status: 'failed', min_score: 80, page: 1 }),
    );
  });

  it('resets date filters when clicking the shared reset button', () => {
    mockPresentations([BASE_SESSION]);
    renderPage();

    const dateFromInput = screen.getByLabelText('Ngày bắt đầu') as HTMLInputElement;
    const dateToInput = screen.getByLabelText('Ngày kết thúc') as HTMLInputElement;
    fireEvent.change(dateFromInput, { target: { value: '2026-12-01' } });
    fireEvent.change(dateToInput, { target: { value: '2026-12-15' } });

    expect(useAdminPresentations).toHaveBeenLastCalledWith(
      expect.objectContaining({ date_from: '2026-12-01', date_to: '2026-12-15' }),
    );

    fireEvent.click(screen.getByRole('button', { name: /Đặt lại/i }));

    expect(useAdminPresentations).toHaveBeenLastCalledWith(
      expect.not.objectContaining({ date_from: '2026-12-01', date_to: '2026-12-15' }),
    );
    expect(dateFromInput.value).toBe('');
    expect(dateToInput.value).toBe('');
  });

  it('resets search and all active filters via the single shared DataTable reset button', async () => {
    mockPresentations([BASE_SESSION]);
    renderPage();

    const searchInput = screen.getByPlaceholderText(
      'Tìm theo tiêu đề bài nói hoặc tên học viên...',
    ) as HTMLInputElement;
    const statusSelect = screen.getByLabelText('Chọn trạng thái phiên thuyết trình') as HTMLSelectElement;
    const minScoreInput = screen.getByLabelText('Điểm tối thiểu') as HTMLInputElement;
    const maxScoreInput = screen.getByLabelText('Điểm tối đa') as HTMLInputElement;
    const dateFromInput = screen.getByLabelText('Ngày bắt đầu') as HTMLInputElement;
    const dateToInput = screen.getByLabelText('Ngày kết thúc') as HTMLInputElement;

    fireEvent.change(searchInput, { target: { value: 'Phạm Thu Trang' } });
    fireEvent.change(statusSelect, { target: { value: 'failed' } });
    fireEvent.change(minScoreInput, { target: { value: '60' } });
    fireEvent.change(maxScoreInput, { target: { value: '95' } });
    fireEvent.change(dateFromInput, { target: { value: '2026-12-01' } });
    fireEvent.change(dateToInput, { target: { value: '2026-12-15' } });

    await waitFor(() => {
      expect(useAdminPresentations).toHaveBeenLastCalledWith(
        expect.objectContaining({
          search: 'Phạm Thu Trang',
          status: 'failed',
          min_score: 60,
          max_score: 95,
          date_from: '2026-12-01',
          date_to: '2026-12-15',
          page: 1,
        }),
      );
    });

    const resetButtons = screen.getAllByRole('button', { name: /Đặt lại/i });
    expect(resetButtons).toHaveLength(1);
    fireEvent.click(resetButtons[0]);

    expect(searchInput.value).toBe('');
    expect(statusSelect.value).toBe('');
    expect(minScoreInput.value).toBe('');
    expect(maxScoreInput.value).toBe('');
    expect(dateFromInput.value).toBe('');
    expect(dateToInput.value).toBe('');
    expect(useAdminPresentations).toHaveBeenLastCalledWith(
      expect.objectContaining({
        search: undefined,
        status: undefined,
        min_score: undefined,
        max_score: undefined,
        date_from: undefined,
        date_to: undefined,
        page: 1,
      }),
    );
  });

  it('renders the shared DataTable toolbar and searches server-side after debounce', async () => {
    mockPresentations([BASE_SESSION]);
    renderPage();

    expect(screen.getByText('Danh sách phiên thuyết trình')).toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(
      'Tìm theo tiêu đề bài nói hoặc tên học viên...',
    );
    fireEvent.change(searchInput, { target: { value: 'Phạm Thu Trang' } });

    await waitFor(() => {
      expect(useAdminPresentations).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'Phạm Thu Trang', page: 1 }),
      );
    });
  });
});
