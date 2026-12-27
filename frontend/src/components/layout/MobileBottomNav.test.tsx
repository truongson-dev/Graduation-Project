import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { MobileBottomNav } from './MobileBottomNav';

describe('MobileBottomNav', () => {
  const originalInnerWidth = window.innerWidth;

  beforeEach(() => {
    // Default to mobile width for mobile nav testing
    window.innerWidth = 390;
  });

  afterEach(() => {
    cleanup();
    window.innerWidth = originalInnerWidth;
  });

  it('renders all 5 mobile navigation tabs on mobile viewport', () => {
    render(
      <MemoryRouter initialEntries={['/home']}>
        <MobileBottomNav active="/home" />
      </MemoryRouter>,
    );

    const nav = screen.getByRole('navigation', { name: 'Thanh điều hướng dưới' });
    expect(nav).toBeTruthy();

    expect(screen.getByText('Trang chủ')).toBeTruthy();
    expect(screen.getByText('Khóa học')).toBeTruthy();
    expect(screen.getByText('Luyện AI')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Chuyển đến Thành tích' })).toBeTruthy();
    expect(screen.queryByText('Thành tích')).toBeNull();
    expect(screen.getByText('Cộng đồng')).toBeTruthy();
  });

  it('highlights the active item and sets aria-current="page"', () => {
    render(
      <MemoryRouter initialEntries={['/practice/setup']}>
        <MobileBottomNav active="/practice/setup" />
      </MemoryRouter>,
    );

    const practiceLink = screen.getByRole('link', { name: 'Chuyển đến Luyện AI' });
    expect(practiceLink).toBeTruthy();
    expect(practiceLink.getAttribute('aria-current')).toBe('page');

    const homeLink = screen.getByRole('link', { name: 'Chuyển đến Trang chủ' });
    expect(homeLink.getAttribute('aria-current')).toBeNull();
  });

  it('moves the existing selection between routes without replacing the dock', () => {
    render(
      <MemoryRouter initialEntries={['/home']}>
        <MobileBottomNav />
      </MemoryRouter>,
    );

    const nav = screen.getByRole('navigation', { name: 'Thanh điều hướng dưới' });
    const selection = nav.querySelector('.mobile-glass-dock-selection') as HTMLElement;
    const coursesLink = screen.getByRole('link', { name: 'Chuyển đến Khóa học' });

    fireEvent.click(coursesLink);

    expect(screen.getByRole('navigation', { name: 'Thanh điều hướng dưới' })).toBe(nav);
    expect(selection.style.transform).toBe('translateX(100%)');
    expect(coursesLink.getAttribute('aria-current')).toBe('page');
  });

  it('keeps achievements accessible in its separate glass control', () => {
    render(
      <MemoryRouter initialEntries={['/achievements']}>
        <MobileBottomNav active="/achievements" />
      </MemoryRouter>,
    );

    const trophy = screen.getByRole('link', { name: 'Chuyển đến Thành tích' });
    expect(trophy.getAttribute('href')).toBe('/achievements');
    expect(trophy.getAttribute('aria-current')).toBe('page');
    expect(trophy.className).toContain('mobile-glass-dock-achievements');
  });

  it('returns null on desktop viewport (>= 1024px)', () => {
    window.innerWidth = 1200;

    render(
      <MemoryRouter initialEntries={['/home']}>
        <MobileBottomNav active="/home" />
      </MemoryRouter>,
    );

    expect(screen.queryByRole('navigation', { name: 'Thanh điều hướng dưới' })).toBeNull();
  });
});
