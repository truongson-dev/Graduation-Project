import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '@/core/api/client';
import { useAdminCourses } from './adminCurriculum';

vi.mock('@/core/api/client', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
  endpoints: {
    admin: {
      courses: '/admin/courses',
    },
  },
}));

describe('adminCurriculum hooks', () => {
  let queryClient: QueryClient;

  beforeEach(() => {
    vi.clearAllMocks();
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
  });

  const wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);

  it('fetches all course pages when last_page is greater than 1', async () => {
    vi.mocked(api.get)
      .mockResolvedValueOnce({
        data: {
          data: [{ id: 1, title: 'Course 1', slug: 'course-1', sort_order: 1 }],
          current_page: 1,
          last_page: 2,
          per_page: 100,
          total: 2,
        },
      })
      .mockResolvedValueOnce({
        data: {
          data: [{ id: 2, title: 'Course 2', slug: 'course-2', sort_order: 2 }],
          current_page: 2,
          last_page: 2,
          per_page: 100,
          total: 2,
        },
      });

    const { result } = renderHook(() => useAdminCourses(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toHaveLength(2);
    expect(result.current.data?.map((c) => c.id)).toEqual([1, 2]);
    expect(api.get).toHaveBeenNthCalledWith(1, '/admin/courses', {
      params: { page: 1, per_page: 100 },
    });
    expect(api.get).toHaveBeenNthCalledWith(2, '/admin/courses', {
      params: { page: 2, per_page: 100 },
    });
  });
});
