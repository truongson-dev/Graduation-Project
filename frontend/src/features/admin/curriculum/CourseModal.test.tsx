import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AdminCourse } from '../api/adminCurriculum';
import { CourseModal } from './CourseModal';

afterEach(() => cleanup());

const createMutate = vi.hoisted(() => vi.fn());
const updateMutate = vi.hoisted(() => vi.fn());

vi.mock('../api/adminCurriculum', () => ({
  useCreateCourse: () => ({ mutateAsync: createMutate, isPending: false }),
  useUpdateCourse: () => ({ mutateAsync: updateMutate, isPending: false }),
}));

describe('CourseModal', () => {
  it('creates a course as a draft by default', async () => {
    createMutate.mockResolvedValue({
      id: 9,
      title: 'Kỹ năng mới',
      slug: 'ky-nang-moi',
      sort_order: 1,
      status: 'draft',
      is_active: false,
      sections: [],
    } satisfies AdminCourse);
    const onSaved = vi.fn();
    const onClose = vi.fn();

    render(
      <CourseModal isOpen onClose={onClose} onSaved={onSaved} />,
    );

    expect(screen.getByText('Tạo khóa học mới')).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Tên khóa học/), {
      target: { value: 'Kỹ năng mới' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Tạo khóa học' }));

    await waitFor(() => {
      expect(createMutate).toHaveBeenCalledTimes(1);
    });

    expect(createMutate.mock.calls[0][0]).toMatchObject({
      title: 'Kỹ năng mới',
      status: 'draft',
      is_active: false,
    });
    expect(onSaved).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('prefills and updates an existing course', async () => {
    updateMutate.mockResolvedValue({
      id: 3,
      title: 'Giao tiếp hiệu quả',
      slug: 'giao-tiep-hieu-qua',
      sort_order: 1,
      status: 'published',
      is_active: true,
      sections: [],
    } satisfies AdminCourse);

    render(
      <CourseModal
        isOpen
        onClose={vi.fn()}
        course={{
          id: 3,
          title: 'Giao tiếp hiệu quả',
          slug: 'giao-tiep-hieu-qua',
          sort_order: 1,
          status: 'published',
          is_active: true,
          level: 'Cơ bản',
          sections: [],
        }}
      />,
    );

    expect(screen.getByText('Chỉnh sửa khóa học')).toBeTruthy();
    expect((screen.getByLabelText(/Tên khóa học/) as HTMLInputElement).value).toBe(
      'Giao tiếp hiệu quả',
    );

    fireEvent.change(screen.getByLabelText(/Mô tả ngắn/), {
      target: { value: 'Mô tả mới' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Lưu thay đổi' }));

    await waitFor(() => {
      expect(updateMutate).toHaveBeenCalledTimes(1);
    });

    expect(updateMutate.mock.calls[0][0]).toMatchObject({
      id: 3,
      subtitle: 'Mô tả mới',
      status: 'published',
      is_active: true,
    });
  });
});
