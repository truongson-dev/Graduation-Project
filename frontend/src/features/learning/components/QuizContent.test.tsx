import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { apiClient } from '@/core/api/client';
import { QuizContent } from './QuizContent';

vi.mock('@/core/api/client', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
  getApiError: (error: unknown, fallback: string) => {
    const response = (error as { response?: { status?: number; data?: Record<string, unknown> } })
      ?.response;
    const data = response?.data;
    const message = typeof data?.message === 'string' ? data.message : fallback;
    const errors = (data?.errors ?? {}) as Record<string, string[]>;
    return {
      status: response?.status ?? 0,
      message,
      fields: errors,
    };
  },
  endpoints: {
    learning: {
      checkAnswer: (id: string | number) => `/learning/lessons/${id}/check-answer`,
      gamification: '/learning/gamification',
    },
  },
}));

const questions = [
  { text: 'Câu một', options: ['Đúng', 'Sai'], explanation: 'Giải thích 1' },
  { text: 'Câu hai', options: ['Sai', 'Đúng'], explanation: 'Giải thích 2' },
];

describe('QuizContent', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });

    vi.mocked(apiClient.get).mockResolvedValue({
      data: {
        data: {
          total_xp: 100,
          current_streak: 1,
          lives_count: 5,
          lives_max: 5,
          lives_refill_at: null,
        },
      },
    });
  });

  afterEach(() => {
    cleanup();
  });

  const renderComponent = (
    onSubmit = vi.fn(),
    props: Partial<React.ComponentProps<typeof QuizContent>> = {},
  ) =>
    render(
      <QueryClientProvider client={queryClient}>
        <QuizContent questions={questions} onSubmit={onSubmit} lessonId={1} {...props} />
      </QueryClientProvider>,
    );

  it('checks each answer, deducts one life on a wrong answer, and submits with session id', async () => {
    const onSubmit = vi.fn();

    vi.mocked(apiClient.post)
      .mockResolvedValueOnce({
        data: {
          data: {
            correct: false,
            correct_answer: 0,
            selected_answer: 1,
            explanation: 'Giải thích 1',
            lives_count: 4,
            lives_max: 5,
            lives_refill_at: null,
            is_out_of_lives: false,
          },
        },
      })
      .mockResolvedValueOnce({
        data: {
          data: {
            correct: true,
            correct_answer: 1,
            selected_answer: 1,
            explanation: 'Giải thích 2',
            lives_count: 4,
            lives_max: 5,
            lives_refill_at: null,
            is_out_of_lives: false,
          },
        },
      });

    renderComponent(onSubmit);

    expect(screen.getByText('Câu một')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /B\s*Sai/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra đáp án' }));

    expect(await screen.findByText('Chưa đúng')).toBeTruthy();
    expect(screen.getByText(/Đáp án đúng: A/)).toBeTruthy();
    expect(screen.getByText(/Đã trừ 1 năng lượng · Còn 4\/5 năng lượng/)).toBeTruthy();
    expect(screen.getByText('Giải thích 1')).toBeTruthy();

    expect(vi.mocked(apiClient.post).mock.calls[0][0]).toBe(
      '/learning/lessons/1/check-answer',
    );
    expect(vi.mocked(apiClient.post).mock.calls[0][1]).toMatchObject({
      question_index: 0,
      answer: 1,
    });
    const firstSessionId = (vi.mocked(apiClient.post).mock.calls[0][1] as { session_id: string })
      .session_id;
    expect(typeof firstSessionId).toBe('string');
    expect(firstSessionId.length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: 'Câu tiếp theo' }));
    expect(await screen.findByText('Câu hai')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /B\s*Đúng/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra đáp án' }));

    expect(await screen.findByText('Chính xác!')).toBeTruthy();
    expect(vi.mocked(apiClient.post).mock.calls[1][1]).toMatchObject({
      question_index: 1,
      answer: 1,
      session_id: firstSessionId,
    });

    fireEvent.click(screen.getByRole('button', { name: /Nộp bài trắc nghiệm/ }));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith([1, 1], firstSessionId);
  });

  it('locks the quiz mid-way when lives reach zero', async () => {
    const refillAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    vi.mocked(apiClient.post).mockResolvedValue({
      data: {
        data: {
          correct: false,
          correct_answer: 0,
          selected_answer: 1,
          explanation: 'Giải thích 1',
          lives_count: 0,
          lives_max: 5,
          lives_refill_at: refillAt,
          is_out_of_lives: true,
        },
      },
    });

    renderComponent();

    fireEvent.click(screen.getByRole('button', { name: /B\s*Sai/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra đáp án' }));

    expect(await screen.findByTestId('quiz-out-of-lives')).toBeTruthy();
    expect(screen.getByText('Bạn đã hết năng lượng')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Nộp bài trắc nghiệm/ })).toBeNull();
  });

  it('still allows submitting when the final answer uses the last life', async () => {
    const onSubmit = vi.fn();
    const singleQuestion = [questions[0]];

    vi.mocked(apiClient.post).mockResolvedValue({
      data: {
        data: {
          correct: false,
          correct_answer: 0,
          selected_answer: 1,
          explanation: 'Giải thích 1',
          lives_count: 0,
          lives_max: 5,
          lives_refill_at: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
          is_out_of_lives: true,
        },
      },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <QuizContent questions={singleQuestion} onSubmit={onSubmit} lessonId={1} />
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: /B\s*Sai/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Kiểm tra đáp án' }));

    expect(await screen.findByText(/vẫn có thể nộp bài/)).toBeTruthy();
    expect(screen.queryByTestId('quiz-out-of-lives')).toBeNull();

    const submit = screen.getByRole('button', { name: /Nộp bài trắc nghiệm/ });
    expect((submit as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(submit);

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0][0]).toEqual([1]);
  });
});
