import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RequireAdmin } from './RequireAdmin';

declare global {
  namespace Chai {
    interface Assertion {
      toBeInTheDocument(): Assertion;
    }
  }
}

afterEach(() => {
  cleanup();
});

expect.extend({
  toBeInTheDocument(received) {
    const pass = received !== null && received !== undefined;
    return {
      pass,
      message: () => `expected element ${pass ? 'not ' : ''}to be in document`,
    };
  },
});

vi.mock('@/features/auth/api/auth', () => ({
  useMe: vi.fn(),
}));

import { useMe } from '@/features/auth/api/auth';

describe('RequireAdmin', () => {
  it('redirects student to /home', () => {
    vi.mocked(useMe).mockReturnValue({
      data: { id: 1, name: 'Student A', roles: ['student'] },
      isPending: false,
      isError: false,
    } as any);

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route
            path="/admin"
            element={
              <RequireAdmin>
                <div>Admin Content</div>
              </RequireAdmin>
            }
          />
          <Route path="/home" element={<div>Home Page</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.queryByText('Admin Content')).not.toBeInTheDocument();
    expect(screen.getByText('Home Page')).toBeInTheDocument();
  });

  it('allows admin into /admin', () => {
    vi.mocked(useMe).mockReturnValue({
      data: { id: 2, name: 'Admin User', roles: ['admin'] },
      isPending: false,
      isError: false,
    } as any);

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route
            path="/admin"
            element={
              <RequireAdmin>
                <div>Admin Content</div>
              </RequireAdmin>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText('Admin Content')).toBeInTheDocument();
  });

  it('renders skeleton when authentication is pending', () => {
    vi.mocked(useMe).mockReturnValue({
      data: null,
      isPending: true,
      isError: false,
    } as any);

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route
            path="/admin"
            element={
              <RequireAdmin>
                <div>Admin Content</div>
              </RequireAdmin>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.queryByText('Admin Content')).not.toBeInTheDocument();
  });

  it('redirects to /home on error', () => {
    vi.mocked(useMe).mockReturnValue({
      data: null,
      isPending: false,
      isError: true,
    } as any);

    render(
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route
            path="/admin"
            element={
              <RequireAdmin>
                <div>Admin Content</div>
              </RequireAdmin>
            }
          />
          <Route path="/home" element={<div>Home Page</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.queryByText('Admin Content')).not.toBeInTheDocument();
    expect(screen.getByText('Home Page')).toBeInTheDocument();
  });
});
