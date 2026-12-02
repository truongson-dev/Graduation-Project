import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { LessonPage } from './LessonPage';

describe('LessonPage', () => {
  afterEach(() => cleanup());

  function renderLesson() {
    return render(
      <MemoryRouter initialEntries={['/learning/lesson/1']}>
        <LessonPage />
      </MemoryRouter>,
    );
  }

  it('renders the current soft-skills exercise', () => {
    renderLesson();

    expect(screen.getByText('NGÔN NGỮ CƠ THỂ & TÂM LÝ SÂN KHẤU')).toBeTruthy();
    expect(screen.getByText(/Khi bắt đầu bước lên bục thuyết trình/)).toBeTruthy();
    expect((screen.getByRole('button', { name: 'KIỂM TRA' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('checks a selected answer and shows feedback', () => {
    renderLesson();

    fireEvent.click(screen.getByText(/Đứng vững tư thế chữ V, hít thở sâu bằng bụng/));
    fireEvent.click(screen.getByRole('button', { name: 'KIỂM TRA' }));

    expect(screen.getByText('Tuyệt vời! Chính xác!')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'TIẾP TỤC' })).toBeTruthy();
  });
});
