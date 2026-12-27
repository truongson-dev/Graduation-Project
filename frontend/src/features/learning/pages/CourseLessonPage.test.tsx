import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TooltipProvider } from '@/components/ui/tooltip';
import { CourseLessonPage } from './CourseLessonPage';
import { CourseRoadmapPage } from './CourseRoadmapPage';
import type { CourseDetail, LessonDetail } from '../types';

const mockCourseData = vi.fn<() => CourseDetail | undefined>();
const mockLessonData = vi.fn<(id?: number) => LessonDetail | undefined>();
const mockAttemptMutate = vi.fn();
const { mockApiPost } = vi.hoisted(() => ({ mockApiPost: vi.fn() }));

vi.mock('@/core/api/client', () => ({
  apiClient: {
    get: vi.fn(),
    post: mockApiPost,
  },
  endpoints: {
    learning: {
      exerciseStart: (id: string | number) => `/learning/lessons/${id}/exercise/start`,
      exerciseAnswer: (id: string | number) => `/learning/lessons/${id}/exercise/answer`,
      exerciseFinish: (id: string | number) => `/learning/lessons/${id}/exercise/finish`,
    },
  },
  getApiError: (error: unknown, fallback: string) => ({
    status: 0,
    message: error instanceof Error ? error.message : fallback,
    fields: {},
  }),
}));

vi.mock('@/features/auth/api/auth', () => ({
  useMe: () => ({
    data: { id: 1, name: 'Học viên Test', email: 'test@example.com', roles: ['student'] },
    isPending: false,
    isError: false,
  }),
  useLogout: () => ({
    mutate: vi.fn(),
    isPending: false,
  }),
}));

vi.mock('../api/useCourse', () => ({
  learningKeys: { all: ['learning'] },
  useCourseQuery: () => ({
    data: mockCourseData(),
    isLoading: false,
  }),
  useSectionQuery: () => ({
    data: undefined,
    isLoading: false,
  }),
}));

vi.mock('../api/useLesson', () => ({
  useLessonQuery: (id?: number) => ({
    data: mockLessonData(id),
    isLoading: false,
    error: null,
  }),
}));

vi.mock('../api/useLessonAttempt', () => ({
  useLessonAttemptMutation: () => ({
    mutate: mockAttemptMutate,
    isPending: false,
  }),
}));

vi.mock('../api/useGamification', () => ({
  useGamificationQuery: () => ({
    data: {
      current_streak: 3,
      longest_streak: 5,
      total_xp: 120,
      xp_multiplier: 1,
      lives_count: 5,
      lives_max: 5,
      tournament_tier: 'Đồng',
    },
  }),
  useStreakQuery: () => ({
    data: {
      current_streak: 3,
      longest_streak: 5,
      completed_today: true,
      this_week: [],
    },
  }),
  syncLivesToGamificationCache: vi.fn(),
}));

function renderPage(initialEntry = '/courses/tu-duy-phan-bien/learn/lesson') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/courses/:slug/learn" element={<CourseRoadmapPage />} />
            <Route path="/courses/:slug/learn/lesson" element={<CourseLessonPage />} />
            <Route path="/courses/:slug" element={<div>Course landing</div>} />
          </Routes>
        </MemoryRouter>
      </TooltipProvider>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.clearAllMocks();
});

