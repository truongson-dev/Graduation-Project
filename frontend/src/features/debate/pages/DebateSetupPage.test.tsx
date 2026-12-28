import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DebateSetupPage } from './DebateSetupPage';
import * as debateApi from '../api/debate';

vi.mock('@/components/layout/StudentPageLayout', () => ({
  StudentPageLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('@/components/layout/PageBackButton', () => ({
  PageBackButton: ({ label }: { label: string }) => <span>{label}</span>,
}));
vi.mock('../api/debate', () => ({
  useDebateConfig: vi.fn(),
  useDebateTopics: vi.fn(),
  useCreateDebateSession: vi.fn(),
}));

const CONFIG = {
  enabled: true,
  input_modes: ['text'],
  languages: ['vi', 'en'],
  timer: {
    text: {
      prep_seconds: 60,
      turn_seconds: { opening: 180, rebuttal: 180, closing: 120 },
      inactivity_cancel_minutes: 30,
    },
    voice: {
      prep_seconds: 30,
      turn_seconds: { opening: 60, rebuttal: 60, closing: 45 },
      inactivity_cancel_minutes: 30,
    },
  },
  xp: {
    completion: 20,
    bonus: 10,
    bonus_threshold: 80,
    daily_max_sessions: 2,
    min_valid_turn_chars: 80,
  },
  limits: {
    min_topic_chars: 10,
    max_topic_chars: 200,
    max_input_chars: 2000,
    max_sessions_per_day: 15,
    max_turns: 6,
  },
  rubric: { max_criterion_score: 25, criteria: [], bands: [] },
  script: [
    { index: 1, phase: 'opening', side: 'pro', duration_seconds: 180 },
    { index: 2, phase: 'opening', side: 'con', duration_seconds: 180 },
    { index: 3, phase: 'rebuttal', side: 'pro', duration_seconds: 180 },
    { index: 4, phase: 'rebuttal', side: 'con', duration_seconds: 180 },
    { index: 5, phase: 'closing', side: 'pro', duration_seconds: 120 },
    { index: 6, phase: 'closing', side: 'con', duration_seconds: 120 },
  ],
  prompt_version: 'debate-v1',
  rubric_version: 'debate-rubric-v1',
};

const TOPICS = {
  data: [
    {
      id: 1,
      title: 'Học sinh nên được học lập trình từ tiểu học.',
      description: 'Rèn tư duy logic sớm.',
      language: 'vi',
      category: 'education',
      difficulty: 'easy',
    },
    {
      id: 2,
      title: 'Thành phố nên cấm xe máy xăng ở trung tâm.',
      description: 'Giảm ô nhiễm không khí.',
      language: 'vi',
      category: 'environment',
      difficulty: 'hard',
    },
  ],
  meta: { current_page: 1, last_page: 1, per_page: 50, total: 2 },
};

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
      <MemoryRouter initialEntries={['/practice/setup/debate']}>
        <Routes>
          <Route path="/practice/setup/debate" element={<DebateSetupPage />} />
          <Route path="/practice/debate/:id" element={<Destination />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('DebateSetupPage', () => {
  it('selects a bank topic and side, then creates a session and navigates to it', async () => {
    const createMutate = vi.fn().mockResolvedValue({ id: 'sess-1' });

    vi.mocked(debateApi.useDebateConfig).mockReturnValue({
      data: CONFIG,
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof debateApi.useDebateConfig>);
    vi.mocked(debateApi.useDebateTopics).mockReturnValue({
      data: TOPICS,
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof debateApi.useDebateTopics>);
    vi.mocked(debateApi.useCreateDebateSession).mockReturnValue({
      mutateAsync: createMutate,
      isPending: false,
    } as unknown as ReturnType<typeof debateApi.useCreateDebateSession>);

    renderPage();

    fireEvent.click(
      screen.getByRole('button', {
        name: /Học sinh nên được học lập trình từ tiểu học/i,
      }),
    );
    fireEvent.click(screen.getByRole('radio', { name: /^Phản đối \(Con\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /Bắt đầu phản biện/i }));

    await waitFor(() => {
      expect(createMutate).toHaveBeenCalledWith({
        language: 'vi',
        side: 'con',
        topic_id: 1,
      });
    });

    expect(await screen.findByTestId('destination')).toHaveProperty(
      'textContent',
      '/practice/debate/sess-1',
    );
  });

  it('validates custom topics locally and shows moderation 503 errors', async () => {
    const createMutate = vi.fn().mockRejectedValue({
      response: {
        status: 503,
        data: {
          message: 'Tạm thời chưa thể kiểm duyệt chủ đề tự nhập, vui lòng chọn chủ đề có sẵn.',
        },
      },
    });

    vi.mocked(debateApi.useDebateConfig).mockReturnValue({
      data: CONFIG,
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof debateApi.useDebateConfig>);
    vi.mocked(debateApi.useDebateTopics).mockReturnValue({
      data: TOPICS,
      isLoading: false,
      isError: false,
    } as unknown as ReturnType<typeof debateApi.useDebateTopics>);
    vi.mocked(debateApi.useCreateDebateSession).mockReturnValue({
      mutateAsync: createMutate,
      isPending: false,
    } as unknown as ReturnType<typeof debateApi.useCreateDebateSession>);

    renderPage();

    fireEvent.click(screen.getByRole('tab', { name: 'Tự nhập' }));
    fireEvent.change(screen.getByLabelText('Chủ đề tự nhập'), {
      target: { value: 'Ngắn' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Bắt đầu phản biện/i }));

    expect(screen.getByRole('alert').textContent).toContain('10');
    expect(createMutate).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText('Chủ đề tự nhập'), {
      target: { value: 'Học sinh nên được nghỉ học vào thứ Bảy.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Bắt đầu phản biện/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain(
        'Tạm thời chưa thể kiểm duyệt chủ đề tự nhập',
      );
    });
    expect(createMutate).toHaveBeenCalledWith({
      language: 'vi',
      side: 'pro',
      topic_text: 'Học sinh nên được nghỉ học vào thứ Bảy.',
    });
  });
});
