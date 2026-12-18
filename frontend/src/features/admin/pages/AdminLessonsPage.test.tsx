import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AdminLessonsPage } from './AdminLessonsPage';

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

vi.mock('../api/adminCurriculum', () => ({
  useAdminLessons: vi.fn(),
  useAdminCourses: () => ({ data: [] }),
  useCreateLesson: () => ({ mutateAsync: vi.fn() }),
  useUpdateLesson: () => ({ mutateAsync: vi.fn() }),
  useDeleteLesson: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

vi.mock('@/features/auth/api/auth', () => ({
  useMe: () => ({ data: { id: 1, name: 'Admin User', roles: ['admin'] } }),
  useLogout: () => ({ mutate: vi.fn() }),
}));

import { useAdminLessons } from '../api/adminCurriculum';

describe('AdminLessonsPage', () => {
  it('renders lessons table and modernized components', () => {
    vi.mocked(useAdminLessons).mockReturnValue({
      data: {
        data: [
          {
            id: 10,
            title: 'Kỹ năng giao tiếp cơ bản',
            type: 'theory',
            sort_order: 1,
            pass_threshold: 80,
            xp_reward: 50,
            section: {
              id: 1,
              title: 'Phần 1: Nhập môn',
              course_id: 1,
              course: { id: 1, title: 'Giao tiếp hiệu quả' },
            },
          },
        ],
        current_page: 1,
        last_page: 1,
        total: 1,
        per_page: 15,
      },
      isLoading: false,
    } as any);

    render(
      <MemoryRouter>
        <AdminLessonsPage />
      </MemoryRouter>,
    );

    expect(screen.getAllByText('Quản lý bài học').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Tạo bài học mới')).toBeInTheDocument();
    expect(screen.getByText('Kỹ năng giao tiếp cơ bản')).toBeInTheDocument();
    expect(screen.getAllByText('Lý thuyết').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('80%')).toBeInTheDocument();
    expect(screen.getByText('+50 XP')).toBeInTheDocument();
    expect(screen.getByText('#10')).toBeInTheDocument();
  });

  it('renders empty state when there are no lessons', () => {
    vi.mocked(useAdminLessons).mockReturnValue({
      data: {
        data: [],
        current_page: 1,
        last_page: 1,
        total: 0,
        per_page: 15,
      },
      isLoading: false,
    } as any);

    render(
      <MemoryRouter>
        <AdminLessonsPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Không tìm thấy bài học nào')).toBeInTheDocument();
  });
});