describe('CourseLessonPage full-page learning workspace', () => {
  it('renders a full-page empty state with back links when course has no lessons', () => {
    mockCourseData.mockReturnValue({
      id: 1,
      title: 'Khóa học mới',
      slug: 'khoa-hoc-moi',
      sections: [],
      summary: {
        completed_sections: 0,
        total_sections: 0,
        completed_lessons: 0,
        total_lessons: 0,
        percentage: 0,
      },
    });
    mockLessonData.mockReturnValue(undefined);

    renderPage('/courses/khoa-hoc-moi/learn/lesson');

    expect(screen.getByText('Khóa học chưa có bài học nào')).toBeTruthy();
    expect(screen.queryByRole('navigation', { name: 'Điều hướng chính' })).toBeNull();
    expect(screen.getByRole('link', { name: 'Về danh sách khóa học' }).getAttribute('href')).toBe(
      '/courses',
    );
    expect(screen.getByRole('link', { name: 'Quay lại các khóa học' }).getAttribute('href')).toBe(
      '/courses',
    );
  });

  it('opens the next lesson directly in a full-page layout with topbar, sidebar outline, and progress', () => {
    const baseSections = [
      {
        id: 10,
        title: 'Giới thiệu',
        icon: 'flag',
        sort_order: 1,
        lessons_count: 2,
        status: 'current' as const,
        progress: { completed: 1, total: 2 },
        lessons: [
          {
            id: 101,
            title: 'Video 1: Tư duy mở',
            type: 'video' as const,
            sort_order: 1,
            pass_threshold: 0,
            xp_reward: 15,
            status: 'passed' as const,
          },
          {
            id: 102,
            title: 'Video 2: Đặt câu hỏi đúng',
            type: 'video' as const,
            sort_order: 2,
            pass_threshold: 0,
            xp_reward: 20,
            status: 'unlocked' as const,
          },
        ],
      },
    ];

    mockCourseData.mockReturnValue({
      id: 2,
      title: 'Tư duy phản biện',
      slug: 'tu-duy-phan-bien',
      sections: baseSections,
      summary: {
        completed_sections: 0,
        total_sections: 1,
        completed_lessons: 1,
        total_lessons: 2,
        percentage: 50,
      },
    });

    mockLessonData.mockImplementation((id) =>
      id
        ? {
            id,
            title: id === 103 ? 'Video 3: Admin vừa thêm' : 'Video 2: Đặt câu hỏi đúng',
            type: 'video',
            pass_threshold: 0,
            xp_reward: 25,
            section: { id: 10, title: 'Giới thiệu' },
            status: 'unlocked',
            content: {
              url: `/videos/lesson-${id}.mp4`,
              description: 'Nội dung video bài giảng.',
            },
          }
        : undefined,
    );

    const { rerender } = renderPage();

    expect(screen.queryByRole('navigation', { name: 'Điều hướng chính' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Bài 1: Video 1: Tư duy mở' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Bài 2: Video 2: Đặt câu hỏi đúng' })).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Tiến độ hoàn thành khóa học' })).toBeTruthy();
    expect(screen.getAllByText('50%').length).toBeGreaterThan(0);
    expect(
      screen.queryByRole('heading', { level: 1, name: 'Video 2: Đặt câu hỏi đúng' }),
    ).toBeNull();
    expect(screen.getByRole('link', { name: 'Về lộ trình khóa học' }).getAttribute('href')).toBe(
      '/courses/tu-duy-phan-bien/learn',
    );
    expect(screen.getByRole('button', { name: 'Hoàn thành bài học' })).toBeTruthy();
    expect(screen.queryByText('Nội dung video bài giảng.')).toBeNull();
    expect(screen.queryByRole('button', { name: /Chơi game để hoàn thành/i })).toBeNull();

    const initialVideoSource = document.querySelector('video source');
    expect(initialVideoSource?.getAttribute('src')).toBe('/videos/lesson-102.mp4');

    // Simulate admin adding a 3rd video lesson
    mockCourseData.mockReturnValue({
      id: 2,
      title: 'Tư duy phản biện',
      slug: 'tu-duy-phan-bien',
      sections: [
        {
          ...baseSections[0],
          lessons_count: 3,
          progress: { completed: 1, total: 3 },
          lessons: [
            ...baseSections[0].lessons,
            {
              id: 103,
              title: 'Video 3: Admin vừa thêm',
              type: 'video',
              sort_order: 3,
              pass_threshold: 0,
              xp_reward: 25,
              status: 'unlocked',
            },
          ],
        },
      ],
      summary: {
        completed_sections: 0,
        total_sections: 1,
        completed_lessons: 1,
        total_lessons: 3,
        percentage: 33,
      },
    });

    rerender(
      <QueryClientProvider client={new QueryClient()}>
        <TooltipProvider>
          <MemoryRouter initialEntries={['/courses/tu-duy-phan-bien/learn/lesson']}>
            <Routes>
              <Route path="/courses/:slug/learn" element={<CourseRoadmapPage />} />
              <Route path="/courses/:slug/learn/lesson" element={<CourseLessonPage />} />
            </Routes>
          </MemoryRouter>
        </TooltipProvider>
      </QueryClientProvider>,
    );

    const newLessonBtn = screen.getByRole('button', {
      name: 'Bài 3: Video 3: Admin vừa thêm',
    });
    expect(newLessonBtn).toBeTruthy();

    fireEvent.click(newLessonBtn);

    expect(screen.queryByRole('heading', { level: 1, name: 'Video 3: Admin vừa thêm' })).toBeNull();
    const sourceEl = document.querySelector('video source');
    expect(sourceEl?.getAttribute('src')).toBe('/videos/lesson-103.mp4');
  });

  it('opens lesson outline as a mobile drawer and closes it again', () => {
    mockCourseData.mockReturnValue({
      id: 2,
      title: 'Tư duy phản biện',
      slug: 'tu-duy-phan-bien',
      sections: [
        {
          id: 10,
          title: 'Giới thiệu',
          icon: 'flag',
          sort_order: 1,
          lessons_count: 1,
          status: 'current',
          progress: { completed: 0, total: 1 },
          lessons: [
            {
              id: 201,
              title: 'Tư duy phản biện là gì?',
              type: 'video',
              sort_order: 1,
              pass_threshold: 0,
              xp_reward: 15,
              status: 'unlocked',
            },
          ],
        },
      ],
      summary: {
        completed_sections: 0,
        total_sections: 1,
        completed_lessons: 0,
        total_lessons: 1,
        percentage: 0,
      },
    });
    mockLessonData.mockReturnValue({
      id: 201,
      title: 'Tư duy phản biện là gì?',
      type: 'video',
      pass_threshold: 0,
      xp_reward: 15,
      section: { id: 10, title: 'Giới thiệu' },
      status: 'unlocked',
      content: { url: '/videos/intro.mp4' },
    });

    renderPage();

    fireEvent.click(screen.getByRole('button', { name: 'Mở danh sách bài học' }));
    const drawer = screen.getByRole('dialog', { name: 'Danh sách bài học' });
    expect(drawer).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Đóng danh sách bài học' }));
    expect(screen.queryByRole('dialog', { name: 'Danh sách bài học' })).toBeNull();
  });

  it('renders dedicated post-video exercise button in sidebar and launches exercise mode directly', async () => {
    mockCourseData.mockReturnValue({
      id: 2,
      title: 'Tư duy phản biện',
      slug: 'tu-duy-phan-bien',
      sections: [
        {
          id: 10,
          title: 'Giới thiệu',
          icon: 'flag',
          sort_order: 1,
          lessons_count: 1,
          status: 'complete',
          progress: { completed: 1, total: 1 },
          lessons: [
            {
              id: 301,
              title: 'Bài 1 Cô Phi Vân',
              type: 'video',
              sort_order: 1,
              pass_threshold: 0,
              xp_reward: 15,
              status: 'passed',
              exercise_enabled: true,
              review_game_count: 1,
            },
          ],
        },
      ],
      summary: {
        completed_sections: 1,
        total_sections: 1,
        completed_lessons: 1,
        total_lessons: 1,
        percentage: 100,
      },
    });

    mockLessonData.mockReturnValue({
      id: 301,
      title: 'Bài 1 Cô Phi Vân',
      type: 'video',
      pass_threshold: 0,
      xp_reward: 15,
      section: { id: 10, title: 'Giới thiệu' },
      status: 'passed',
      content: {
        url: '/videos/intro.mp4',
        exercise_enabled: true,
        exercisable: true,
        review_game: [
          {
            type: 'choice',
            question: 'Ý chính cô Phi Vân vừa chia sẻ là gì?',
            options: ['Kiểm chứng dữ kiện trước khi kết luận', 'Tin theo cảm tính'],
          },
        ],
      },
    });

    mockApiPost.mockResolvedValueOnce({
      data: {
        data: {
          attempt_id: 501,
          total_questions: 1,
          questions: [
            {
              type: 'choice',
              question: 'Ý chính cô Phi Vân vừa chia sẻ là gì?',
              options: ['Kiểm chứng dữ kiện trước khi kết luận', 'Tin theo cảm tính'],
            },
          ],
          lives_count: 5,
          lives_max: 5,
          lives_refill_at: null,
        },
      },
    });

    renderPage();

    const postVideoExerciseBtn = screen.getByRole('button', {
      name: 'Bài tập Bài 1: Bài 1 Cô Phi Vân',
    });
    expect(postVideoExerciseBtn).toBeTruthy();

    fireEvent.click(postVideoExerciseBtn);

    expect(screen.getByTestId('lesson-exercise')).toBeTruthy();
    await screen.findByText('Bài tập ôn tập');
  });

  it('allows resizing with the drag handle/keyboard and collapsing/expanding the left sidebar', () => {
    mockCourseData.mockReturnValue({
      id: 2,
      title: 'Tư duy phản biện',
      slug: 'tu-duy-phan-bien',
      sections: [
        {
          id: 10,
          title: 'Giới thiệu',
          icon: 'flag',
          sort_order: 1,
          lessons_count: 1,
          status: 'current',
          progress: { completed: 0, total: 1 },
          lessons: [
            {
              id: 201,
              title: 'Tư duy phản biện là gì?',
              type: 'video',
              sort_order: 1,
              pass_threshold: 0,
              xp_reward: 15,
              status: 'unlocked',
            },
          ],
        },
      ],
      summary: {
        completed_sections: 0,
        total_sections: 1,
        completed_lessons: 0,
        total_lessons: 1,
        percentage: 0,
      },
    });
    mockLessonData.mockReturnValue({
      id: 201,
      title: 'Tư duy phản biện là gì?',
      type: 'video',
      pass_threshold: 0,
      xp_reward: 15,
      section: { id: 10, title: 'Giới thiệu' },
      status: 'unlocked',
      content: { url: '/videos/intro.mp4' },
    });

    renderPage();

    const aside = document.getElementById('course-learning-sidebar') as HTMLElement;
    expect(aside.style.width).toBe('320px');

    const separator = screen.getByRole('separator', {
      name: 'Kéo để thay đổi độ rộng danh sách bài học',
    });
    fireEvent.keyDown(separator, { key: 'ArrowRight' });
    expect(aside.style.width).toBe('336px');

    fireEvent.doubleClick(separator);
    expect(aside.style.width).toBe('320px');

    fireEvent.click(screen.getByRole('button', { name: 'Thu gọn thanh bài học' }));
    expect(document.getElementById('course-learning-sidebar')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Mở rộng thanh bài học' }));
    const expandedAside = document.getElementById('course-learning-sidebar') as HTMLElement;
    expect(expandedAside).toBeTruthy();
    expect(expandedAside.style.width).toBe('320px');
  });

  it('locks exercise entry points until the lesson is completed', () => {
    mockCourseData.mockReturnValue({
      id: 2,
      title: 'Tư duy phản biện',
      slug: 'tu-duy-phan-bien',
      sections: [
        {
          id: 10,
          title: 'Giới thiệu',
          icon: 'flag',
          sort_order: 1,
          lessons_count: 1,
          status: 'current',
          progress: { completed: 0, total: 1 },
          lessons: [
            {
              id: 201,
              title: 'Tư duy phản biện là gì?',
              type: 'video',
              sort_order: 1,
              pass_threshold: 0,
              xp_reward: 15,
              status: 'unlocked',
              exercise_enabled: true,
              review_game_count: 1,
            },
          ],
        },
      ],
      summary: {
        completed_sections: 0,
        total_sections: 1,
        completed_lessons: 0,
        total_lessons: 1,
        percentage: 0,
      },
    });

    mockLessonData.mockReturnValue({
      id: 201,
      title: 'Tư duy phản biện là gì?',
      type: 'video',
      pass_threshold: 0,
      xp_reward: 15,
      section: { id: 10, title: 'Giới thiệu' },
      status: 'unlocked',
      content: {
        url: '/videos/intro.mp4',
        exercise_enabled: true,
        exercisable: true,
        review_game: [
          {
            type: 'choice',
            question: 'Bản chất của tư duy phản biện là gì?',
            options: ['Đánh giá khách quan bằng chứng', 'Phản đối mọi người'],
          },
        ],
      },
    });

    renderPage('/courses/tu-duy-phan-bien/learn/lesson?lesson=201&mode=exercise');

    expect(screen.queryByTestId('lesson-exercise')).toBeNull();
    expect(screen.getByRole('button', { name: 'Hoàn thành bài học' })).toBeTruthy();
    expect(screen.getByText('Hoàn thành bài học trước để mở khóa bài tập ôn tập.')).toBeTruthy();

    const mainExerciseButton = screen.getByRole('button', {
      name: 'Làm bài tập',
    }) as HTMLButtonElement;
    expect(mainExerciseButton.disabled).toBe(true);

    const sidebarExerciseButton = screen.getByRole('button', {
      name: 'Bài tập Bài 1: Tư duy phản biện là gì?',
    }) as HTMLButtonElement;
    expect(sidebarExerciseButton.disabled).toBe(true);

    fireEvent.click(mainExerciseButton);
    fireEvent.click(sidebarExerciseButton);

    expect(mockApiPost).not.toHaveBeenCalled();
    expect(screen.queryByTestId('lesson-exercise')).toBeNull();
  });

  it('runs the review exercise after lesson completion without awarding duplicate XP', async () => {
    mockCourseData.mockReturnValue({
      id: 2,
      title: 'Tư duy phản biện',
      slug: 'tu-duy-phan-bien',
      sections: [
        {
          id: 10,
          title: 'Giới thiệu',
          icon: 'flag',
          sort_order: 1,
          lessons_count: 1,
          status: 'complete',
          progress: { completed: 1, total: 1 },
          lessons: [
            {
              id: 201,
              title: 'Tư duy phản biện là gì?',
              type: 'video',
              sort_order: 1,
              pass_threshold: 0,
              xp_reward: 15,
              status: 'passed',
              exercise_enabled: true,
              review_game_count: 1,
            },
          ],
        },
      ],
      summary: {
        completed_sections: 1,
        total_sections: 1,
        completed_lessons: 1,
        total_lessons: 1,
        percentage: 100,
      },
    });

    mockLessonData.mockReturnValue({
      id: 201,
      title: 'Tư duy phản biện là gì?',
      type: 'video',
      pass_threshold: 0,
      xp_reward: 15,
      section: { id: 10, title: 'Giới thiệu' },
      status: 'passed',
      content: {
        url: '/videos/intro.mp4',
        exercise_enabled: true,
        exercisable: true,
        review_game: [
          {
            type: 'choice',
            question: 'Bản chất của tư duy phản biện là gì?',
            options: ['Đánh giá khách quan bằng chứng', 'Phản đối mọi người'],
          },
        ],
      },
    });

    mockApiPost.mockImplementation((url: string) => {
      if (url.endsWith('/exercise/start')) {
        return Promise.resolve({
          data: {
            data: {
              attempt_id: 601,
              total_questions: 1,
              questions: [
                {
                  type: 'choice',
                  question: 'Bản chất của tư duy phản biện là gì?',
                  options: ['Đánh giá khách quan bằng chứng', 'Phản đối mọi người'],
                },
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
              question_index: 0,
              correct: true,
              correct_answer: 0,
              explanation: 'Luôn dựa trên bằng chứng.',
              selected_answer: 0,
              attempt_id: 601,
              answered_count: 1,
              correct_count: 1,
              total_questions: 1,
              attempt_status: 'in_progress',
              is_out_of_lives: false,
              lives_count: 5,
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
              attempt_id: 701,
              exercise_attempt_id: 1,
              score: 100,
              passed: true,
              xp_earned: 0,
              xp_bonus: 0,
              milestone_bonus: 0,
              results: [
                {
                  question_index: 0,
                  correct: true,
                  correct_answer: 0,
                  explanation: 'Luôn dựa trên bằng chứng.',
                },
              ],
              ai_feedback: null,
              next_lesson: null,
              correct_count: 1,
              wrong_count: 0,
              total_questions: 1,
              attempt_status: 'completed',
              lives_count: 5,
              lives_max: 5,
              lives_refill_at: null,
            },
          },
        });
      }
      return Promise.reject(new Error(`Unhandled POST ${url}`));
    });

    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);

    renderPage('/courses/tu-duy-phan-bien/learn/lesson?lesson=201');

    expect(screen.queryByText(/Điểm dừng hỏi nhanh/i)).toBeNull();
    expect(screen.queryByText(/Dừng video/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /Chơi game để hoàn thành/i })).toBeNull();
    expect(screen.getByText('Ôn tập lại')).toBeTruthy();

    // Launch post-lesson review exercise after the lesson is passed
    fireEvent.click(screen.getByRole('button', { name: 'Ôn tập lại' }));
    expect(screen.getByTestId('lesson-exercise')).toBeTruthy();

    await screen.findByText('Bản chất của tư duy phản biện là gì?');
    fireEvent.click(screen.getByRole('button', { name: /Đánh giá khách quan bằng chứng/i }));
    await screen.findByText('Chính xác!');
    fireEvent.click(screen.getByRole('button', { name: /Xem kết quả/i }));
    await screen.findByText('Hoàn thành bài tập!');
    expect(screen.queryByText(/Nhận được \+/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Học tiếp' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Học tiếp' }));
    expect(
      await screen.findByRole('region', { name: 'Lộ trình bài học theo chiều ngang' }),
    ).toBeTruthy();
  });
});
