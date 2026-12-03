import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AdminDashboardPage } from './AdminDashboardPage';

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

vi.mock('../api/adminDashboard', () => ({
  useAdminDashboard: vi.fn(),
}));

vi.mock('@/features/auth/api/auth', () => ({
  useMe: () => ({ data: { name: 'Admin Master', roles: ['admin'] } }),
  useLogout: () => ({ mutate: vi.fn() }),
}));

import { useAdminDashboard } from '../api/adminDashboard';

describe('AdminDashboardPage', () => {
  it('renders live stats and recent sessions from API', () => {
    vi.mocked(useAdminDashboard).mockReturnValue({
      data: {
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
        pending_feedback: 5,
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
        activity: [{ date: '2026-11-20', sessions: 5, active_users: 12 }],
      },
      isPending: false,
      isError: false,
    } as any);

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
  });

  it('renders empty recent sessions when none exist', () => {
    vi.mocked(useAdminDashboard).mockReturnValue({
      data: {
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
        pending_feedback: 0,
        recent_sessions: [],
        activity: [],
      },
      isPending: false,
      isError: false,
    } as any);

    render(
      <MemoryRouter>
        <AdminDashboardPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Chưa có phiên thuyết trình nào.')).toBeInTheDocument();
    expect(screen.getByText('Chưa có nhật ký hoạt động.')).toBeInTheDocument();
  });
});
