import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AdminDebateTopicsPage } from './AdminDebateTopicsPage';
import * as adminDebateApi from '../api/adminDebate';
import type { AdminDebateTopic } from '@/features/debate/types';

vi.mock('../components/AdminShell', () => ({
  AdminShell: ({
    children,
    title,
    action,
  }: {
    children: React.ReactNode;
    title?: string;
    action?: React.ReactNode;
  }) => (
    <div>
      <h1>{title}</h1>
      {action}
      {children}
    </div>
  ),
}));
vi.mock('../api/adminDebate', () => ({
  useAdminDebateTopics: vi.fn(),
  useCreateAdminDebateTopic: vi.fn(),
  useUpdateAdminDebateTopic: vi.fn(),
  useDeleteAdminDebateTopic: vi.fn(),
}));
vi.mock('@/components/ui/sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

const TOPIC: AdminDebateTopic = {
  id: 1,
  title: 'Học sinh nên được học lập trình từ tiểu học.',
  description: 'Rèn tư duy logic sớm.',
  language: 'vi',
  category: 'education',
  difficulty: 'medium',
  is_active: true,
  created_by: 1,
  creator: { id: 1, name: 'Admin', email: 'admin@example.com' },
  created_at: '2026-12-28T09:00:00Z',
  updated_at: '2026-12-28T09:00:00Z',
  deleted_at: null,
};

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/admin/debate/topics']}>
        <AdminDebateTopicsPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function setupMocks(overrides: {
  createMutate?: ReturnType<typeof vi.fn>;
  updateMutate?: ReturnType<typeof vi.fn>;
  deleteMutate?: ReturnType<typeof vi.fn>;
} = {}) {
  const createMutate = overrides.createMutate ?? vi.fn().mockResolvedValue(TOPIC);
  const updateMutate = overrides.updateMutate ?? vi.fn().mockResolvedValue(TOPIC);
  const deleteMutate = overrides.deleteMutate ?? vi.fn().mockResolvedValue({ message: 'ok' });

  vi.mocked(adminDebateApi.useAdminDebateTopics).mockReturnValue({
    data: { data: [TOPIC], meta: { current_page: 1, last_page: 1, per_page: 15, total: 1 } },
    isLoading: false,
    isError: false,
  } as unknown as ReturnType<typeof adminDebateApi.useAdminDebateTopics>);
  vi.mocked(adminDebateApi.useCreateAdminDebateTopic).mockReturnValue({
    mutateAsync: createMutate,
    isPending: false,
  } as unknown as ReturnType<typeof adminDebateApi.useCreateAdminDebateTopic>);
  vi.mocked(adminDebateApi.useUpdateAdminDebateTopic).mockReturnValue({
    mutateAsync: updateMutate,
    isPending: false,
  } as unknown as ReturnType<typeof adminDebateApi.useUpdateAdminDebateTopic>);
  vi.mocked(adminDebateApi.useDeleteAdminDebateTopic).mockReturnValue({
    mutateAsync: deleteMutate,
    isPending: false,
  } as unknown as ReturnType<typeof adminDebateApi.useDeleteAdminDebateTopic>);

  return { createMutate, updateMutate, deleteMutate };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('AdminDebateTopicsPage', () => {
  it('lists topics and creates a new topic from the modal form', async () => {
    const { createMutate } = setupMocks();

    renderPage();

    expect(screen.getByText(TOPIC.title)).toBeTruthy();
    expect(screen.getAllByText('Đang bật').length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /Thêm chủ đề/i }));
    expect(screen.getByText('Thêm chủ đề', { selector: 'h2' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Tiêu đề'), {
      target: { value: 'Thành phố nên cấm xe máy xăng ở khu vực trung tâm.' },
    });
    fireEvent.change(screen.getByLabelText('Mô tả'), {
      target: { value: 'Giảm ô nhiễm không khí đô thị.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Tạo chủ đề' }));

    await waitFor(() => {
      expect(createMutate).toHaveBeenCalledWith({
        title: 'Thành phố nên cấm xe máy xăng ở khu vực trung tâm.',
        description: 'Giảm ô nhiễm không khí đô thị.',
        language: 'vi',
        category: 'education',
        difficulty: 'medium',
        is_active: true,
      });
    });
  });

  it('validates topic title length before submitting', () => {
    const { createMutate } = setupMocks();

    renderPage();
    fireEvent.click(screen.getByRole('button', { name: /Thêm chủ đề/i }));
    fireEvent.change(screen.getByLabelText('Tiêu đề'), { target: { value: 'Ngắn' } });
    fireEvent.click(screen.getByRole('button', { name: 'Tạo chủ đề' }));

    expect(screen.getByRole('alert').textContent).toContain('10');
    expect(createMutate).not.toHaveBeenCalled();
  });

  it('edits and archives an existing topic', async () => {
    const { updateMutate, deleteMutate } = setupMocks({});

    renderPage();

    fireEvent.click(screen.getByRole('button', { name: `Sửa chủ đề ${TOPIC.title}` }));
    fireEvent.change(screen.getByLabelText('Tiêu đề'), {
      target: { value: 'Học sinh nên được học lập trình từ bậc tiểu học.' },
    });
    fireEvent.change(screen.getByLabelText('Độ khó'), { target: { value: 'hard' } });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

    await waitFor(() => {
      expect(updateMutate).toHaveBeenCalledWith({
        id: 1,
        payload: expect.objectContaining({
          title: 'Học sinh nên được học lập trình từ bậc tiểu học.',
          difficulty: 'hard',
        }),
      });
    });

    fireEvent.click(screen.getByRole('button', { name: `Lưu trữ chủ đề ${TOPIC.title}` }));
    expect(screen.getByText('Lưu trữ chủ đề tranh biện?')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Lưu trữ' }));

    await waitFor(() => {
      expect(deleteMutate).toHaveBeenCalledWith(1);
    });
  });
});
