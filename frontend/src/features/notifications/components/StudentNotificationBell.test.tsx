import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router';
import { apiClient } from '@/core/api/client';
import { StudentNotificationBell } from './StudentNotificationBell';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('StudentNotificationBell', () => {
  it('displays the unread count and marks notifications as read through the API', async () => {
    const item = {
      id: 'notification-1',
      kind: 'reply',
      title: 'Phản hồi mới',
      message: 'Bạn có phản hồi mới.',
      link: '/community',
      read_at: null,
      created_at: '2026-12-25T09:00:00Z',
    };
    let read = false;
    vi.spyOn(apiClient, 'get').mockImplementation(async () => ({
      data: {
        data: {
          items: [{ ...item, read_at: read ? '2026-12-25T09:01:00Z' : null }],
          unread_count: read ? 0 : 1,
        },
      },
    }));
    const patch = vi.spyOn(apiClient, 'patch').mockImplementation(async () => {
      read = true;
      return { data: { data: { unread_count: 0 } } };
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <MemoryRouter>
          <StudentNotificationBell userId={1} />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Thông báo, 1 chưa đọc' }));
    expect(await screen.findByText('Phản hồi mới')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Đọc tất cả' }));

    await waitFor(() => {
      expect(patch).toHaveBeenCalledWith('/notifications/read-all');
      expect(screen.getByRole('button', { name: 'Thông báo' })).toBeTruthy();
      expect(screen.queryByText('Đọc tất cả')).toBeNull();
    });
  });
});
