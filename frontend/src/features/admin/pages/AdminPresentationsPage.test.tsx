import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { AdminPresentationsPage } from './AdminPresentationsPage';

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

vi.mock('../api/adminPresentations', () => ({
  useAdminPresentations: vi.fn(),
  useSubmitInstructorFeedback: () => ({ mutate: vi.fn() }),
  useRetryAdminPresentationAi: () => ({ mutate: vi.fn() }),
  useAdminPresentationDetail: vi.fn(),
  getAdminPresentationAudioUrl: vi.fn((id: string) => `/api/v1/admin/presentations/${id}/audio`),
}));

vi.mock('@/features/auth/api/auth', () => ({
  useMe: () => ({ data: { id: 1, name: 'Admin User', roles: ['admin'] } }),
  useLogout: () => ({ mutate: vi.fn() }),
}));

import { useAdminPresentations } from '../api/adminPresentations';

describe('AdminPresentationsPage', () => {
  it('renders presentations table and status badges', () => {
    vi.mocked(useAdminPresentations).mockReturnValue({
      data: {
        data: [
          {
            id: 'uuid-101',
            student: { name: 'Phạm Thu Trang' },
            title: 'Thuyết trình sản phẩm',
            overall_score: 91,
            status: 'completed',
            created_at: '2026-11-19',
          },
        ],
        meta: { current_page: 1, last_page: 1, total: 1 },
      },
      isPending: false,
    } as any);

    render(
      <MemoryRouter>
        <AdminPresentationsPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Phạm Thu Trang')).toBeInTheDocument();
    expect(screen.getByText('Thuyết trình sản phẩm')).toBeInTheDocument();
    expect(screen.getByText('91/100')).toBeInTheDocument();
    expect(screen.getAllByText('Hoàn thành').length).toBeGreaterThanOrEqual(2);
  });

  it('renders empty state when there are no presentations', () => {
    vi.mocked(useAdminPresentations).mockReturnValue({
      data: {
        data: [],
        meta: { current_page: 1, last_page: 1, total: 0 },
      },
      isPending: false,
    } as any);

    render(
      <MemoryRouter>
        <AdminPresentationsPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Không tìm thấy bài thuyết trình nào')).toBeInTheDocument();
  });
});
