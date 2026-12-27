import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TooltipProvider } from '@/components/ui/tooltip';
import { StudentDashboardPage } from './StudentDashboardPage';
import type { DashboardDays, StudentDashboardData } from '../api/useStudentDashboard';

const mockUseStudentDashboardQuery = vi.fn<(days?: DashboardDays) => unknown>();
const mockMonthlyStreak = vi.fn((month: string) => ({
  data: {
    month,
    completed_days: month === '2026-12' ? 1 : 0,
    days: month === '2026-12' ? [{ date: '2026-12-07', completed: true, xp: 40 }] : [],
  },
  isPending: false,
  isError: false,
  refetch: vi.fn(),
}));

vi.mock('../api/useGamification', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../api/useGamification')>()),
  useMonthlyStreakQuery: (month: string) => mockMonthlyStreak(month),
}));

vi.mock('../api/useStudentDashboard', () => ({
  useStudentDashboardQuery: (days?: DashboardDays) => mockUseStudentDashboardQuery(days),
}));

vi.mock('@/features/auth/api/auth', () => ({
  useMe: () => ({
    data: { id: 1, name: 'Nguyễn Minh Anh', email: 'anh@example.com', roles: ['student'] },
    isPending: false,
    isError: false,
  }),
  useLogout: () => ({
    mutate: vi.fn(),
    isPending: false,
  }),
}));

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function buildDashboardFixture(
  overrides: Partial<StudentDashboardData> = {},
): StudentDashboardData {
  return {
    days: 14,
    overview: {
      total_xp: 480,
      xp_this_week: 120,
      xp_today: 40,
      xp_multiplier: 1.5,
      current_streak: 5,
      longest_streak: 9,
      completed_today: true,
      lives_count: 4,
      lives_max: 5,
      lives_refill_at: null,
      tournament_tier: 'Bạc',
      tournament_rank: 3,
      days_remaining: 2,
      lessons_completed_total: 4,
      lessons_total: 8,
      overall_percentage: 50,
      next_lesson: {
        course_slug: 'tu-duy-phan-bien',
        course_title: 'Tư duy phản biện',
        section_title: 'Bộ kỹ năng tư duy phản biện',
        lesson_id: 12,
        lesson_title: 'Nhận diện thiên kiến nhận thức',
        lesson_type: 'video',
        xp_reward: 25,
      },
    },
    activity_series: [
      {
        date: '2026-12-06',
        label: '06/12',
        xp: 30,
        lessons_completed: 1,
        presentations_count: 0,
        completed: true,
      },
      {
        date: '2026-12-07',
        label: '07/12',
        xp: 40,
        lessons_completed: 1,
        presentations_count: 1,
        completed: true,
      },
    ],
    this_week: [
      { day: 'T2', date: '2026-12-07', completed: true, xp: 40 },
      { day: 'T3', date: '2026-12-08', completed: false, xp: 0 },
      { day: 'T4', date: '2026-12-09', completed: false, xp: 0 },
      { day: 'T5', date: '2026-12-10', completed: false, xp: 0 },
      { day: 'T6', date: '2026-12-11', completed: false, xp: 0 },
      { day: 'T7', date: '2026-12-12', completed: false, xp: 0 },
      { day: 'CN', date: '2026-12-13', completed: false, xp: 0 },
    ],
    courses_progress: [
      {
        id: 1,
        slug: 'tu-duy-phan-bien',
        title: 'Tư duy phản biện',
        completed_sections: 1,
        total_sections: 2,
        completed_lessons: 4,
        total_lessons: 8,
        percentage: 50,
        next_lesson: {
          id: 12,
          title: 'Nhận diện thiên kiến nhận thức',
          section: 'Bộ kỹ năng tư duy phản biện',
        },
        sections: [
          {
            id: 1,
            title: 'Giới thiệu',
            status: 'complete',
            completed: 3,
            total: 3,
            percentage: 100,
            average_best_score: 94,
          },
          {
            id: 2,
            title: 'Bộ kỹ năng tư duy phản biện',
            status: 'current',
            completed: 1,
            total: 5,
            percentage: 20,
            average_best_score: 85,
          },
        ],
      },
    ],
    presentation_analytics: {
      total_sessions: 2,
      completed_sessions: 2,
      practice_duration_minutes: 6,
      average_score: 82,
      latest_score: 88,
      score_delta: 12,
      avg_wpm: 118,
      avg_fillers: 2.5,
      latest_wpm: 126,
      latest_fillers: 1,
      radar: {
        average: {
          eye_contact: 80,
          posture: 86,
          slide_coverage: 80,
          speech_pace_score: 95,
          fluency_score: 80,
        },
        latest: {
          eye_contact: 90,
          posture: 92,
          slide_coverage: 85,
          speech_pace_score: 95,
          fluency_score: 92,
        },
      },
      trend: [
        {
          id: 'sess-1',
          title: 'Bài pitch mở đầu',
          date_label: '05/12',
          created_at: '2026-12-05T10:00:00Z',
          overall_score: 76,
          words_per_minute: 110,
          fillers_count: 4,
          eye_contact_percent: 70,
          posture_score: 80,
        },
        {
          id: 'sess-2',
          title: 'Thuyết trình bảo vệ đồ án',
          date_label: '07/12',
          created_at: '2026-12-07T08:00:00Z',
          overall_score: 88,
          words_per_minute: 126,
          fillers_count: 1,
          eye_contact_percent: 90,
          posture_score: 92,
        },
      ],
      recent_sessions: [
        {
          id: 'sess-2',
          title: 'Thuyết trình bảo vệ đồ án',
          status: 'completed',
          overall_score: 88,
          duration_seconds: 185,
          words_per_minute: 126,
          created_at: '2026-12-07T08:00:00Z',
        },
      ],
      top_improvement_tip: 'Giảm nhịp nói ở phần chuyển slide cuối.',
    },
    daily_goals: [
      {
        id: 'xp_today',
        title: 'Kiếm 30 XP hôm nay',
        current: 30,
        target: 30,
        unit: 'XP',
        completed: true,
      },
      {
        id: 'lesson_today',
        title: 'Hoàn thành 1 bài học hôm nay',
        current: 1,
        target: 1,
        unit: 'bài',
        completed: true,
      },
      {
        id: 'presentation_today',
        title: 'Luyện 1 phiên thuyết trình AI',
        current: 1,
        target: 1,
        unit: 'phiên',
        completed: true,
      },
    ],
    achievements: [
      {
        id: 'starter',
        name: 'Bước chân đầu tiên',
        icon: 'flag',
        unlocked_at: '2026-12-05T10:00:00Z',
      },
      {
        id: 'top_speaker',
        name: 'Diễn giả xuất sắc',
        icon: 'star',
        unlocked_at: '2026-12-07T08:00:00Z',
      },
    ],
    generated_at: '2026-12-07T08:30:00Z',
    today: '2026-12-07',
    ...overrides,
  };
}

