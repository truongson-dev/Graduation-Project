import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DebateSessionPage } from './DebateSessionPage';
import * as debateApi from '../api/debate';
import * as streamHook from '../hooks/useDebateStream';
import type { DebateSession, DebateTurn } from '../types';

vi.mock('@/components/layout/StudentPageLayout', () => ({
  StudentPageLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('../api/debate', () => ({
  debateSessionQueryKey: (id: string) => ['debate', 'sessions', id],
  useDebateSession: vi.fn(),
  useDebateConfig: vi.fn(),
  useStartDebateSession: vi.fn(),
  useSubmitDebateTurn: vi.fn(),
  useSkipDebateTurn: vi.fn(),
  useCancelDebateSession: vi.fn(),
  useRetryDebateSession: vi.fn(),
}));
vi.mock('../hooks/useDebateStream', () => ({
  useDebateStream: vi.fn(),
}));

function makeTurn(overrides: Partial<DebateTurn> = {}): DebateTurn {
  return {
    id: 1,
    turn_index: 1,
    phase: 'opening',
    side: 'pro',
    speaker: 'learner',
    content: null,
    status: 'pending',
    started_at: new Date().toISOString(),
    deadline_at: new Date(Date.now() + 120_000).toISOString(),
    completed_at: null,
    duration_seconds: null,
    was_overtime: false,
    moderation_flags: null,
    model: null,
    latency_ms: null,
    error_message: null,
    remaining_seconds: 120,
    ...overrides,
  };
}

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
    status: 'in_progress',
    current_turn_index: 1,
    current_actor: 'learner',
    prep_ends_at: null,
    prep_remaining_seconds: 0,
    started_at: new Date().toISOString(),
    last_activity_at: new Date().toISOString(),
    judging_started_at: null,
    completed_at: null,
    overall_score: null,
    score_band: null,
    scores: {},
    strengths: null,
    improvements: null,
    actionable_tips: null,
    report: null,
    rubric_version: null,
    prompt_version: null,
    judge_model: null,
    xp_awarded: 0,
    xp_awarded_at: null,
    error_message: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    turns: [makeTurn()],
    ...overrides,
  };
}

function Destination() {
  const location = useLocation();
  return <p data-testid="destination">{location.pathname}</p>;
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/practice/debate/sess-1']}>
        <Routes>
          <Route path="/practice/debate/:id" element={<DebateSessionPage />} />
          <Route path="/practice/debate/:id/review" element={<Destination />} />
          <Route path="/practice/debate/history" element={<Destination />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function mockCommon(session: DebateSession, overrides: Record<string, unknown> = {}) {
  const startMutate = vi.fn().mockResolvedValue(session);
  const submitMutate = vi.fn().mockResolvedValue(session);
  const skipMutate = vi.fn().mockResolvedValue(session);
  const cancelMutate = vi.fn().mockResolvedValue(session);
  const retryMutate = vi.fn().mockResolvedValue(session);
  const stream = vi.fn().mockImplementation(async (_id: string, handlers: { onEvent?: (e: unknown) => void }) => {
    handlers.onEvent?.({ type: 'text_delta', delta: 'AI trả lời.' });
    handlers.onEvent?.({
      type: 'done',
      turn: makeTurn({ turn_index: 2, speaker: 'ai', status: 'completed', content: 'AI trả lời.' }),
      next_actor: 'learner',
      session_status: 'in_progress',
    });
  });
  const stop = vi.fn();

  vi.mocked(debateApi.useDebateSession).mockReturnValue({
    data: session,
    isLoading: false,
    isError: false,
  } as unknown as ReturnType<typeof debateApi.useDebateSession>);
  vi.mocked(debateApi.useDebateConfig).mockReturnValue({
    data: { limits: { max_input_chars: 2000 } },
    isLoading: false,
  } as unknown as ReturnType<typeof debateApi.useDebateConfig>);
  vi.mocked(debateApi.useStartDebateSession).mockReturnValue({
    mutateAsync: startMutate,
    isPending: false,
  } as unknown as ReturnType<typeof debateApi.useStartDebateSession>);
  vi.mocked(debateApi.useSubmitDebateTurn).mockReturnValue({
    mutateAsync: submitMutate,
    isPending: false,
  } as unknown as ReturnType<typeof debateApi.useSubmitDebateTurn>);
  vi.mocked(debateApi.useSkipDebateTurn).mockReturnValue({
    mutateAsync: skipMutate,
    isPending: false,
  } as unknown as ReturnType<typeof debateApi.useSkipDebateTurn>);
  vi.mocked(debateApi.useCancelDebateSession).mockReturnValue({
    mutateAsync: cancelMutate,
    isPending: false,
  } as unknown as ReturnType<typeof debateApi.useCancelDebateSession>);
  vi.mocked(debateApi.useRetryDebateSession).mockReturnValue({
    mutateAsync: retryMutate,
    isPending: false,
  } as unknown as ReturnType<typeof debateApi.useRetryDebateSession>);
  vi.mocked(streamHook.useDebateStream).mockReturnValue({
    stream,
    stop,
    isStreaming: false,
    error: null,
    setError: vi.fn(),
    ...overrides,
  } as unknown as ReturnType<typeof streamHook.useDebateStream>);

  return { startMutate, submitMutate, skipMutate, cancelMutate, retryMutate, stream, stop };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('DebateSessionPage', () => {
  it('shows the prep card and starts immediately without resetting state', async () => {
    const session = makeSession({
      status: 'preparing',
      current_turn_index: 0,
      current_actor: null,
      prep_ends_at: new Date(Date.now() + 60_000).toISOString(),
      prep_remaining_seconds: 60,
      turns: [makeTurn({ remaining_seconds: null, deadline_at: null })],
    });
    const { startMutate } = mockCommon(session);

    renderPage();

    expect(screen.getByText(/Thời gian chuẩn bị/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Bắt đầu ngay/i }));

    await waitFor(() => {
      expect(startMutate).toHaveBeenCalledWith('sess-1');
    });
  });

  it('submits and skips learner turns through composer actions', async () => {
    const session = makeSession();
    const { submitMutate, skipMutate } = mockCommon(session);

    renderPage();

    fireEvent.change(screen.getByLabelText('Nội dung lập luận'), {
      target: { value: 'Lập luận rõ ràng với ví dụ cụ thể.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Gửi lượt' }));

    await waitFor(() => {
      expect(submitMutate).toHaveBeenCalledWith({
        id: 'sess-1',
        content: 'Lập luận rõ ràng với ví dụ cụ thể.',
      });
    });

    fireEvent.click(screen.getByRole('button', { name: 'Bỏ lượt' }));

    await waitFor(() => {
      expect(skipMutate).toHaveBeenCalledWith('sess-1');
    });
  });

  it('shows overtime resume state for an expired learner turn without auto skipping', () => {
    const session = makeSession({
      turns: [
        makeTurn({
          remaining_seconds: 0,
          deadline_at: new Date(Date.now() - 60_000).toISOString(),
        }),
      ],
    });
    mockCommon(session);

    renderPage();

    expect(screen.getByText(/Lượt này đã quá thời gian quy định/i)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Gửi lượt' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    expect(screen.getByText(/Bạn vẫn có thể nộp tiếp lượt này/i)).toBeTruthy();
  });

  it('auto-streams a pending AI turn and shows judging state', async () => {
    const session = makeSession({
      current_turn_index: 2,
      current_actor: 'ai',
      turns: [
        makeTurn({
          id: 1,
          turn_index: 1,
          status: 'completed',
          content: 'Lập luận mở bài của tôi.',
        }),
        makeTurn({
          id: 2,
          turn_index: 2,
          phase: 'opening',
          side: 'con',
          speaker: 'ai',
          status: 'pending',
          remaining_seconds: null,
          deadline_at: null,
        }),
      ],
    });
    const { stream } = mockCommon(session);

    renderPage();

    await waitFor(() => {
      expect(stream).toHaveBeenCalledTimes(1);
    });

    expect(screen.getByText('Lập luận mở bài của tôi.')).toBeTruthy();
  });

  it('shows failed AI turn with retry and lets the learner retry the stream', async () => {
    const session = makeSession({
      current_turn_index: 2,
      current_actor: 'ai',
      turns: [
        makeTurn({ id: 1, turn_index: 1, status: 'completed', content: 'Lập luận mở bài.' }),
        makeTurn({
          id: 2,
          turn_index: 2,
          phase: 'opening',
          side: 'con',
          speaker: 'ai',
          status: 'failed',
          remaining_seconds: null,
          deadline_at: null,
          error_message: 'AI tạm thời không phản hồi.',
        }),
      ],
    });
    const { stream } = mockCommon(session);

    renderPage();

    expect(screen.getByText(/AI đối thủ chưa thể tạo phản hồi cho lượt 2/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));

    await waitFor(() => {
      expect(stream).toHaveBeenCalledTimes(1);
    });
  });

  it('shows judging progress screen while waiting for evaluation', () => {
    const session = makeSession({
      status: 'judging',
      current_turn_index: 6,
      current_actor: 'judging',
    });
    mockCommon(session);

    renderPage();

    expect(screen.getByText(/AI đang phân tích phiên tranh biện/i)).toBeTruthy();
  });

  it('redirects to review after completion', async () => {
    const session = makeSession({ status: 'completed', current_actor: null });
    mockCommon(session);

    renderPage();

    expect(await screen.findByTestId('destination')).toHaveProperty(
      'textContent',
      '/practice/debate/sess-1/review',
    );
  });
});
