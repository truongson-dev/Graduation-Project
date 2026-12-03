import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AdminToolbar } from './AdminToolbar';

afterEach(() => {
  cleanup();
});

describe('AdminToolbar', () => {
  it('renders search input and triggers onChange and onSearchChange', () => {
    const handleChange = vi.fn();
    const handleSearchChange = vi.fn();

    render(
      <AdminToolbar
        placeholder="Tìm kiếm thành viên..."
        value="test"
        onChange={handleChange}
        onSearchChange={handleSearchChange}
      />,
    );

    const input = screen.getByPlaceholderText('Tìm kiếm thành viên...');
    expect(input).toBeTruthy();
    expect((input as HTMLInputElement).value).toBe('test');

    fireEvent.change(input, { target: { value: 'nam' } });
    expect(handleChange).toHaveBeenCalledWith('nam');
    expect(handleSearchChange).toHaveBeenCalledWith('nam');
  });

  it('renders action, filters, and children slots', () => {
    render(
      <AdminToolbar
        action={<button type="button">Action Button</button>}
        filters={
          <select data-testid="filter-select">
            <option>All</option>
          </select>
        }
      >
        <div data-testid="custom-child">Child Element</div>
      </AdminToolbar>,
    );

    expect(screen.getByText('Action Button')).toBeTruthy();
    expect(screen.getByTestId('filter-select')).toBeTruthy();
    expect(screen.getByTestId('custom-child')).toBeTruthy();
  });
});
