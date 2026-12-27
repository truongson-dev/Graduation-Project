import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { apiClient } from '@/core/api/client';
import { LessonExercise } from './LessonExercise';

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
      exerciseStart: (id: string | number) => `/learning/lessons/${id}/exercise/start`,
      exerciseAnswer: (id: string | number) => `/learning/lessons/${id}/exercise/answer`,
      exerciseFinish: (id: string | number) => `/learning/lessons/${id}/exercise/finish`,
      gamification: '/learning/gamification',
    },
  },
}));

describe('LessonExercise', () => {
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

  const renderComponent = (props: Partial<React.ComponentProps<typeof LessonExercise>> = {}) =>
    render(
      <QueryClientProvider client={queryClient}>
        <LessonExercise lessonId={1} {...props} />
      </QueryClientProvider>,
    );

  it('deducts a life on a wrong answer and completes the exercise flow', async () => {
    const onCompleted = vi.fn();

    vi.mocked(apiClient.post).mockImplementation((url: string) => {
      if (url.endsWith('/exercise/start')) {
        return Promise.resolve({
          data: {
            data: {
              attempt_id: 77,
              total_questions: 2,
              questions: [
                { type: 'choice', question: '2 + 2 bằng mấy?', options: ['3', '4'] },
                { type: 'true_false', question: 'Bầu trời màu xanh.' },
              ],
              lives_count: 5,
              lives_max: 5,
              lives_refill_at: null,
            },
          },
        });
      }
      if (url.endsWith('/exercise/answer')) {
        return Promise.resolve({
          data: {
            data: {
              attempt_id: 77,
              question_index: 0,
              correct: false,
              correct_answer: 1,
              explanation: '2 + 2 = 4.',
              selected_answer: 0,
              answered_count: 1,
              correct_count: 0,
              total_questions: 2,
              attempt_status: 'in_progress',
              is_out_of_lives: false,
              lives_count: 4,
              lives_max: 5,
              lives_refill_at: null,
            },
          },
        });
      }
      if (url.endsWith('/exercise/finish')) {
        return Promise.resolve({
          data: {
            data: {
              attempt_id: 77,
              exercise_attempt_id: 77,
              score: 0,
              passed: true,
              xp_earned: 20,
              xp_bonus: 0,
              milestone_bonus: 0,
              results: [],
              ai_feedback: null,
              next_lesson: null,
              correct_count: 0,
              wrong_count: 2,
              total_questions: 2,
              attempt_status: 'passed',
              lives_count: 4,
              lives_max: 5,
              lives_refill_at: null,
            },
          },
        });
      }
      return Promise.reject(new Error(`Unhandled POST ${url}`));
    });

    renderComponent({ onCompleted, title: 'Bài 1' });

    await screen.findByText('2 + 2 bằng mấy?');
    expect(screen.getByText(/Câu 1\/2/)).toBeTruthy();
    expect(screen.getByLabelText('5 trên 5 năng lượng')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /3/ }));

    await screen.findByText(/Chưa chính xác/);
    expect(screen.getByText(/Đã trừ 1 năng lượng · Còn 4\/5 năng lượng/)).toBeTruthy();
    expect(screen.getByText('2 + 2 = 4.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Câu tiếp theo/ }));

    expect(await screen.findByText('Bầu trời màu xanh.')).toBeTruthy();
    expect(screen.getByText(/Câu 2\/2/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Đúng ✓/ }));

    await screen.findByText(/Chưa chính xác|Chính xác!/);
    fireEvent.click(screen.getByRole('button', { name: 'Xem kết quả' }));

    expect(await screen.findByText('Hoàn thành bài tập!')).toBeTruthy();
    expect(screen.getByText(/Nhận được \+20 XP/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Hoàn thành bài học/ }));

    expect(onCompleted).toHaveBeenCalledTimes(1);
    expect(onCompleted.mock.calls[0][0].passed).toBe(true);
  });

  it('locks the exercise and shows the refill timer when out of lives', async () => {
    const refillAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

    vi.mocked(apiClient.post).mockImplementation((url: string) => {
      if (url.endsWith('/exercise/start')) {
        return Promise.resolve({
          data: {
            data: {
              attempt_id: 88,
              total_questions: 2,
              questions: [
                { type: 'choice', question: 'Câu 1', options: ['A', 'B'] },
                { type: 'choice', question: 'Câu 2', options: ['C', 'D'] },
              ],
              lives_count: 1,
              lives_max: 5,
              lives_refill_at: refillAt,
            },
          },
        });
      }
      if (url.endsWith('/exercise/answer')) {
        return Promise.resolve({
          data: {
            data: {
              attempt_id: 88,
              question_index: 0,
              correct: false,
              correct_answer: 1,
              explanation: '',
              selected_answer: 0,
              answered_count: 1,
              correct_count: 0,
              total_questions: 2,
              attempt_status: 'out_of_lives',
              is_out_of_lives: true,
              lives_count: 0,
              lives_max: 5,
              lives_refill_at: refillAt,
            },
          },
        });
      }
      return Promise.reject(new Error(`Unhandled POST ${url}`));
    });

    renderComponent();

    await screen.findByText('Câu 1');
    fireEvent.click(screen.getByRole('button', { name: /A/ }));

    const panel = await screen.findByTestId('exercise-out-of-lives');
    expect(panel).toBeTruthy();
    expect(screen.getByText('Bạn đã hết năng lượng')).toBeTruthy();
    expect(screen.getByText(/Năng lượng hồi phục sau/)).toBeTruthy();

    const retry = screen.getByRole('button', { name: /Làm lại bài tập/ });
    expect((retry as HTMLButtonElement).disabled).toBe(true);
  });

  it('shows the out-of-lives panel when starting with zero lives', async () => {
    vi.mocked(apiClient.post).mockRejectedValue({
      response: {
        status: 422,
        data: { message: 'Bạn đã hết năng lượng.', errors: { lives: ['Bạn đã hết năng lượng.'] } },
      },
    });

    renderComponent();

    expect(await screen.findByTestId('exercise-out-of-lives')).toBeTruthy();
    expect(screen.getByText('Bạn đã hết năng lượng')).toBeTruthy();
  });
});
