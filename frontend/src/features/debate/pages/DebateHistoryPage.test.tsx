import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DebateHistoryPage } from './DebateHistoryPage';
import * as debateApi from '../api/debate';
import type { DebateSession } from '../types';

vi.mock('@/components/layout/StudentPageLayout', () => ({
  StudentPageLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@/components/layout/PageBackButton', () => ({
  PageBackButton: ({ label }: { label: string }) => <span>{label}</span>,
}));
vi.mock('../api/debate', () => ({
  useDebateSessions: vi.fn(),
  useRetryDebateSession: vi.fn(),
  useDeleteDebateSession: vi.fn(),
}));

function makeSession(overrides: Partial<DebateSession> = {}): DebateSession {
  return {
    id: 'sess-1',
    user_id: 1,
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
    started_at: null,
    last_activity_at: null,
    judging_started_at: null,
    completed_at: '2026-12-28T10:30:00Z',
    overall_score: 81,
    score_band: 'strong',
    scores: {},
    strengths: null,
    improvements: null,
    actionable_tips: null,
    report: null,
    rubric_version: null,
    prompt_version: null,
    judge_model: null,
    xp_awarded: 30,
    xp_awarded_at: null,
    error_message: null,
    created_at: '2026-12-28T10:00:00Z',
    updated_at: '2026-12-28T10:30:00Z',
    turns: [],
    ...overrides,
  };
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/practice/debate/history']}>
        <DebateHistoryPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('DebateHistoryPage', () => {
  it('lists sessions with status, score, XP and opens report', () => {
    const sessions = [
      makeSession(),
      makeSession({
        id: 'sess-2',
        topic_text: 'Thành phố nên cấm xe máy xăng ở trung tâm.',
        status: 'failed',
        overall_score: null,
        score_band: null,
        xp_awarded: 0,
        error_message: 'Judge failed',
      }),
    ];

    vi.mocked(debateApi.useDebateSessions).mockReturnValue({
      data: {
        data: sessions,
        meta: { current_page: 1, last_page: 2, per_page: 10, total: 12 },
      },
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof debateApi.useDebateSessions>);
    vi.mocked(debateApi.useRetryDebateSession).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof debateApi.useRetryDebateSession>);
    vi.mocked(debateApi.useDeleteDebateSession).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof debateApi.useDeleteDebateSession>);

    renderPage();

    expect(screen.getByText('Học sinh nên được học lập trình từ tiểu học.')).toBeTruthy();
    expect(screen.getByText('Thành phố nên cấm xe máy xăng ở trung tâm.')).toBeTruthy();
    expect(screen.getAllByText('Hoàn thành').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Chấm điểm thất bại').length).toBeGreaterThan(0);
    expect(screen.getByText(/81\/100/)).toBeTruthy();
    expect(screen.getByText(/\+30 XP/)).toBeTruthy();
    expect(screen.getByRole('link', { name: /Xem báo cáo/i }).getAttribute('href')).toBe(
      '/practice/debate/sess-1/review',
    );
    expect(screen.getByText(/Trang 1\/2/)).toBeTruthy();
  });

  it('retries failed sessions and deletes terminal sessions with confirmation', async () => {
    const retryMutate = vi.fn().mockResolvedValue({});
    const deleteMutate = vi.fn().mockResolvedValue({ message: 'ok' });

    vi.mocked(debateApi.useDebateSessions).mockReturnValue({
      data: {
        data: [
          makeSession({
            id: 'sess-failed',
            topic_text: 'Chủ đề lỗi chấm điểm.',
            status: 'failed',
          }),
        ],
        meta: { current_page: 1, last_page: 1, per_page: 10, total: 1 },
      },
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof debateApi.useDebateSessions>);
    vi.mocked(debateApi.useRetryDebateSession).mockReturnValue({
      mutateAsync: retryMutate,
      isPending: false,
    } as unknown as ReturnType<typeof debateApi.useRetryDebateSession>);
    vi.mocked(debateApi.useDeleteDebateSession).mockReturnValue({
      mutateAsync: deleteMutate,
      isPending: false,
    } as unknown as ReturnType<typeof debateApi.useDeleteDebateSession>);

    renderPage();

    fireEvent.click(screen.getByRole('button', { name: /Chấm lại/i }));
    await waitFor(() => expect(retryMutate).toHaveBeenCalledWith('sess-failed'));

    fireEvent.click(screen.getByRole('button', { name: /Xóa phiên Chủ đề lỗi chấm điểm/i }));
    expect(screen.getByText('Xóa phiên phản biện?')).toBeTruthy();

    const confirmButtons = screen.getAllByRole('button', { name: 'Xóa phiên' });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]);

    await waitFor(() => expect(deleteMutate).toHaveBeenCalledWith('sess-failed'));
  });

  it('shows the empty state with a call to start a new debate', () => {
    vi.mocked(debateApi.useDebateSessions).mockReturnValue({
      data: { data: [], meta: { current_page: 1, last_page: 1, per_page: 10, total: 0 } },
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof debateApi.useDebateSessions>);
    vi.mocked(debateApi.useRetryDebateSession).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof debateApi.useRetryDebateSession>);
    vi.mocked(debateApi.useDeleteDebateSession).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof debateApi.useDeleteDebateSession>);

    renderPage();

    expect(screen.getByText('Chưa có phiên phản biện nào')).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /Bắt đầu ngay/i }).length).toBeGreaterThan(0);
  });
});
