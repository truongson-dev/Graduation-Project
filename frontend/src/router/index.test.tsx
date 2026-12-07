import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { routes } from './index';

vi.mock('@/core/api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/core/api/client')>();
  return {
    ...actual,
    api: {
      ...actual.api,
      get: vi.fn().mockRejectedValue(new Error('Unauthenticated')),
      post: vi.fn().mockRejectedValue(new Error('Unauthenticated')),
    },
  };
});

class MockIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

vi.stubGlobal('IntersectionObserver', MockIntersectionObserver);

function renderAt(path: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });

  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );

  return router;
}

afterEach(() => {
  cleanup();
});

describe('router', () => {
  it('renders the landing page at /', async () => {
    renderAt('/');

    expect((await screen.findAllByRole('link', { name: 'SoftSkill AI' })).length).toBeGreaterThan(0);
  });

  it('switches to the registration tab', async () => {
    renderAt('/auth');
    fireEvent.click(screen.getByRole('tab', { name: /đăng ký mới/i }));

    expect(await screen.findByLabelText('Họ và tên sinh viên')).toBeTruthy();
    expect(screen.getByLabelText('Nhập lại mật khẩu')).toBeTruthy();
  });

  it('redirects unauthenticated /home and retired /coach to the login screen', async () => {
    const homeRouter = renderAt('/home');

    await vi.waitFor(() => expect(homeRouter.state.location.pathname).toBe('/auth'));
    expect(homeRouter.state.location.state).toEqual({ from: '/home' });

    cleanup();

    const coachRouter = renderAt('/coach');

    await vi.waitFor(() => expect(coachRouter.state.location.pathname).toBe('/auth'));
    expect(await screen.findByLabelText('Địa chỉ Email')).toBeTruthy();
  });

  it('renders the reset password form carried by the e-mail link', () => {
    renderAt('/reset-password?token=abc123&email=student%40university.edu.vn');

    expect(screen.getByLabelText('Mật khẩu mới')).toBeTruthy();
    expect(screen.getByLabelText('Nhập lại mật khẩu mới')).toBeTruthy();
    expect(screen.queryByLabelText('Địa chỉ Email')).toBeNull();
  });

  it('explains a reset link that is missing its token', () => {
    renderAt('/reset-password');

    expect(screen.getByText(/Liên kết không hợp lệ/i)).toBeTruthy();
  });

  it('redirects unauthenticated /admin to the login screen', async () => {
    const router = renderAt('/admin');

    await vi.waitFor(() => expect(router.state.location.pathname).toBe('/auth'));
    expect(await screen.findByLabelText('Địa chỉ Email')).toBeTruthy();
  });

  it('redirects unauthenticated /courses/:slug/learn and /courses/:slug to /auth with return state', async () => {
    const learnRouter = renderAt('/courses/tu-duy-phan-bien/learn');

    await vi.waitFor(() => expect(learnRouter.state.location.pathname).toBe('/auth'));
    expect(learnRouter.state.location.state).toEqual({ from: '/courses/tu-duy-phan-bien/learn' });

    cleanup();

    const detailRouter = renderAt('/courses/tu-duy-phan-bien');

    await vi.waitFor(() => expect(detailRouter.state.location.pathname).toBe('/auth'));
    expect(detailRouter.state.location.state).toEqual({ from: '/courses/tu-duy-phan-bien' });
  });

  it('renders the 404 page for unknown routes instead of redirecting to login', async () => {
    const router = renderAt('/non-existent-page-xyz');

    expect(router.state.location.pathname).toBe('/non-existent-page-xyz');
    expect(await screen.findByRole('heading', { level: 1, name: /page not found/i })).toBeTruthy();
    expect(screen.getByText("We couldn't find the page you are looking for")).toBeTruthy();
    expect(screen.getByRole('button', { name: /back to home page/i })).toBeTruthy();
  });
});
