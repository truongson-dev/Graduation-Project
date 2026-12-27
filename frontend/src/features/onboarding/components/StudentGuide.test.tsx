import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { StudentGuideProvider, useStudentGuide } from './StudentGuide';

function ReplayGuide() {
  const openGuide = useStudentGuide();
  return (
    <button type="button" onClick={openGuide ?? undefined}>
      Mở lại hướng dẫn
    </button>
  );
}

function renderGuide(userId = 7, path = '/home') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <StudentGuideProvider userId={userId}>
        <ReplayGuide />
      </StudentGuideProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => localStorage.clear());
afterEach(() => cleanup());

describe('student onboarding guide', () => {
  it('introduces the student navigation, supports back and next, and saves completion', async () => {
    renderGuide();
    expect(await screen.findByRole('heading', { name: 'Trang chủ' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Quay lại' })).toHaveProperty('disabled', true);

    fireEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }));
    expect(screen.getByRole('heading', { name: 'Khóa học' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Quay lại' }));
    expect(screen.getByRole('heading', { name: 'Trang chủ' })).toBeTruthy();

    for (const title of [
      'Khóa học',
      'Luyện tập với AI',
      'Thành tích',
      'Cộng đồng',
      'Trợ lý AI',
      'Tài khoản của bạn',
    ]) {
      fireEvent.click(screen.getByRole('button', { name: 'Tiếp theo' }));
      expect(screen.getByRole('heading', { name: title })).toBeTruthy();
    }

    fireEvent.click(screen.getByRole('button', { name: 'Hoàn tất' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(localStorage.getItem('softskill_student_guide_v1_7')).toBe('1');
  });

  it('remembers a skipped tour per user and allows reopening it', async () => {
    const view = renderGuide();
    await screen.findByRole('heading', { name: 'Trang chủ' });
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ qua' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    view.unmount();

    const returning = renderGuide();
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Mở lại hướng dẫn' }));
    expect(await screen.findByRole('heading', { name: 'Trang chủ' })).toBeTruthy();
    returning.unmount();

    renderGuide(8);
    expect(await screen.findByRole('heading', { name: 'Trang chủ' })).toBeTruthy();
  });

  it('leaves an active debate page uninterrupted on first entry', () => {
    renderGuide(7, '/practice/setup/debate');
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
