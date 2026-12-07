import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TooltipProvider } from '@/components/ui/tooltip';
import { LearningPathPage } from './LearningPathPage';
import { CourseCard } from '@/features/landing/components/LandingCourseCard';
import { I18nProvider } from '@/features/landing/i18n';
import type { PublicCourse } from '../api/usePublicCourses';

const mockCourses = vi.fn<() => PublicCourse[]>();

vi.mock('../api/usePublicCourses', () => ({
  usePublicCoursesQuery: () => ({
    data: mockCourses(),
    isLoading: false,
    isError: false,
    error: null,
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

describe('LearningPathPage Coursera-style catalog & LandingCourseCard routing', () => {
  it('renders Coursera-style course cards without top spotlight banner and supports search + status filters', () => {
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

    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <MemoryRouter initialEntries={['/learning-path']}>
            <LearningPathPage />
          </MemoryRouter>
        </TooltipProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByRole('navigation', { name: 'Điều hướng chính' })).toBeTruthy();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Các khóa học hiện có' }),
    ).toBeTruthy();
    expect(screen.getByText('2 khóa học · 31 bài học thực hành kỹ năng mềm')).toBeTruthy();
    expect(screen.queryByLabelText('Khóa học kỹ năng mềm')).toBeNull();

    const startLinks = screen.getAllByRole('link', { name: /Bắt đầu học/i });
    expect(startLinks).toHaveLength(2);
    expect(startLinks[0].getAttribute('href')).toBe('/courses/tu-duy-phan-bien/learn');
    expect(startLinks[1].getAttribute('href')).toBe('/courses/thuyet-trinh-tu-tin/learn');

    const detailLinks = screen.getAllByRole('link', { name: /Xem chi tiết/i });
    expect(detailLinks[0].getAttribute('href')).toBe('/courses/tu-duy-phan-bien');

    // Filter by status tab "Đang mở"
    fireEvent.click(screen.getByRole('tab', { name: /Đang mở/i }));
    expect(screen.getAllByRole('link', { name: /Bắt đầu học/i })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 2, name: 'Tư duy phản biện' })).toBeTruthy();

    // Reset to "Tất cả" and search
    fireEvent.click(screen.getByRole('tab', { name: /Tất cả/i }));
    const searchInput = screen.getByRole('searchbox', { name: 'Tìm khóa học' });
    fireEvent.change(searchInput, { target: { value: 'Thuyết trình' } });

    expect(screen.getAllByRole('link', { name: /Bắt đầu học/i })).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 2, name: 'Thuyết trình tự tin' })).toBeTruthy();

    // Clicking streak badge opens floating streak card with weekly days T2..CN
    fireEvent.click(screen.getByRole('button', { name: 'Chuỗi 3 ngày' }));
    expect(screen.getByText('3 ngày streak')).toBeTruthy();
    expect(
      screen.getByText(
        'Chỉ 3 ngày nữa thôi bạn sẽ đạt kỷ lục streak dài nhất của chính bạn!',
      ),
    ).toBeTruthy();
    expect(screen.getByLabelText('Tiến độ chuỗi học trong tuần')).toBeTruthy();

    // Clicking hearts badge opens floating hearts card
    fireEvent.click(screen.getByRole('button', { name: '5 trên 5 tim' }));
    expect(screen.getByText('Trái tim')).toBeTruthy();
    expect(screen.getByText('Bạn có đầy đủ trái tim')).toBeTruthy();
    expect(screen.getByRole('link', { name: /Luyện tập để hồi phục trái tim/i })).toBeTruthy();
  });

  it('routes Landing CourseCard directly to /courses/:slug/learn (sidebar course page)', () => {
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
    expect(cardLink.getAttribute('href')).toBe('/courses/tu-duy-phan-bien/learn');
  });
});
