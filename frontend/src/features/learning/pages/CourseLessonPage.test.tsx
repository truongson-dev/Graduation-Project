import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TooltipProvider } from '@/components/ui/tooltip';
import { CourseLessonPage } from './CourseLessonPage';
import type { LearningPathDetail, LessonDetail } from '../types';

const mockPathData = vi.fn<() => LearningPathDetail | undefined>();
const mockLessonData = vi.fn<(id?: number) => LessonDetail | undefined>();
const mockAttemptMutate = vi.fn();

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

vi.mock('../api/useLearningPath', () => ({
  useLearningPathQuery: () => ({
    data: mockPathData(),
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

function renderPage(initialEntry = '/courses/tu-duy-phan-bien/learn') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <MemoryRouter initialEntries={[initialEntry]}>
          <Routes>
            <Route path="/courses/:slug/learn" element={<CourseLessonPage />} />
            <Route path="/courses/:slug/learn/lesson" element={<CourseLessonPage />} />
          </Routes>
        </MemoryRouter>
      </TooltipProvider>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('CourseLessonPage Horizontal Video Roadmap', () => {
  it('renders empty state instead of mock data when course has no lessons', () => {
    mockPathData.mockReturnValue({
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

    renderPage('/courses/khoa-hoc-moi/learn');

    expect(screen.getByText('Khóa học chưa có bài học nào')).toBeTruthy();
    expect(screen.getByRole('navigation', { name: 'Điều hướng chính' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Quay lại các khóa học' }).getAttribute('href')).toBe(
      '/learning-path',
    );
  });

  it('renders continuous horizontal winding road with dynamic video lessons and updates when admin adds a lesson', () => {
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

    mockPathData.mockReturnValue({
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

    expect(screen.getByRole('button', { name: 'Bài 1: Video 1: Tư duy mở' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Bài 2: Video 2: Đặt câu hỏi đúng' })).toBeTruthy();
    expect(screen.getByRole('progressbar', { name: 'Tiến độ hoàn thành khóa học' })).toBeTruthy();
    expect(screen.getByText('50%')).toBeTruthy();
    expect(screen.queryByRole('button', { name: '1. Giới thiệu' })).toBeNull();
    expect(screen.queryByText(/Hoàn thành \d+\/\d+ bài/)).toBeNull();
    expect(document.querySelectorAll('svg path').length).toBeGreaterThanOrEqual(3);
    expect(document.querySelector('video')).toBeNull();

    // Simulate admin adding a 3rd video lesson
    mockPathData.mockReturnValue({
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
          <MemoryRouter initialEntries={['/courses/tu-duy-phan-bien/learn']}>
            <Routes>
              <Route path="/courses/:slug/learn" element={<CourseLessonPage />} />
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
    expect(screen.getByTestId('summary-trophy-icon')).toBeTruthy();

    fireEvent.click(newLessonBtn);

    expect(screen.getByRole('heading', { name: 'Video 3: Admin vừa thêm' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Quay lại lộ trình' })).toBeTruthy();
    expect(screen.queryByLabelText('Lộ trình bài học theo chiều ngang')).toBeNull();
    const sourceEl = document.querySelector('video source');
    expect(sourceEl?.getAttribute('src')).toBe('/videos/lesson-103.mp4');
  });

  it('renders dedicated post-video Game button on roadmap after video lesson and launches game mode directly', () => {
    mockPathData.mockReturnValue({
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
              has_checkpoints: true,
              checkpoints_count: 1,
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
        checkpoints: [
          {
            time_percent: 35,
            question: 'Ý chính cô Phi Vân vừa chia sẻ là gì?',
            options: ['Kiểm chứng dữ kiện trước khi kết luận', 'Tin theo cảm tính'],
            correct: 0,
            explanation: 'Luôn kiểm chứng thông tin.',
          },
        ],
      },
    });

    renderPage('/courses/tu-duy-phan-bien/learn');

    const postVideoGameBtn = screen.getByRole('button', {
      name: 'Game ôn tập Bài 1: Bài 1 Cô Phi Vân',
    });
    expect(postVideoGameBtn).toBeTruthy();

    fireEvent.click(postVideoGameBtn);

    expect(screen.getByTestId('video-review-game')).toBeTruthy();
    expect(screen.getByText(/GAME ÔN TẬP BÀI 1/i)).toBeTruthy();
  });

  it('supports in-video pause checkpoint quiz and post-video review mini-game', () => {
    mockPathData.mockReturnValue({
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
      content: {
        url: '/videos/intro.mp4',
        checkpoints: [
          {
            time_percent: 35,
            question: 'Bản chất của tư duy phản biện là gì?',
            options: ['Đánh giá khách quan bằng chứng', 'Phản đối mọi người'],
            correct: 0,
            explanation: 'Luôn dựa trên bằng chứng.',
          },
        ],
      },
    });

    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);

    renderPage('/courses/tu-duy-phan-bien/learn/lesson?lesson=201');

    // Click checkpoint chip to trigger pause-quiz overlay
    fireEvent.click(screen.getByRole('button', { name: /Mốc 1/i }));
    expect(screen.getByTestId('video-checkpoint-overlay')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Đánh giá khách quan bằng chứng/i }));
    expect(screen.getByText(/Chính xác!/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Tiếp tục xem video/i }));
    expect(screen.queryByTestId('video-checkpoint-overlay')).toBeNull();

    // Launch post-video Knowledge Review Mini-Game
    fireEvent.click(screen.getByRole('button', { name: /Game ôn tập/i }));
    expect(screen.getByTestId('video-review-game')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Đánh giá khách quan bằng chứng/i }));
    fireEvent.click(screen.getByRole('button', { name: /Xem kết quả/i }));
    expect(screen.getByText('Hoàn thành thử thách ôn tập!')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Hoàn thành & Về lộ trình/i }));
    expect(mockAttemptMutate).toHaveBeenCalledWith({ completed: true }, expect.any(Object));
  });
});
