import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdminShell, adminNavItems } from './AdminShell';

const mockLogoutMutate = vi.fn();
vi.mock('@/features/auth/api/auth', () => ({
  useMe: () => ({ data: { name: 'Admin Master', roles: ['admin'] } }),
  useLogout: () => ({ mutate: mockLogoutMutate }),
}));

afterEach(() => {
  cleanup();
  mockLogoutMutate.mockClear();
});

describe('AdminShell', () => {
  it('exports core adminNavItems including Dashboard, Users, Courses, Lessons, Presentations', () => {
    const paths = adminNavItems.flatMap((item) => [
      item.to,
      ...(item.children?.map((c) => c.to) ?? []),
    ]);
    expect(paths).toContain('/admin');
    expect(paths).toContain('/admin/users');
    expect(paths).toContain('/admin/courses');
    expect(paths).toContain('/admin/lessons');
    expect(paths).toContain('/admin/presentations');
    expect(paths).toContain('/admin/debate/topics');
    expect(paths).toContain('/admin/debate/sessions');
    expect(paths).toContain('/admin/ai-usage');
  });

  it('renders collapsible training menu with courses and lessons', () => {
    render(
      <MemoryRouter initialEntries={['/admin/courses']}>
        <AdminShell title="Khóa học">
          <div>Content</div>
        </AdminShell>
      </MemoryRouter>,
    );

    expect(screen.getAllByText('Đào tạo & Giáo trình').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Khóa học').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Bài học').length).toBeGreaterThanOrEqual(1);
  });

  it('renders title, description, action, and user profile', () => {
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminShell
          title="Trang quản trị"
          description="Mô tả hệ thống"
          action={<button type="button">Tạo mới</button>}
        >
          <div>Nội dung trang</div>
        </AdminShell>
      </MemoryRouter>,
    );

    expect(screen.getAllByText('Trang quản trị').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Mô tả hệ thống')).toBeTruthy();
    expect(screen.getByText('Tạo mới')).toBeTruthy();
    expect(screen.getByText('Nội dung trang')).toBeTruthy();
    expect(screen.getAllByText('Admin Master').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('AM').length).toBeGreaterThanOrEqual(1);
  });

  it('handles logout button click', () => {
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminShell title="Test">
          <div>Content</div>
        </AdminShell>
      </MemoryRouter>,
    );

    const logoutBtn = screen.getByRole('button', { name: /đăng xuất/i });
    fireEvent.click(logoutBtn);
    expect(mockLogoutMutate).toHaveBeenCalledTimes(1);
  });

  it('toggles collapsible sidebar on button click', () => {
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminShell title="Test">
          <div>Content</div>
        </AdminShell>
      </MemoryRouter>,
    );

    const collapseBtn = screen.getByRole('button', { name: /thu gọn thanh bên/i });
    fireEvent.click(collapseBtn);
    expect(screen.getByRole('button', { name: /mở rộng thanh bên/i })).toBeTruthy();
  });

  it('renders notification button with dropdown trigger', () => {
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AdminShell title="Test">
          <div>Content</div>
        </AdminShell>
      </MemoryRouter>,
    );

    const notificationBtn = screen.getByRole('button', { name: /thông báo/i });
    expect(notificationBtn).toBeTruthy();
  });
});