function renderDashboard() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <MemoryRouter initialEntries={['/home']}>
          <StudentDashboardPage />
        </MemoryRouter>
      </TooltipProvider>
    </QueryClientProvider>,
  );
}

describe('StudentDashboardPage', () => {
  it('renders KPIs, course progress, streak goals, and the simplified dashboard', () => {
    mockUseStudentDashboardQuery.mockReturnValue({
      data: buildDashboardFixture(),
      isPending: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    renderDashboard();

    expect(
      screen.getByRole('heading', { name: 'Chào Anh, Chúc bạn ngày mới tốt lành!' }),
    ).toBeTruthy();
    expect(screen.getByRole('img', { name: /Sinh viên DNC/ }).getAttribute('src')).toBe(
      '/dashboard-soft-skills.webp',
    );
    expect(screen.getByText('1/7 ngày rèn luyện')).toBeTruthy();
    const calendar = screen.getByLabelText('Chuỗi học tập');
    expect(within(calendar).getByRole('heading', { name: 'Tháng 12 năm 2026' })).toBeTruthy();
    const singleStudyDay = within(calendar).getByLabelText('7/12/2026, đã học, 40 XP');
    expect(singleStudyDay.className).not.toContain('bg-[#ffead8]');
    const missedDay = within(calendar).getByLabelText('6/12/2026, chưa học');
    expect(missedDay.querySelector('svg')).toBeTruthy();
    expect(within(missedDay).getByText('6').className).toContain('text-white');
    expect(
      within(calendar).getByLabelText('8/12/2026, chưa đến ngày').querySelector('svg'),
    ).toBeNull();
    fireEvent.click(within(calendar).getByRole('button', { name: 'Tháng trước' }));
    expect(mockMonthlyStreak).toHaveBeenLastCalledWith('2026-11');
    expect(within(calendar).getByRole('heading', { name: 'Tháng 11 năm 2026' })).toBeTruthy();
    fireEvent.click(within(calendar).getByRole('button', { name: 'Tháng sau' }));
    expect(mockMonthlyStreak).toHaveBeenLastCalledWith('2026-12');

    expect(screen.getByText('50%')).toBeTruthy();
    expect(screen.getByText('82.0')).toBeTruthy();
    expect(screen.getByText('#3')).toBeTruthy();
    expect(screen.queryByText('Tiến độ khóa học')).toBeNull();
    expect(screen.queryByText('Phiên thuyết trình gần đây')).toBeNull();
    expect(screen.queryByText('Thuyết trình bảo vệ đồ án')).toBeNull();
    expect(screen.queryByText('Huy hiệu & Giải đấu')).toBeNull();
    expect(screen.queryByText('Nhịp độ rèn luyện theo ngày')).toBeNull();
    expect(screen.getByText('Kiếm 30 XP hôm nay')).toBeTruthy();
    expect(
      screen
        .getByRole('progressbar', { name: 'Kiếm 30 XP hôm nay' })
        .querySelector('[data-slot="progress-track"]')?.className,
    ).toContain('h-2.5');
    expect(screen.queryByText('Đã mở 2/4 huy hiệu')).toBeNull();
    expect(screen.queryByText('Năng lực 5 trụ cột')).toBeNull();

    expect(screen.getByRole('link', { name: 'Tiếp tục học' }).getAttribute('href')).toBe(
      '/courses/tu-duy-phan-bien/learn/lesson?lesson=12',
    );
  });

  it('opens the correct learning actions and only displays the current day', () => {
    const base = buildDashboardFixture();
    mockUseStudentDashboardQuery.mockReturnValue({
      data: buildDashboardFixture({
        daily_goals: base.daily_goals.map((goal) => ({
          ...goal,
          current: 0,
          completed: false,
        })),
      }),
      isPending: false,
      isFetching: false,
      isError: false,
      refetch: vi.fn(),
    });

    renderDashboard();

    const today = screen.getByRole('group', { name: 'Nhiệm vụ hôm nay' });
    expect(
      within(today).getByRole('link', { name: 'Bắt đầu: Kiếm 30 XP hôm nay' }).getAttribute('href'),
    ).toBe('/courses/tu-duy-phan-bien/learn/lesson?lesson=12');
    expect(
      within(today)
        .getByRole('link', { name: 'Bắt đầu: Hoàn thành 1 bài học hôm nay' })
        .getAttribute('href'),
    ).toBe('/courses/tu-duy-phan-bien/learn/lesson?lesson=12');
    expect(
      within(today)
        .getByRole('link', { name: 'Bắt đầu: Luyện 1 phiên thuyết trình AI' })
        .getAttribute('href'),
    ).toBe('/practice/setup/presentation');
    expect(screen.queryByRole('group', { name: 'Nhiệm vụ ngày 06/12' })).toBeNull();
    expect(within(today).getAllByRole('listitem')).toHaveLength(3);
  });

  it('does not render the removed trend chart controls or achievements section', () => {
    mockUseStudentDashboardQuery.mockReturnValue({
      data: buildDashboardFixture(),
      isPending: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    renderDashboard();

    expect(mockUseStudentDashboardQuery).toHaveBeenCalledWith(14);

    expect(screen.queryByRole('button', { name: 'Tùy chọn hiển thị biểu đồ' })).toBeNull();
    expect(screen.queryByText('Nhịp độ rèn luyện theo ngày')).toBeNull();
    expect(screen.queryByText('Huy hiệu & Giải đấu')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Tùy chọn phạm vi năng lực' })).toBeNull();
  });

  it('renders clear empty states when student has no presentation sessions yet', () => {
    const base = buildDashboardFixture();
    mockUseStudentDashboardQuery.mockReturnValue({
      data: buildDashboardFixture({
        presentation_analytics: {
          ...base.presentation_analytics,
          total_sessions: 0,
          completed_sessions: 0,
          average_score: 0,
          latest_score: null,
          score_delta: null,
          trend: [],
          recent_sessions: [],
          top_improvement_tip: null,
        },
        achievements: [],
      }),
      isPending: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    renderDashboard();

    expect(screen.queryByText('Chưa có bản đồ năng lực')).toBeNull();
    expect(screen.getByText('Chưa có phiên chấm điểm')).toBeTruthy();
    expect(screen.queryByText('Chưa có phiên thuyết trình nào')).toBeNull();
    expect(screen.queryByText('Đã mở 0/4 huy hiệu')).toBeNull();
    expect(screen.queryByText('Bắt đầu phiên đầu tiên')).toBeNull();
  });

  it('renders error fallback and triggers refetch on retry click', () => {
    const refetch = vi.fn();
    mockUseStudentDashboardQuery.mockReturnValue({
      data: undefined,
      isPending: false,
      isFetching: false,
      isError: true,
      error: new Error('Network error'),
      refetch,
    });

    renderDashboard();

    expect(screen.getByText('Không thể tải bảng điều khiển học tập')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
