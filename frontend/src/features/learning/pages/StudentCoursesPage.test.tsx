import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TooltipProvider } from '@/components/ui/tooltip';
import { apiClient } from '@/core/api/client';
import { StudentCoursesPage } from './StudentCoursesPage';
import { CourseCard } from '@/features/landing/components/LandingCourseCard';
import { I18nProvider } from '@/features/landing/i18n';
import type { PublicCourse } from '../api/usePublicCourses';
import type { StudentDashboardCourseProgress } from '../api/useStudentDashboard';

const mockCourses = vi.fn<() => PublicCourse[]>();
const mockProgress = vi.fn<() => StudentDashboardCourseProgress[]>();

vi.mock('../api/usePublicCourses', () => ({
  usePublicCoursesQuery: () => ({
    data: mockCourses(),
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
}));

vi.mock('../api/useStudentDashboard', () => ({
  useStudentDashboardQuery: () => ({
    data: { courses_progress: mockProgress() },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

vi.mock('../api/useGamification', () => ({
  useGamificationQuery: () => ({
    data: {
      current_streak: 3,
      longest_streak: 6,
      total_xp: 250,
      lives_count: 5,
      lives_max: 5,
      tournament_tier: 'Đồng',
      tournament_rank: 2,
      days_remaining: 4,
    },
  }),
  useStreakQuery: () => ({
    data: {
      current_streak: 3,
      longest_streak: 6,
      completed_today: true,
      this_week: [
        { day: 'T2', date: '2026-12-07', completed: true, xp: 30 },
        { day: 'T3', date: '2026-12-08', completed: false, xp: 0 },
        { day: 'T4', date: '2026-12-09', completed: false, xp: 0 },
        { day: 'T5', date: '2026-12-10', completed: false, xp: 0 },
        { day: 'T6', date: '2026-12-11', completed: false, xp: 0 },
        { day: 'T7', date: '2026-12-12', completed: false, xp: 0 },
        { day: 'CN', date: '2026-12-13', completed: false, xp: 0 },
      ],
    },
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

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('StudentCoursesPage Coursera-style catalog & LandingCourseCard routing', () => {
  it('renders a compact catalog, registers new courses, and preserves progress', async () => {
    mockCourses.mockReturnValue([
      {
        id: 1,
        slug: 'tu-duy-phan-bien',
        title: 'Tư duy phản biện',
        subtitle: 'Kỹ năng tư duy',
        description: 'Rèn luyện cách đặt câu hỏi và phân tích lập luận.',
        cover_image_url: '/course-team.png',
        sections_count: 3,
        lessons_count: 19,
        is_active: true,
        level: 'Cơ bản đến nâng cao',
        duration: '7 tuần',
        audience: 'Sinh viên',
      },
      {
        id: 2,
        slug: 'thuyet-trinh-tu-tin',
        title: 'Thuyết trình tự tin',
        subtitle: 'Kỹ năng giao tiếp',
        description: 'Làm chủ giọng nói và ngôn ngữ cơ thể trước đám đông.',
        cover_image_url: '/course-team.png',
        sections_count: 2,
        lessons_count: 12,
        is_active: false,
        level: 'Thực hành',
        duration: '4 tuần',
        audience: 'Mọi đối tượng',
      },
    ]);

    mockProgress.mockReturnValue([
      {
        id: 1,
        slug: 'tu-duy-phan-bien',
        title: 'Tư duy phản biện',
        completed_sections: 1,
        total_sections: 3,
        completed_lessons: 4,
        total_lessons: 19,
        percentage: 21,
        next_lesson: null,
        sections: [],
      },
      {
        id: 2,
        slug: 'thuyet-trinh-tu-tin',
        title: 'Thuyết trình tự tin',
        completed_sections: 0,
        total_sections: 2,
        completed_lessons: 0,
        total_lessons: 12,
        percentage: 0,
        next_lesson: null,
        sections: [],
      },
    ]);

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <MemoryRouter initialEntries={['/courses']}>
            <StudentCoursesPage />
          </MemoryRouter>
        </TooltipProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByRole('navigation', { name: 'Điều hướng chính' })).toBeTruthy();
    expect(screen.queryByText('Các khóa học hiện có')).toBeNull();
    expect(screen.getByRole('tab', { name: 'Tất cả khóa học' }).getAttribute('aria-selected')).toBe(
      'true',
    );
    expect(screen.queryByText('2 khóa học · 31 bài học thực hành kỹ năng mềm')).toBeNull();
    expect(screen.queryByLabelText('Khóa học kỹ năng mềm')).toBeNull();

    expect(screen.getByRole('link', { name: 'Tiếp tục học' }).getAttribute('href')).toBe(
      '/courses/tu-duy-phan-bien/learn',
    );
    expect(screen.getByRole('button', { name: 'Đăng ký học' })).toBeTruthy();

    const detailLinks = screen.getAllByRole('link', { name: /Xem chi tiết/i });
    expect(detailLinks[0].getAttribute('href')).toBe('/courses/tu-duy-phan-bien');

    expect(screen.queryByRole('tablist', { name: 'Lọc trạng thái khóa học' })).toBeNull();
    expect(screen.queryByRole('searchbox', { name: 'Tìm khóa học' })).toBeNull();
    expect(screen.queryByText('Đang mở')).toBeNull();
    expect(screen.queryByText('Sắp mở')).toBeNull();
    expect(screen.getByRole('heading', { level: 2, name: 'Tư duy phản biện' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 2, name: 'Thuyết trình tự tin' })).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Khóa học của tôi' }));
    expect(
      screen.getByRole('tab', { name: 'Khóa học của tôi' }).getAttribute('aria-selected'),
    ).toBe('true');
    expect(screen.getByRole('heading', { name: 'Tư duy phản biện' })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: 'Thuyết trình tự tin' })).toBeNull();
    expect(
      screen
        .getByRole('progressbar', { name: 'Tiến độ Tư duy phản biện' })
        .getAttribute('aria-valuenow'),
    ).toBe('21');
    expect(screen.getByRole('link', { name: 'Tiếp tục học' }).getAttribute('href')).toBe(
      '/courses/tu-duy-phan-bien/learn',
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Tất cả khóa học' }));
    expect(screen.getByRole('button', { name: 'Đăng ký học' })).toBeTruthy();

    mockProgress.mockReturnValue([]);
    fireEvent.click(screen.getByRole('tab', { name: 'Khóa học của tôi' }));
    expect(screen.getByText('Bạn chưa có khóa học đang học')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Khám phá khóa học' }));
    expect(screen.getByRole('tab', { name: 'Tất cả khóa học' }).getAttribute('aria-selected')).toBe(
      'true',
    );

    const post = vi.spyOn(apiClient, 'post').mockImplementation(async () => {
      mockProgress.mockReturnValue([
        {
          id: 2,
          slug: 'thuyet-trinh-tu-tin',
          title: 'Thuyết trình tự tin',
          is_enrolled: true,
          completed_sections: 0,
          total_sections: 2,
          completed_lessons: 0,
          total_lessons: 12,
          percentage: 0,
          next_lesson: null,
          sections: [],
        },
      ]);
      return { data: { data: { course_id: 2, is_enrolled: true } } };
    });
    const newCourse = screen
      .getByRole('heading', { name: 'Thuyết trình tự tin' })
      .closest('article')!;
    fireEvent.click(newCourse.querySelector('button')!);
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith('/learning/courses/thuyet-trinh-tu-tin/enroll'),
    );
    await waitFor(() => expect(screen.getByRole('link', { name: 'Bắt đầu học' })).toBeTruthy());
    fireEvent.click(screen.getByRole('tab', { name: 'Khóa học của tôi' }));
    expect(screen.getByRole('heading', { name: 'Thuyết trình tự tin' })).toBeTruthy();
    expect(
      screen
        .getByRole('progressbar', { name: 'Tiến độ Thuyết trình tự tin' })
        .getAttribute('aria-valuenow'),
    ).toBe('0');
    post.mockRestore();

    // Clicking streak badge opens floating streak card with weekly days T2..CN
    fireEvent.click(screen.getByRole('button', { name: 'Chuỗi 3 ngày' }));
    expect(screen.getByText('3 ngày streak')).toBeTruthy();
    expect(
      screen.getByText('Chỉ 3 ngày nữa thôi bạn sẽ đạt kỷ lục streak dài nhất của chính bạn!'),
    ).toBeTruthy();
    expect(screen.getByLabelText('Tiến độ chuỗi học trong tuần')).toBeTruthy();

    // Clicking hearts badge opens floating hearts card
    fireEvent.click(screen.getByRole('button', { name: '5 trên 5 năng lượng' }));
    expect(screen.getByText('Năng lượng')).toBeTruthy();
    expect(screen.getByText('Bạn có đầy đủ năng lượng')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Luyện tập để hồi phục năng lượng/i })).toBeTruthy();
  });

  it('routes Landing CourseCard to the public course detail page by default', () => {
    render(
      <I18nProvider>
        <MemoryRouter>
          <CourseCard
            course={{
              id: '1',
              slug: 'tu-duy-phan-bien',
              title: 'Tư duy phản biện',
              description: 'Học tư duy phản biện.',
              thumbnail_url: '/course-team.png',
              moduleCount: 19,
              isOpen: true,
            }}
          />
        </MemoryRouter>
      </I18nProvider>,
    );

    const cardLink = screen.getByRole('link');
    expect(cardLink.getAttribute('href')).toBe('/courses/tu-duy-phan-bien');
  });
});
