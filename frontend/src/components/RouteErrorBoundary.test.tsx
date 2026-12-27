import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { RouteErrorBoundary } from './RouteErrorBoundary';

const mockUseRouteError = vi.fn();
const mockIsRouteErrorResponse = vi.fn();
const mockNavigate = vi.fn();

afterEach(cleanup);

vi.mock('react-router', () => ({
  useRouteError: () => mockUseRouteError(),
  isRouteErrorResponse: (err: unknown) => mockIsRouteErrorResponse(err),
  useNavigate: () => mockNavigate,
}));

describe('RouteErrorBoundary', () => {
  it('renders 404 message when status is 404', () => {
    mockUseRouteError.mockReturnValue({ status: 404 });
    mockIsRouteErrorResponse.mockReturnValue(true);

    render(<RouteErrorBoundary />);

    expect(screen.getByText('404 - Không tìm thấy trang')).toBeTruthy();
    expect(
      screen.getByText('Trang bạn đang tìm kiếm không tồn tại hoặc đã được di chuyển.'),
    ).toBeTruthy();
  });

  it('renders friendly guidance without exposing the original error', () => {
    mockUseRouteError.mockReturnValue(new Error('Lỗi kết nối máy chủ'));
    mockIsRouteErrorResponse.mockReturnValue(false);

    render(<RouteErrorBoundary />);

    expect(screen.getByText('Không thể hiển thị trang')).toBeTruthy();
    expect(screen.getByText('Trang gặp sự cố khi hiển thị. Vui lòng tải lại trang hoặc quay về trang chủ rồi thử lại.')).toBeTruthy();
    expect(screen.queryByText('Lỗi kết nối máy chủ')).toBeNull();
  });

  it('explains data rendering errors and returns to the public home page', () => {
    mockUseRouteError.mockReturnValue(new TypeError('(items || []).map is not a function'));
    mockIsRouteErrorResponse.mockReturnValue(false);

    render(<RouteErrorBoundary />);

    expect(screen.getByText('Một phần dữ liệu của trang chưa được tải đúng định dạng. Vui lòng tải lại trang.')).toBeTruthy();
    expect(screen.queryByText('(items || []).map is not a function')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Về trang chủ' }));
    expect(mockNavigate).toHaveBeenCalledWith('/');
  });

  it('explains server errors without showing internal response data', () => {
    mockUseRouteError.mockReturnValue({ status: 500, data: 'Internal stack trace' });
    mockIsRouteErrorResponse.mockReturnValue(true);

    render(<RouteErrorBoundary />);

    expect(screen.getByText('Máy chủ đang gặp sự cố')).toBeTruthy();
    expect(screen.queryByText('Internal stack trace')).toBeNull();
  });
});
