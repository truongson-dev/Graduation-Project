import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdminUsersPage } from './AdminUsersPage';

declare global {
  namespace Chai {
    interface Assertion {
      toBeInTheDocument(): Assertion;
      toBeDisabled(): Assertion;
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
  toBeDisabled(received) {
    const pass =
      Boolean((received as HTMLButtonElement)?.disabled) ||
      (received as HTMLElement)?.hasAttribute('data-disabled') ||
      (received as HTMLElement)?.getAttribute('aria-disabled') === 'true';
    return {
      pass,
      message: () => `expected element ${pass ? 'not ' : ''}to be disabled`,
    };
  },
});

afterEach(() => {
  cleanup();
});

vi.mock('../api/adminUsers', () => ({
  useAdminUsers: vi.fn(),
  useAdminUserDetail: vi.fn(() => ({ data: null, isPending: false })),
  useCreateAdminUser: () => ({ mutate: vi.fn() }),
  useUpdateAdminUser: () => ({ mutate: vi.fn() }),
  useUpdateAdminUserStatus: () => ({ mutate: vi.fn() }),
  useResetAdminUserPassword: () => ({ mutate: vi.fn() }),
}));

vi.mock('@/features/auth/api/auth', () => ({
  useMe: () => ({ data: { id: 1, name: 'Admin User', roles: ['admin'] } }),
  useLogout: () => ({ mutate: vi.fn() }),
}));

import { useAdminUsers, useAdminUserDetail } from '../api/adminUsers';

describe('AdminUsersPage', () => {
  it('renders user list and opens edit user modal from options menu', () => {
    vi.mocked(useAdminUsers).mockReturnValue({
      data: {
        data: [
          {
            id: 10,
            name: 'Lê Hoàng Nam',
            email: 'nam@skillbridge.vn',
            roles: ['student'],
            status: 'active',
            created_at: '2026-11-01',
          },
        ],
        meta: { current_page: 1, last_page: 1, total: 1 },
      },
      isPending: false,
    } as any);

    render(
      <MemoryRouter>
        <AdminUsersPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Lê Hoàng Nam')).toBeInTheDocument();
    expect(screen.getByText('nam@skillbridge.vn')).toBeInTheDocument();

    const optionsBtn = screen.getByRole('button', {
      name: /Tùy chọn cho người dùng Lê Hoàng Nam/i,
    });
    fireEvent.click(optionsBtn);

    const editItem = screen.getByRole('menuitem', { name: /Chỉnh sửa thông tin/i });
    fireEvent.click(editItem);

    expect(screen.getByText(/Chỉnh sửa người dùng/i)).toBeInTheDocument();
  });

  it('renders top KPI stat cards with user metrics', () => {
    vi.mocked(useAdminUsers).mockReturnValue({
      data: {
        data: [
          {
            id: 1,
            name: 'Sinh viên 1',
            email: 'sv1@skillbridge.vn',
            roles: ['student'],
            status: 'active',
            email_verified_at: '2026-11-01T00:00:00Z',
            created_at: '2026-11-01',
          },
          {
            id: 2,
            name: 'Sinh viên 2',
            email: 'sv2@skillbridge.vn',
            roles: ['student'],
            status: 'suspended',
            email_verified_at: null,
            created_at: '2026-11-02',
          },
        ],
        meta: { current_page: 1, last_page: 1, total: 2 },
      },
      isPending: false,
    } as any);

    render(
      <MemoryRouter>
        <AdminUsersPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Tổng người dùng')).toBeInTheDocument();
    expect(screen.getByText('Tài khoản chưa xác minh')).toBeInTheDocument();
    expect(screen.getByText('Tài khoản hoạt động')).toBeInTheDocument();
    expect(screen.getByText('Tài khoản bị khóa')).toBeInTheDocument();
    expect(screen.getByText('Xác minh')).toBeInTheDocument();
  });

  it('renders empty state when no users are found', () => {
    vi.mocked(useAdminUsers).mockReturnValue({
      data: {
        data: [],
        meta: { current_page: 1, last_page: 1, total: 0 },
      },
      isPending: false,
    } as any);

    render(
      <MemoryRouter>
        <AdminUsersPage />
      </MemoryRouter>,
    );

    expect(screen.getByText(/Chưa có người dùng phù hợp/i)).toBeInTheDocument();
  });

  it('prevents self-suspension for current logged-in admin', () => {
    vi.mocked(useAdminUsers).mockReturnValue({
      data: {
        data: [
          {
            id: 1, // Current logged-in admin ID
            name: 'Admin User',
            email: 'admin@skillbridge.vn',
            roles: ['admin'],
            status: 'active',
            created_at: '2026-10-01',
          },
        ],
        meta: { current_page: 1, last_page: 1, total: 1 },
      },
      isPending: false,
    } as any);

    render(
      <MemoryRouter>
        <AdminUsersPage />
      </MemoryRouter>,
    );

    const optionsBtn = screen.getByRole('button', { name: /Tùy chọn cho người dùng Admin User/i });
    fireEvent.click(optionsBtn);

    const disabledItem = screen.getByRole('menuitem', {
      name: /Không thể tự khóa/i,
    });
    expect(disabledItem).toBeInTheDocument();
    expect(disabledItem).toBeDisabled();
  });

  it('opens UserDetailDrawer when clicking user details from action menu', () => {
    vi.mocked(useAdminUsers).mockReturnValue({
      data: {
        data: [
          {
            id: 10,
            name: 'Lê Hoàng Nam',
            email: 'nam@skillbridge.vn',
            roles: ['student'],
            status: 'active',
            created_at: '2026-11-01',
          },
        ],
        meta: { current_page: 1, last_page: 1, total: 1 },
      },
      isPending: false,
    } as any);

    vi.mocked(useAdminUserDetail).mockReturnValue({
      data: {
        data: {
          id: 10,
          name: 'Lê Hoàng Nam',
          email: 'nam@skillbridge.vn',
          roles: ['student'],
          status: 'active',
          analytics: {
            total_sessions: 8,
            average_score: 82.5,
            completed_lessons: 14,
            current_streak: 5,
          },
        },
      },
      isPending: false,
    } as any);

    render(
      <MemoryRouter>
        <AdminUsersPage />
      </MemoryRouter>,
    );

    const optionsBtn = screen.getByRole('button', {
      name: /Tùy chọn cho người dùng Lê Hoàng Nam/i,
    });
    fireEvent.click(optionsBtn);

    const viewDetailBtn = screen.getByRole('menuitem', { name: /Xem chi tiết học tập/i });
    fireEvent.click(viewDetailBtn);

    expect(screen.getByText('Thông tin học viên')).toBeInTheDocument();
    expect(screen.getByText('82.5')).toBeInTheDocument();
  });
});
