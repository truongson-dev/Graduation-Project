import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LessonEditorPage } from './LessonEditorPage';

const { createLessonMutate, updateLessonMutate, uploadAssetMutate, courseData, lessonData } =
  vi.hoisted(() => ({
    createLessonMutate: vi.fn(),
    updateLessonMutate: vi.fn(),
    uploadAssetMutate: vi.fn(),
    courseData: vi.fn(),
    lessonData: vi.fn(),
  }));

vi.mock('../api/adminCurriculum', () => ({
  useAdminCourse: () => ({
    data: courseData(),
    isLoading: false,
    isError: false,
  }),
  useAdminLesson: () => ({
    data: lessonData(),
    isLoading: false,
    isError: false,
    isSuccess: true,
  }),
  useCreateLesson: () => ({ mutateAsync: createLessonMutate, isPending: false }),
  useUpdateLesson: () => ({ mutateAsync: updateLessonMutate, isPending: false }),
  useUploadLearningAsset: () => ({ mutateAsync: uploadAssetMutate, isPending: false }),
}));

vi.mock('@/features/auth/api/auth', () => ({
  useMe: () => ({ data: { id: 1, name: 'Admin User', roles: ['admin'] } }),
  useLogout: () => ({ mutate: vi.fn() }),
}));

vi.mock('@/components/ui/sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

function baseCourse() {
  return {
    id: 1,
    title: 'Kỹ năng thuyết trình',
    slug: 'ky-nang-thuyet-trinh',
    subtitle: null,
    sort_order: 1,
    status: 'published',
    sections: [
      {
        id: 2,
        course_id: 1,
        title: 'Phần 1: Nền tảng',
        subtitle: null,
        icon: 'school',
        sort_order: 1,
        lessons: [],
      },
    ],
  };
}

function renderEditor(initialEntry: string) {
  const router = createMemoryRouter(
    [
      {
        path: '/admin/courses/:courseId/lessons/new',
        element: <LessonEditorPage />,
      },
      {
        path: '/admin/courses/:courseId/lessons/:lessonId',
        element: <LessonEditorPage />,
      },
      { path: '/admin/courses', element: <div>Khóa học</div> },
    ],
    { initialEntries: [initialEntry] },
  );

  return render(<RouterProvider router={router} />);
}

beforeEach(() => {
  courseData.mockReturnValue(baseCourse());
  lessonData.mockReturnValue(null);
  createLessonMutate.mockReset();
  updateLessonMutate.mockReset();
  uploadAssetMutate.mockReset();
});

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe('LessonEditorPage', () => {
  it('switches the content editor between theory, quiz, and writing', async () => {
    renderEditor('/admin/courses/1/lessons/new?sectionId=2&type=theory');

    expect(await screen.findByRole('heading', { name: 'Nội dung lý thuyết' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Trắc nghiệm' }));
    expect(screen.getByRole('heading', { name: 'Danh sách câu hỏi trắc nghiệm' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Thực hành viết' }));
    expect(screen.getByRole('heading', { name: 'Đề bài thực hành viết' })).toBeTruthy();
    expect(screen.getByLabelText(/Đề bài thực hành \(Prompt\)/i)).toBeTruthy();
  });

  it('shows the post-lesson exercise editor toggle and question fields', async () => {
    renderEditor('/admin/courses/1/lessons/new?sectionId=2&type=theory');

    await screen.findByRole('heading', { name: 'Nội dung lý thuyết' });
    fireEvent.click(screen.getByRole('tab', { name: 'Luyện tập sau bài' }));

    const toggle = screen.getByLabelText(/Bật bài tập/i) as HTMLInputElement;
    expect(toggle.checked).toBe(false);

    fireEvent.click(toggle);
    expect(toggle.checked).toBe(true);
    expect(screen.getByLabelText(/Ngưỡng đạt bài tập/i)).toBeTruthy();
    expect(screen.getByText('Câu hỏi bài tập sau bài học')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Thêm câu hỏi/i }));
    expect(screen.getByText(/Câu #1/i)).toBeTruthy();
    expect(screen.getByLabelText(/Nội dung câu hỏi/i)).toBeTruthy();
  });

  it('serializes authored theory blocks to markdown when creating a lesson', async () => {
    createLessonMutate.mockResolvedValue({ id: 99 });

    renderEditor('/admin/courses/1/lessons/new?sectionId=2&type=theory');

    const titleInput = await screen.findByLabelText(/Tiêu đề bài học/i);
    fireEvent.change(titleInput, { target: { value: 'Bài mở đầu' } });

    fireEvent.change(screen.getByLabelText('Nội dung khối 1'), {
      target: { value: 'Đoạn mở đầu quan trọng.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Tiêu đề mục' }));
    fireEvent.change(screen.getByLabelText('Nội dung khối 2'), {
      target: { value: 'Mục chính' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Tạo bài học' }));

    await waitFor(() => expect(createLessonMutate).toHaveBeenCalledTimes(1));
    const payload = createLessonMutate.mock.calls[0][0];
    expect(payload).toMatchObject({
      title: 'Bài mở đầu',
      type: 'theory',
      section_id: 2,
      content_json: {
        markdown: 'Đoạn mở đầu quan trọng.\n\n## Mục chính',
        images: [],
        attachments: [],
        exercise_enabled: false,
      },
    });
    expect(payload.sort_order).toBeUndefined();
    expect(payload.content_json).not.toHaveProperty('review_game');
    expect(payload.content_json).not.toHaveProperty('exercise_pass_threshold');
  });

  it('shows the missing-lesson state for an invalid lesson id', async () => {
    renderEditor('/admin/courses/1/lessons/not-a-number');

    expect(await screen.findByRole('heading', { name: 'Không tìm thấy bài học' })).toBeTruthy();
    expect(screen.queryByText('Đang chuẩn bị trình soạn thảo...')).toBeNull();
    const backLinks = screen.getAllByRole('link', { name: 'Quay lại khóa học' });
    expect(backLinks.some((link) => link.getAttribute('href') === '/admin/courses?course=1')).toBe(
      true,
    );
  });

  it('requires an explicit save and submits preserved metadata when editing', async () => {
    lessonData.mockReturnValue({
      id: 5,
      section_id: 2,
      title: 'Bài cũ',
      type: 'theory',
      sort_order: 3,
      pass_threshold: 80,
      xp_reward: 30,
      content_json: {
        markdown: 'Nội dung cũ',
        exercise_enabled: true,
        exercise_pass_threshold: 75,
        review_game: [{ type: 'true_false', question: 'Đúng không?', correct: true }],
      },
    });
    updateLessonMutate.mockResolvedValue({ id: 5 });

    renderEditor('/admin/courses/1/lessons/5');

    const titleInput = await screen.findByLabelText(/Tiêu đề bài học/i);
    const saveButton = screen.getByRole('button', {
      name: 'Lưu thay đổi',
    }) as HTMLButtonElement;
    expect(saveButton.disabled).toBe(true);
    expect(screen.getByText('Đã lưu')).toBeTruthy();

    fireEvent.change(titleInput, { target: { value: 'Bài cũ đã sửa' } });
    expect(screen.getByText('Chưa lưu thay đổi')).toBeTruthy();
    expect(saveButton.disabled).toBe(false);

    fireEvent.click(saveButton);

    await waitFor(() => expect(updateLessonMutate).toHaveBeenCalledTimes(1));
    expect(updateLessonMutate.mock.calls[0][0]).toMatchObject({
      id: 5,
      title: 'Bài cũ đã sửa',
      section_id: 2,
      sort_order: 3,
      pass_threshold: 80,
      xp_reward: 30,
      content_json: {
        markdown: 'Nội dung cũ',
        exercise_enabled: true,
        exercise_pass_threshold: 75,
        review_game: [{ type: 'true_false', question: 'Đúng không?', correct: true }],
      },
    });
  });
});
