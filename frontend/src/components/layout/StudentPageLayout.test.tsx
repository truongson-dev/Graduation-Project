import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import * as authLib from '@/features/auth/api/auth';
import { TooltipProvider } from '../ui/tooltip';
import { StudentPageLayout } from './StudentPageLayout';

function renderLayout(
  initialCollapsed = false,
  {
    active = '/home',
    initialEntries = ['/home'],
  }: { active?: string; initialEntries?: string[] } = {},
) {
  if (initialCollapsed) {
    window.localStorage.setItem('softskill_sidebar_collapsed', 'true');
  } else {
    window.localStorage.removeItem('softskill_sidebar_collapsed');
  }

  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <StudentPageLayout active={active}>
            <div>Nội dung trang test</div>
          </StudentPageLayout>
        </MemoryRouter>
      </TooltipProvider>
    </QueryClientProvider>,
  );
}

describe('StudentPageLayout', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('renders navigation items and content in expanded mode', () => {
    const { container } = renderLayout(false);
    const aside = container.querySelector('aside')!;

    expect(screen.getByText('Nội dung trang test')).toBeTruthy();
    expect(within(aside).getByText('Trang chủ')).toBeTruthy();
    expect(within(aside).getByText('Khóa học')).toBeTruthy();
    expect(within(aside).getByText('Luyện tập với AI')).toBeTruthy();
    expect(within(aside).getByText('Thành tích')).toBeTruthy();
    expect(within(aside).getByText('Cộng đồng')).toBeTruthy();
  });

  it('renders sidebar with collapsed state and tooltip structure when collapsed', () => {
    const { container } = renderLayout(true);

    const aside = container.querySelector('aside');
    expect(aside).toBeTruthy();
    expect(aside?.parentElement?.className).toContain('[--student-sidebar-width:64px]');

    // Navigation links are rendered as tooltip triggers
    const nav = screen.getByRole('navigation', { name: /Điều hướng chính/i });
    expect(nav).toBeTruthy();
    expect(nav.getAttribute('data-collapsed')).toBe('true');

    const expandBtn = within(aside!).getByRole('button', { name: 'Mở rộng thanh bên' });
    expect(expandBtn.getAttribute('data-slot')).toBe('tooltip-trigger');
    expect(expandBtn.querySelector('img')).toBeTruthy();
    expect(expandBtn.querySelector('.lucide-panel-left-open')).toBeTruthy();
    expect(nav.contains(expandBtn)).toBe(false);
    const home = within(nav).getByRole('link', { name: 'Trang chủ' });
    expect(home.getAttribute('href')).toBe('/home');
    expect(home.className).toContain('bg-white');
    expect(within(nav).getByRole('link', { name: 'Khóa học' }).className).toContain('text-white');

    // User avatar trigger is present in collapsed footer
    const userMenuBtn = within(aside!).getByRole('button', { name: 'Menu tài khoản' });
    expect(userMenuBtn).toBeTruthy();
  });

  it('opens the collapsed sidebar from the logo and persists the preference', () => {
    const { container } = renderLayout(false);
    const aside = container.querySelector('aside')!;
    expect(aside.parentElement?.className).toContain('[--student-sidebar-width:244px]');

    const collapseBtn = within(aside).getByRole('button', { name: 'Thu gọn thanh bên' });
    expect(collapseBtn.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(collapseBtn);

    expect(aside.parentElement?.className).toContain('[--student-sidebar-width:64px]');
    expect(window.localStorage.getItem('softskill_sidebar_collapsed')).toBe('true');
    expect(within(aside).queryByRole('link', { name: 'SoftSkill AI - Trang chủ' })).toBeNull();
    expect(aside.className).toContain('bg-transparent');

    const expandBtn = within(aside).getByRole('button', { name: 'Mở rộng thanh bên' });
    expect(
      within(aside).getByRole('navigation', { name: 'Điều hướng chính' }).contains(expandBtn),
    ).toBe(false);
    expect(expandBtn.getAttribute('aria-expanded')).toBe('false');
    expect(expandBtn.className).not.toContain('opacity-0');
    expect(expandBtn.className).not.toContain('pointer-events-none');

    fireEvent.click(expandBtn);
    expect(aside.parentElement?.className).toContain('[--student-sidebar-width:244px]');
    expect(window.localStorage.getItem('softskill_sidebar_collapsed')).toBe('false');
    expect(
      within(aside)
        .getByRole('navigation', { name: 'Điều hướng chính' })
        .getAttribute('data-collapsed'),
    ).toBeNull();
    expect(within(aside).getByRole('link', { name: 'SoftSkill AI - Trang chủ' })).toBeTruthy();
  });

  it('renders sidebar user menu trigger and opens dropdown with user options', async () => {
    const { container } = renderLayout(false);

    const aside = container.querySelector('aside')!;
    const userMenuBtn = within(aside).getByRole('button', { name: 'Menu tài khoản' });
    expect(userMenuBtn).toBeTruthy();
    expect(userMenuBtn.textContent).toContain('Học viên');

    // Click to open user menu dropdown
    fireEvent.click(userMenuBtn);

    expect(await screen.findByText('Nâng cấp Pro')).toBeTruthy();
    expect(screen.getByText('Tài khoản')).toBeTruthy();
    expect(screen.queryByText('Gói học & Thanh toán')).toBeNull();
    expect(screen.queryByRole('separator')).toBeNull();
    expect(screen.getByText('Thông báo')).toBeTruthy();
    expect(screen.getByText('Đăng xuất')).toBeTruthy();
  });

  it('renders single admin menu item without duplication when user has admin role', async () => {
    vi.spyOn(authLib, 'useMe').mockReturnValue({
      data: {
        id: 1,
        name: 'Võ Hoàng Nam',
        email: 'vohoangnam2006.vn@gmail.com',
        roles: ['admin'],
      },
      isLoading: false,
      isPending: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as ReturnType<typeof authLib.useMe>);

    const { container } = renderLayout(false);

    const aside = container.querySelector('aside')!;
    const userMenuBtn = within(aside).getByRole('button', { name: 'Menu tài khoản' });
    expect(userMenuBtn).toBeTruthy();

    fireEvent.click(userMenuBtn);

    const adminItems = await screen.findAllByText('Trang quản trị (Admin)');
    expect(adminItems).toHaveLength(1);
  });

  it('renders the header user menu trigger for the authenticated student', () => {
    const { container } = renderLayout(false);

    const header = container.querySelector('header')!;
    expect(header).toBeTruthy();
    expect(within(header).getByRole('button', { name: 'Menu tài khoản' })).toBeTruthy();
  });

  it('renders mobile navigation drawer with synchronized user profile menu', async () => {
    renderLayout(false);

    // Open mobile sidebar drawer
    const mobileTrigger = screen.getByRole('button', { name: 'Mở điều hướng' });
    fireEvent.click(mobileTrigger);

    // Inside the mobile drawer, the close button and user menu button are present
    const closeBtn = screen.getByRole('button', { name: 'Thu gọn thanh bên' });
    expect(closeBtn).toBeTruthy();

    const mobileUserMenuBtn = screen.getByRole('button', { name: 'Menu tài khoản' });
    expect(mobileUserMenuBtn).toBeTruthy();
    expect(mobileUserMenuBtn.textContent).toContain('Học viên');

    // Click mobile user menu to open dropdown
    fireEvent.click(mobileUserMenuBtn);

    expect(await screen.findByText('Nâng cấp Pro')).toBeTruthy();
    expect(screen.getByText('Tài khoản')).toBeTruthy();
    expect(screen.queryByText('Gói học & Thanh toán')).toBeNull();
    expect(screen.queryByRole('separator')).toBeNull();
    expect(screen.getByText('Thông báo')).toBeTruthy();
    expect(screen.getByText('Đăng xuất')).toBeTruthy();
  });

  it('uses a direct community link and omits the former submenu', () => {
    const { container } = renderLayout(false, {
      active: '/community',
      initialEntries: ['/community?tab=saved'],
    });
    const aside = container.querySelector('aside')!;
    const link = within(aside).getByRole('link', { name: 'Cộng đồng' });
    expect(link.getAttribute('href')).toBe('/community');
    expect(link.getAttribute('aria-current')).toBe('page');
    expect(within(aside).queryByRole('link', { name: 'Đã lưu' })).toBeNull();
    expect(within(aside).queryByRole('link', { name: 'Đã thích' })).toBeNull();
    expect(within(aside).queryByRole('link', { name: 'Đang theo dõi' })).toBeNull();
  });

  it('uses the direct community link when sidebar is collapsed', () => {
    const { container } = renderLayout(true, {
      active: '/community',
      initialEntries: ['/community?tab=liked'],
    });
    const aside = container.querySelector('aside')!;
    const link = within(aside).getByRole('link', { name: 'Cộng đồng' });
    expect(link.getAttribute('href')).toBe('/community');
    expect(link.getAttribute('aria-current')).toBe('page');
  });
});
