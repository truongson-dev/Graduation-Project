import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TooltipProvider } from '@/components/ui/tooltip';
import { CourseDetailPage } from './CourseDetailPage';
import type { PublicCourse } from '@/features/learning/api/usePublicCourses';
import type { LearningPathDetail } from '@/features/learning/types';

const mockPublicCourses = vi.fn<() => PublicCourse[]>();
const mockLearningPath = vi.fn<() => LearningPathDetail | undefined>();

vi.mock('@/features/learning/api/usePublicCourses', () => ({
  usePublicCoursesQuery: () => ({
    data: mockPublicCourses(),
    isLoading: false,
  }),
}));

vi.mock('@/features/learning/api/useLearningPath', () => ({
  useLearningPathQuery: () => ({
    data: mockLearningPath(),
    isLoading: false,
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

function renderCourseDetail(initialPath = '/courses/tu-duy-phan-bien') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <MemoryRouter initialEntries={[initialPath]}>
          <Routes>
            <Route path="/courses/:slug" element={<CourseDetailPage />} />
          </Routes>
        </MemoryRouter>
      </TooltipProvider>
    </QueryClientProvider>,
  );
}

describe('CourseDetailPage', () => {
  it('renders modern course overview, objectives, audience, sticky progress card, and expandable syllabus inside StudentPageLayout', () => {
    mockPublicCourses.mockReturnValue([
      {
        id: 1,
        slug: 'tu-duy-phan-bien',
        title: 'Tư duy phản biện',
        subtitle: 'Phân tích thông tin, đặt câu hỏi và đưa ra quyết định có căn cứ',
        description: 'Khóa học rèn luyện tư duy logic và phản biện qua video thực hành.',
        cover_image_url: '/course-team.png',
        sections_count: 2,
        lessons_count: 3,
        is_active: true,
        level: 'Cơ bản đến nâng cao',
        duration: '6 tuần',
        objectives: JSON.stringify(['Phân biệt dữ kiện và ý kiến', 'Đặt câu hỏi đào sâu vấn đề']),
        audience: JSON.stringify(['Sinh viên đại học', 'Người mới đi làm']),
        sections: [
          { id: 10, title: 'Giới thiệu', subtitle: 'Nền tảng tư duy', lessons_count: 2 },
          { id: 11, title: 'Thực hành', subtitle: 'Ứng dụng tình huống', lessons_count: 1 },
        ],
      },
    ]);

    mockLearningPath.mockReturnValue({
      id: 1,
      title: 'Tư duy phản biện',
      slug: 'tu-duy-phan-bien',
      sections: [
        {
          id: 10,
          title: 'Giới thiệu',
          subtitle: 'Nền tảng tư duy',
          icon: 'flag',
          sort_order: 1,
          lessons_count: 2,
          status: 'current',
          progress: { completed: 1, total: 2 },
          lessons: [
            {
              id: 101,
              title: 'Bài 1: Khái niệm cơ bản',
              type: 'video',
              sort_order: 1,
              pass_threshold: 0,
              xp_reward: 15,
              status: 'passed',
            },
            {
              id: 102,
              title: 'Bài 2: Đặt câu hỏi mở',
              type: 'video',
              sort_order: 2,
              pass_threshold: 0,
              xp_reward: 20,
              status: 'unlocked',
            },
          ],
        },
        {
          id: 11,
          title: 'Thực hành',
          subtitle: 'Ứng dụng tình huống',
          icon: 'build',
          sort_order: 2,
          lessons_count: 1,
          status: 'locked',
          progress: { completed: 0, total: 1 },
          lessons: [
            {
              id: 103,
              title: 'Bài 3: Phân tích tình huống',
              type: 'quiz',
              sort_order: 1,
              pass_threshold: 70,
              xp_reward: 25,
              status: 'locked',
            },
          ],
        },
      ],
      summary: {
        completed_sections: 0,
        total_sections: 2,
        completed_lessons: 1,
        total_lessons: 3,
        percentage: 33,
        next_lesson: {
          id: 102,
          title: 'Bài 2: Đặt câu hỏi mở',
          section: 'Giới thiệu',
        },
      },
    });

    renderCourseDetail();

    // Sidebar & breadcrumb
    expect(screen.getByRole('navigation', { name: 'Điều hướng chính' })).toBeTruthy();
    expect(screen.getByRole('link', { name: /Tất cả khóa học/i }).getAttribute('href')).toBe(
      '/learning-path',
    );

    // Overview, objectives, audience
    expect(screen.getByRole('heading', { level: 1, name: 'Tư duy phản biện' })).toBeTruthy();
    expect(screen.getByText('Phân biệt dữ kiện và ý kiến')).toBeTruthy();
    expect(screen.getByText('Sinh viên đại học')).toBeTruthy();

    // Progress & primary CTA
    expect(screen.getByText('33% (1/3 bài)')).toBeTruthy();
    const continueBtn = screen.getByRole('link', { name: /Tiếp tục học/i });
    expect(continueBtn.getAttribute('href')).toBe('/courses/tu-duy-phan-bien/learn/lesson?lesson=102');

    // First section is expanded by default, second is collapsed
    expect(screen.getByText('1. Bài 1: Khái niệm cơ bản')).toBeTruthy();
    expect(screen.queryByText('1. Bài 3: Phân tích tình huống')).toBeNull();

    // Expand all sections reveals locked lesson in section 2
    fireEvent.click(screen.getByRole('button', { name: 'Mở rộng tất cả' }));
    expect(screen.getByText('1. Bài 3: Phân tích tình huống')).toBeTruthy();
  });
});
