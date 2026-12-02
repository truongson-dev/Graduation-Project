import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog';

afterEach(() => {
  cleanup();
});

describe('ConfirmDialog', () => {
  it('does not render when isOpen is false', () => {
    render(
      <ConfirmDialog
        isOpen={false}
        title="Xóa bản ghi"
        description="Bạn có chắc chắn muốn xóa không?"
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    expect(screen.queryByText('Xóa bản ghi')).toBeNull();
  });

  it('renders title, description and triggers onConfirm and onClose', () => {
    const handleConfirm = vi.fn();
    const handleClose = vi.fn();

    render(
      <ConfirmDialog
        isOpen={true}
        title="Khóa tài khoản"
        description="Hành động này sẽ tạm ngưng người dùng."
        confirmLabel="Đồng ý khóa"
        cancelLabel="Bỏ qua"
        onConfirm={handleConfirm}
        onClose={handleClose}
      />
    );

    expect(screen.getByText('Khóa tài khoản')).toBeTruthy();
    expect(screen.getByText('Hành động này sẽ tạm ngưng người dùng.')).toBeTruthy();

    const confirmBtn = screen.getByRole('button', { name: /đồng ý khóa/i });
    fireEvent.click(confirmBtn);
    expect(handleConfirm).toHaveBeenCalledTimes(1);

    const cancelBtn = screen.getByRole('button', { name: /bỏ qua/i });
    fireEvent.click(cancelBtn);
    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('closes on Escape key press', () => {
    const handleClose = vi.fn();

    render(
      <ConfirmDialog
        isOpen={true}
        title="Xác nhận"
        onConfirm={vi.fn()}
        onClose={handleClose}
      />
    );

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(handleClose).toHaveBeenCalledTimes(1);
  });
});
