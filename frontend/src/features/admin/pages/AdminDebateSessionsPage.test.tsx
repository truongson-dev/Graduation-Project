import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminDebateSessionsPage } from './AdminDebateSessionsPage';
import * as adminDebateApi from '../api/adminDebate';
import type {
  AdminDebateSession,
  AdminDebateSessionStats,
} from '@/features/debate/types';

vi.mock('../components/AdminShell', () => ({
  AdminShell: ({
    children,
    title,
    action,
  }: {
    children: React.ReactNode;
    title?: string;
    action?: React.ReactNode;
  }) => (
    <div>
      <h1>{title}</h1>
      {action}
      {children}
    </div>
  ),
}));
vi.mock('../api/adminDebate', () => ({
  useAdminDebateSessions: vi.fn(),
  useAdminDebateSessionStats: vi.fn(),
  useAdminDebateSession: vi.fn(),
  useRetryAdminDebateSession: vi.fn(),
  useBulkRetryAdminDebateSessions: vi.fn(),
  downloadAdminDebateSessionsCsv: vi.fn(),
}));
vi.mock('@/components/ui/sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

const SESSION_COMPLETED: AdminDebateSession = {
  id: 'sess-completed',
  user_id: 2,
  topic_id: 1,
  topic_text: 'Học sinh nên được học lập trình từ tiểu học.',
  topic_source: 'bank',
  language: 'vi',
  learner_side: 'pro',
  input_mode: 'text',
  status: 'completed',
  current_turn_index: 6,
  current_actor: null,
  prep_ends_at: null,
  prep_remaining_seconds: 0,
  started_at: '2026-12-28T09:00:00Z',
  last_activity_at: '2026-12-28T09:10:00Z',
  judging_started_at: '2026-12-28T09:10:00Z',
  completed_at: '2026-12-28T09:10:30Z',
  overall_score: 85,
  score_band: 'strong',
  scores: { logic_structure: 21, evidence: 20, rebuttal: 22, expression: 22 },
  strengths: ['Rõ ràng'],
  improvements: [],
  actionable_tips: [],
  report: null,
  rubric_version: 'debate-rubric-v1',
  prompt_version: 'debate-v1',
  judge_model: 'gemini-3.1-flash-lite',
  xp_awarded: 30,
  xp_awarded_at: '2026-12-28T09:10:30Z',
  error_message: null,
  created_at: '2026-12-28T09:00:00Z',
  updated_at: '2026-12-28T09:10:30Z',
  turns: [],
  turns_count: 6,
  user: { id: 2, name: 'Trần Minh Anh', email: 'minhanh@example.com' },
  student: { id: 2, name: 'Trần Minh Anh', email: 'minhanh@example.com' },
};

const SESSION_FAILED: AdminDebateSession = {
  ...SESSION_COMPLETED,
  id: 'sess-failed',
  topic_text: 'Chủ đề lỗi chấm điểm.',
  status: 'failed',
  overall_score: null,
  score_band: null,
  xp_awarded: 0,
  error_message: 'Judge failed',
  user: { id: 3, name: 'Lê Quốc Bảo', email: 'quocbao@example.com' },
  student: { id: 3, name: 'Lê Quốc Bảo', email: 'quocbao@example.com' },
};

const SESSION_DETAIL: AdminDebateSession = {
  ...SESSION_COMPLETED,
  report: {
    summary: 'Báo cáo tổng quan',
    overall_score: 85,
    score_band: { key: 'strong', label: 'Tốt', min: 75, max: 89 },
    criteria: {
      logic_structure: { label: 'Lập luận & cấu trúc', score: 21, comment: 'Mạch lạc.' },
    },
    strengths: ['Rõ ràng'],
    improvements: [],
    actionable_tips: [],
    turn_comments: [],
    fallacies: [],
    rewrite_suggestion: '',
    time_management_comment: '',
    rubric_note: '',
    rubric_version: 'debate-rubric-v1',
    prompt_version: 'debate-v1',
    judge_model: 'gemini-3.1-flash-lite',
    invalid_quotes_dropped: 0,
    evaluated_at: '2026-12-28T09:10:30Z',
    xp: { awarded: 30, base: 30, reason_code: null, reason: null },
  },
  turns: [
    {
      id: 1,
      turn_index: 1,
      phase: 'opening',
      side: 'pro',
      speaker: 'learner',
      content: 'Lập luận mở bài.',
      status: 'completed',
      started_at: null,
      deadline_at: null,
      completed_at: null,
      duration_seconds: 60,
      was_overtime: false,
      moderation_flags: null,
      model: null,
      latency_ms: null,
      error_message: null,
      remaining_seconds: null,
    },
    {
      id: 2,
      turn_index: 2,
      phase: 'opening',
      side: 'con',
      speaker: 'ai',
      content: 'Phản hồi của AI.',
      status: 'completed',
      started_at: null,
      deadline_at: null,
      completed_at: null,
      duration_seconds: null,
      was_overtime: false,
      moderation_flags: null,
      model: 'gemini-3.1-flash-lite',
      latency_ms: 1200,
      error_message: null,
      remaining_seconds: null,
    },
  ],
  turns_count: 2,
};

const STATS: AdminDebateSessionStats = {
  total: 4,
  completed: 2,
  preparing: 0,
  in_progress: 0,
  judging: 1,
  failed: 1,
  cancelled: 0,
  completion_rate: 50,
  failure_rate: 25,
  average_score: 70,
  xp_awarded_total: 50,
  status_distribution: [],
  score_band_distribution: [
    { key: 'strong', label: 'Tốt', count: 1 },
    { key: 'developing', label: 'Đang hình thành', count: 1 },
  ],
  language_distribution: [
    { language: 'vi', count: 3 },
    { language: 'en', count: 1 },
  ],
  trend: [{ date: '2026-12-28', total: 4, completed: 2, failed: 1 }],
  top_topics: [{ topic_text: 'Học sinh nên được học lập trình từ tiểu học.', count: 2 }],
  ai_usage: { calls: 3, cost_usd: 0.0042 },
};

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/admin/debate/sessions']}>
        <AdminDebateSessionsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function setupMocks() {
  const retryMutate = vi.fn().mockResolvedValue(SESSION_FAILED);
  const bulkRetryMutate = vi.fn().mockResolvedValue({
    message: 'ok',
    data: { retried: ['sess-failed'], skipped: [], retried_count: 1, skipped_count: 0 },
  });
  const downloadMock = vi.fn().mockResolvedValue('phien-phan-bien-2026-12-28.csv');

  vi.mocked(adminDebateApi.useAdminDebateSessions).mockReturnValue({
    data: {
      data: [SESSION_COMPLETED, SESSION_FAILED],
      meta: { current_page: 1, last_page: 1, per_page: 15, total: 2 },
    },
    isLoading: false,
    isError: false,
  } as unknown as ReturnType<typeof adminDebateApi.useAdminDebateSessions>);
  vi.mocked(adminDebateApi.useAdminDebateSessionStats).mockReturnValue({
    data: STATS,
    isLoading: false,
    isError: false,
  } as unknown as ReturnType<typeof adminDebateApi.useAdminDebateSessionStats>);
  vi.mocked(adminDebateApi.useAdminDebateSession).mockReturnValue({
    data: SESSION_DETAIL,
    isLoading: false,
    isError: false,
  } as unknown as ReturnType<typeof adminDebateApi.useAdminDebateSession>);
  vi.mocked(adminDebateApi.useRetryAdminDebateSession).mockReturnValue({
    mutateAsync: retryMutate,
    isPending: false,
  } as unknown as ReturnType<typeof adminDebateApi.useRetryAdminDebateSession>);
  vi.mocked(adminDebateApi.useBulkRetryAdminDebateSessions).mockReturnValue({
    mutateAsync: bulkRetryMutate,
    isPending: false,
  } as unknown as ReturnType<typeof adminDebateApi.useBulkRetryAdminDebateSessions>);
  vi.mocked(adminDebateApi.downloadAdminDebateSessionsCsv).mockImplementation(downloadMock);

  return { retryMutate, bulkRetryMutate, downloadMock };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('AdminDebateSessionsPage', () => {
  it('renders stats and session rows with filters', () => {
    setupMocks();
    renderPage();

    expect(screen.getByText('Phiên phản biện')).toBeTruthy();
    expect(screen.getByText(/50%/)).toBeTruthy();
    expect(screen.getByText('70')).toBeTruthy();
    expect(screen.getAllByText('Phiên lỗi').length).toBeGreaterThan(0);
    expect(screen.getByText(/50 XP/)).toBeTruthy();
    expect(screen.getAllByText('Trần Minh Anh').length).toBeGreaterThan(0);
    expect(screen.getByText('Chủ đề lỗi chấm điểm.')).toBeTruthy();
    expect(screen.getByLabelText('Tìm kiếm phiên phản biện')).toBeTruthy();
    expect(screen.getByLabelText('Lọc trạng thái phiên')).toBeTruthy();
  });

  it('opens session details with transcript, model latency, retry, bulk retry, and export', async () => {
    const { retryMutate, bulkRetryMutate, downloadMock } = setupMocks();
    renderPage();

    fireEvent.click(
      screen.getByRole('button', { name: 'Xem chi tiết phiên của Trần Minh Anh' }),
    );

    expect(screen.getByText('Chi tiết phiên phản biện')).toBeTruthy();
    expect(screen.getByText('Bản ghi hội thoại')).toBeTruthy();
    expect(screen.getAllByText(/gemini-3\.1-flash-lite/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Độ trễ: 1200ms/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Đóng' }));

    fireEvent.click(screen.getByRole('button', { name: /^Chấm lại$/ }));
    await waitFor(() => expect(retryMutate).toHaveBeenCalledWith('sess-failed'));

    fireEvent.click(
      screen.getByRole('button', { name: /Chấm lại phiên lỗi trên trang \(1\)/i }),
    );
    await waitFor(() => expect(bulkRetryMutate).toHaveBeenCalledWith(['sess-failed']));

    fireEvent.click(screen.getByRole('button', { name: /Xuất CSV/i }));
    await waitFor(() => {
      expect(downloadMock).toHaveBeenCalledWith(
        expect.objectContaining({ page: undefined, per_page: undefined }),
      );
    });
  });
});
