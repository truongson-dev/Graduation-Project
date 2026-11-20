import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PaginationBar } from './PaginationBar';

afterEach(() => {
  cleanup();
});

describe('PaginationBar', () => {
  it('does not render if totalPages <= 1 and no items', () => {
    const { container } = render(
      <PaginationBar currentPage={1} totalPages={1} onPageChange={vi.fn()} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders current page, last page, and handles page change', () => {
    const handlePageChange = vi.fn();

    render(
      <PaginationBar
        currentPage={2}
        totalPages={5}
        total={50}
        onPageChange={handlePageChange}
      />
    );

    expect(screen.getByRole('button', { name: '2' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '5' })).toBeTruthy();
    expect(screen.getByText('(50 kết quả)')).toBeTruthy();

    const prevBtn = screen.getByRole('button', { name: /trang trước/i });
    fireEvent.click(prevBtn);
    expect(handlePageChange).toHaveBeenCalledWith(1);

    const nextBtn = screen.getByRole('button', { name: /trang sau/i });
    fireEvent.click(nextBtn);
    expect(handlePageChange).toHaveBeenCalledWith(3);
  });

  it('supports meta object format from backend API', () => {
    const handlePageChange = vi.fn();

    render(
      <PaginationBar
        meta={{ current_page: 3, last_page: 10, total: 100 }}
        onPageChange={handlePageChange}
      />
    );

    expect(screen.getByRole('button', { name: '3' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '10' })).toBeTruthy();
    expect(screen.getByText('(100 kết quả)')).toBeTruthy();
  });
});
