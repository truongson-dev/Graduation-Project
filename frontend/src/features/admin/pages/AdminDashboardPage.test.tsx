import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AdminDashboardPage } from './AdminDashboardPage';
import type { AdminDashboardData, AdminDashboardDays } from '../api/adminDashboard';

declare global {
  namespace Chai {
    interface Assertion {
      toBeInTheDocument(): Assertion;
    }
  }
}

expect.extend({
  toBeInTheDocument(received) {
    const pass = received !== null && received !== undefined;
    return {
      pass,
      message: () => `expected element ${pass ? 'not ' : ''}to be in document`,
    };
  },
});

const mockUseAdminDashboard = vi.fn<(days?: AdminDashboardDays) => unknown>();

vi.mock('../api/adminDashboard', () => ({
  useAdminDashboard: (days?: AdminDashboardDays) => mockUseAdminDashboard(days),
}));

vi.mock('@/features/auth/api/auth', () => ({
  useMe: () => ({ data: { name: 'Admin Master', roles: ['admin'] } }),
  useLogout: () => ({ mutate: vi.fn() }),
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

function buildFixture(overrides: Partial<AdminDashboardData> = {}): AdminDashboardData {
  return {
    days: 7,
    users: { total: 150, active_today: 45 },
    exercises: { active: 32, total: 32 },
    presentations: { total: 80, completed: 75 },
    ai: {
      average_score: 84.5,
      average_words_per_minute: 130,
      average_fillers: 3,
      average_eye_contact: 80,
      average_posture: 85,
    },
    community: {
      total_posts: 24,
      total_replies: 68,
      posts_today: 4,
      total_likes: 195,
      active_authors: 19,
      top_topics: [
        { slug: 'thuyet-trinh', name: 'Thuyết trình', posts_count: 14, color_token: 'blue' },
        { slug: 'phan-bien', name: 'Phản biện', posts_count: 10, color_token: 'teal' },
      ],
    },
    recent_sessions: [
      {
        id: 'uuid-1',
        student_name: 'Trần Văn Nam',
        title: 'Pitch dự án',
        overall_score: '88/100',
        status: 'completed',
        created_at: '5 phút trước',
      },
    ],
    activity: [{ date: '2026-11-20', sessions: 5, active_users: 12, posts: 3 }],
    ...overrides,
  };
}

describe('AdminDashboardPage', () => {
  it('renders live stats, community metrics, charts, and switches options via 3-dot menus', () => {
    mockUseAdminDashboard.mockReturnValue({
      data: buildFixture(),
      isPending: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Admin Master')).toBeInTheDocument();
    expect(screen.getByText('Trần Văn Nam')).toBeInTheDocument();
    expect(screen.getByText('Pitch dự án')).toBeInTheDocument();
    expect(screen.getByText('32')).toBeInTheDocument();
    expect(screen.getByText('150')).toBeInTheDocument();
    expect(screen.getByText('84.5')).toBeInTheDocument();
    expect(screen.getByText('130 từ/phút')).toBeInTheDocument();

    // Community statistics
    expect(screen.getByText('Thống kê cộng đồng')).toBeInTheDocument();
    expect(screen.getByText('92')).toBeInTheDocument();
    expect(screen.getByText('24')).toBeInTheDocument();
    expect(screen.getByText('68')).toBeInTheDocument();
    expect(screen.getByText('195')).toBeInTheDocument();
    expect(screen.getByText('#Thuyết trình')).toBeInTheDocument();

    expect(mockUseAdminDashboard).toHaveBeenCalledWith(7);

    fireEvent.click(screen.getByRole('button', { name: 'Tùy chọn biểu đồ hệ thống' }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Hoạt động cộng đồng' }));
    expect(
      screen.getByText('Bài viết & thảo luận cộng đồng (7 ngày gần nhất)'),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Tùy chọn biểu đồ hệ thống' }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: '14 ngày' }));
    expect(mockUseAdminDashboard).toHaveBeenCalledWith(14);

    fireEvent.click(screen.getByRole('button', { name: 'Tùy chọn hiển thị tiêu chí AI' }));
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'Chi tiết chỉ số' }));
    expect(screen.getByText('80/100')).toBeInTheDocument();
  });

  it('renders empty states when no sessions, topics, or activity exist', () => {
    mockUseAdminDashboard.mockReturnValue({
      data: buildFixture({
        users: { total: 0, active_today: 0 },
        exercises: { active: 0, total: 0 },
        presentations: { total: 0, completed: 0 },
        ai: {
          average_score: 0,
          average_words_per_minute: 0,
          average_fillers: 0,
          average_eye_contact: 0,
          average_posture: 0,
        },
        community: {
          total_posts: 0,
          total_replies: 0,
          posts_today: 0,
          total_likes: 0,
          active_authors: 0,
          top_topics: [],
        },
        recent_sessions: [],
        activity: [],
      }),
      isPending: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Chưa có phiên thuyết trình nào.')).toBeInTheDocument();
    expect(screen.getByText('Chưa có nhật ký hoạt động.')).toBeInTheDocument();
    expect(screen.getByText('Chưa có dữ liệu chấm điểm AI')).toBeInTheDocument();
    expect(screen.getByText('Chưa có chủ đề cộng đồng nào.')).toBeInTheDocument();
  });

  it('renders error fallback and triggers refetch on retry click', () => {
    const refetch = vi.fn();
    mockUseAdminDashboard.mockReturnValue({
      data: undefined,
      isPending: false,
      isFetching: false,
      isError: true,
      error: new Error('Network error'),
      refetch,
    });

    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Không thể tải bảng điều khiển quản trị')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
