import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { TooltipProvider } from '@/components/ui/tooltip';
import * as authLib from '@/features/auth/api/auth';
import * as gamificationLib from '@/features/learning/api/useGamification';
import { AchievementsPage } from './AchievementsPage';

function renderAchievementsPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <MemoryRouter initialEntries={['/achievements']}>
          <AchievementsPage />
        </MemoryRouter>
      </TooltipProvider>
    </QueryClientProvider>,
  );
}

describe('AchievementsPage', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  function mockBaseAuthAndGamification(streak = 7, totalXp = 3450) {
    vi.spyOn(authLib, 'useMe').mockReturnValue({
      data: {
        id: 2,
        name: 'Võ Hoàng Nam',
        email: 'nam@example.com',
        avatar_url: null,
      },
    } as unknown as ReturnType<typeof authLib.useMe>);

    vi.spyOn(authLib, 'useLogout').mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as unknown as ReturnType<typeof authLib.useLogout>);

    vi.spyOn(gamificationLib, 'useGamificationQuery').mockReturnValue({
      data: {
        total_xp: totalXp,
        current_streak: streak,
        longest_streak: 14,
        lives_count: 5,
        lives_max: 5,
        tournament_tier: 'Vàng',
        tournament_rank: 2,
      },
      isPending: false,
    } as unknown as ReturnType<typeof gamificationLib.useGamificationQuery>);
  }

  it('renders league hero, personal summary, top 3 podium, and standings list from API', () => {
    mockBaseAuthAndGamification(9, 4200);

    vi.spyOn(gamificationLib, 'useLeaderboardQuery').mockReturnValue({
      data: {
        tier: 'Lam Ngọc',
        week_start: '2026-11-23',
        user_rank: 2,
        user_xp_this_week: 1450,
        rankings: [
          {
            rank: 1,
            user_id: 1,
            user_name: 'Minh Anh',
            username: 'minhanh1',
            avatar_url: 'https://example.com/minh-anh.jpg',
            xp_this_week: 1680,
          },
          {
            rank: 2,
            user_id: 2,
            user_name: 'Võ Hoàng Nam',
            username: 'vohoangnam2',
            avatar_url: null,
            xp_this_week: 1450,
          },
          {
            rank: 3,
            user_id: 3,
            user_name: 'Thu Hà',
            username: 'thuha3',
            avatar_url: null,
            xp_this_week: 1290,
          },
          {
            rank: 4,
            user_id: 4,
            user_name: 'Quốc Trung',
            username: 'quoctrung4',
            avatar_url: null,
            xp_this_week: 980,
          },
        ],
      },
      isPending: false,
    } as unknown as ReturnType<typeof gamificationLib.useLeaderboardQuery>);

    renderAchievementsPage();

    const heading = screen.getByRole('heading', { name: /Giải đấu Lam Ngọc/i });
    expect(heading.querySelector('svg')).toBeNull();
    const tierStrip = screen.getByLabelText('Lộ trình giải đấu');
    expect(within(tierStrip).getAllByRole('img')).toHaveLength(4);
    expect(within(tierStrip).getByRole('img', { name: 'Huy hiệu Lam Ngọc' })).toBeTruthy();
    expect(within(tierStrip).queryByRole('img', { name: 'Huy hiệu Hồng Ngọc' })).toBeNull();

    const summary = screen.getByLabelText('Tổng quan thứ hạng cá nhân');
    expect(within(summary).getByText('#2')).toBeTruthy();
    expect(within(summary).getByText('1.450')).toBeTruthy();
    expect(within(summary).getByLabelText('Chuỗi 9 ngày')).toBeTruthy();
    expect(within(summary).getAllByText('9').length).toBeGreaterThanOrEqual(1);

    const standings = screen.getByLabelText('Danh sách thứ hạng');
    expect(within(standings).getByRole('img', { name: 'Huy chương vàng hạng 1' })).toBeTruthy();
    expect(within(standings).getByRole('img', { name: 'Huy chương bạc hạng 2' })).toBeTruthy();
    expect(within(standings).getByRole('img', { name: 'Huy chương đồng hạng 3' })).toBeTruthy();
    expect(within(standings).getByText('Nhóm thăng hạng')).toBeTruthy();

    expect(within(standings).getByRole('link', { name: 'Minh Anh' }).getAttribute('href')).toBe(
      '/profile/minhanh1',
    );
    expect(within(standings).getByRole('link', { name: 'Võ Hoàng Nam' }).getAttribute('href')).toBe(
      '/profile/vohoangnam2',
    );
    expect(within(standings).getByRole('link', { name: 'Thu Hà' }).getAttribute('href')).toBe(
      '/profile/thuha3',
    );
    expect(within(standings).getByRole('link', { name: 'Quốc Trung' }).getAttribute('href')).toBe(
      '/profile/quoctrung4',
    );

    const podium = within(standings).getByLabelText('Bục vinh danh Top 3');
    expect(within(podium).queryByAltText('Minh Anh')).toBeNull();
    expect(within(podium).getByRole('img', { name: 'Huy chương vàng hạng 1' })).toBeTruthy();
    expect(screen.queryByPlaceholderText('Tìm học viên...')).toBeNull();
  });

  it('renders empty state without sample data when backend rankings are empty', () => {
    mockBaseAuthAndGamification(0, 0);

    vi.spyOn(gamificationLib, 'useLeaderboardQuery').mockReturnValue({
      data: {
        tier: 'Đồng',
        period: 'week',
        week_start: '2026-11-23',
        days_remaining: 5,
        total_participants: 0,
        user_rank: 1,
        user_xp: 0,
        user_xp_this_week: 0,
        rankings: [],
      },
      isPending: false,
      isFetching: false,
      isPlaceholderData: false,
    } as unknown as ReturnType<typeof gamificationLib.useLeaderboardQuery>);

    renderAchievementsPage();

    expect(screen.getByText('Chưa có dữ liệu xếp hạng trong kỳ này')).toBeTruthy();
    expect(screen.queryByText('Dữ liệu minh họa')).toBeNull();
    expect(screen.queryByText('Trương Thanh Sơn')).toBeNull();
    expect(screen.queryByRole('img', { name: 'Huy chương vàng hạng 1' })).toBeNull();
    const tierStrip = screen.getByLabelText('Lộ trình giải đấu');
    expect(within(tierStrip).getAllByRole('img')).toHaveLength(1);
    expect(within(tierStrip).getByRole('img', { name: 'Huy hiệu Đồng' })).toBeTruthy();

    const summary = screen.getByLabelText('Tổng quan thứ hạng cá nhân');
    expect(within(summary).getByText('--')).toBeTruthy();
  });

  it('shows pinned current user row when user rank is outside top list', () => {
    mockBaseAuthAndGamification();

    vi.spyOn(gamificationLib, 'useLeaderboardQuery').mockReturnValue({
      data: {
        tier: 'Vàng',
        week_start: '2026-11-23',
        user_rank: 25,
        user_xp_this_week: 120,
        rankings: [
          { rank: 1, user_id: 1, user_name: 'Minh Anh', avatar_url: null, xp_this_week: 1680 },
          { rank: 2, user_id: 3, user_name: 'Đức Huy', avatar_url: null, xp_this_week: 1420 },
          { rank: 3, user_id: 4, user_name: 'Thu Hà', avatar_url: null, xp_this_week: 1290 },
          { rank: 4, user_id: 5, user_name: 'Quốc Trung', avatar_url: null, xp_this_week: 980 },
        ],
      },
      isPending: false,
    } as unknown as ReturnType<typeof gamificationLib.useLeaderboardQuery>);

    renderAchievementsPage();

    expect(screen.getByText('Vị trí hiện tại của bạn')).toBeTruthy();
    expect(screen.getAllByText('#25').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Võ Hoàng Nam').length).toBeGreaterThanOrEqual(1);
  });

  it('queries backend leaderboard period when switching tabs between Tuần này, Tháng này, and Tất cả', () => {
    mockBaseAuthAndGamification();

    const leaderboardSpy = vi
      .spyOn(gamificationLib, 'useLeaderboardQuery')
      .mockImplementation((period = 'week') => {
        const byPeriod = {
          week: {
            tier: 'Vàng',
            period: 'week' as const,
            week_start: '2026-11-23',
            days_remaining: 4,
            total_participants: 4,
            user_rank: 1,
            user_xp: 450,
            user_xp_this_week: 450,
            rankings: [
              {
                rank: 1,
                user_id: 2,
                user_name: 'Võ Hoàng Nam',
                avatar_url: null,
                tier: 'Vàng',
                xp: 450,
                xp_this_week: 450,
              },
              {
                rank: 2,
                user_id: 3,
                user_name: 'Minh Anh',
                avatar_url: null,
                tier: 'Vàng',
                xp: 320,
                xp_this_week: 320,
              },
            ],
          },
          month: {
            tier: 'Vàng',
            period: 'month' as const,
            week_start: '2026-11-23',
            days_remaining: 4,
            total_participants: 12,
            user_rank: 2,
            user_xp: 2100,
            user_xp_this_week: 450,
            rankings: [
              {
                rank: 1,
                user_id: 9,
                user_name: 'Tháng Quán Quân',
                avatar_url: null,
                tier: 'Lam Ngọc',
                xp: 2800,
                xp_this_week: 2800,
              },
              {
                rank: 2,
                user_id: 2,
                user_name: 'Võ Hoàng Nam',
                avatar_url: null,
                tier: 'Vàng',
                xp: 2100,
                xp_this_week: 2100,
              },
            ],
          },
          all: {
            tier: 'Vàng',
            period: 'all' as const,
            week_start: '2026-11-23',
            days_remaining: 4,
            total_participants: 50,
            user_rank: 3,
            user_xp: 9800,
            user_xp_this_week: 450,
            rankings: [
              {
                rank: 1,
                user_id: 10,
                user_name: 'Huyền Thoại XP',
                avatar_url: null,
                tier: 'Kim Cương',
                xp: 15000,
                xp_this_week: 15000,
              },
              {
                rank: 2,
                user_id: 9,
                user_name: 'Tháng Quán Quân',
                avatar_url: null,
                tier: 'Lam Ngọc',
                xp: 12000,
                xp_this_week: 12000,
              },
              {
                rank: 3,
                user_id: 2,
                user_name: 'Võ Hoàng Nam',
                avatar_url: null,
                tier: 'Vàng',
                xp: 9800,
                xp_this_week: 9800,
              },
            ],
          },
        };

        return {
          data: byPeriod[period],
          isPending: false,
          isFetching: false,
          isPlaceholderData: false,
        } as unknown as ReturnType<typeof gamificationLib.useLeaderboardQuery>;
      });

    renderAchievementsPage();

    expect(leaderboardSpy).toHaveBeenCalledWith('week');
    expect(screen.getByText(/Còn 4 ngày kết thúc mùa giải/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Tháng này' }));
    expect(leaderboardSpy).toHaveBeenCalledWith('month');
    expect(screen.getByText('Tháng Quán Quân')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Tất cả' }));
    expect(leaderboardSpy).toHaveBeenCalledWith('all');
    expect(screen.getByText('Huyền Thoại XP')).toBeTruthy();
  });

  it('renders loading skeleton while leaderboard query is pending', () => {
    mockBaseAuthAndGamification();

    vi.spyOn(gamificationLib, 'useLeaderboardQuery').mockReturnValue({
      data: undefined,
      isPending: true,
    } as unknown as ReturnType<typeof gamificationLib.useLeaderboardQuery>);

    renderAchievementsPage();

    expect(screen.getByLabelText('Đang tải bảng xếp hạng')).toBeTruthy();
  });

  it('shows floating streak card when clicking the streak metric on leaderboard', () => {
    mockBaseAuthAndGamification(9, 4200);

    vi.spyOn(gamificationLib, 'useStreakQuery').mockReturnValue({
      data: {
        current_streak: 9,
        longest_streak: 14,
        completed_today: true,
        this_week: [
          { day: 'T2', date: '2026-12-07', completed: true, xp: 40 },
          { day: 'T3', date: '2026-12-08', completed: false, xp: 0 },
          { day: 'T4', date: '2026-12-09', completed: false, xp: 0 },
          { day: 'T5', date: '2026-12-10', completed: false, xp: 0 },
          { day: 'T6', date: '2026-12-11', completed: false, xp: 0 },
          { day: 'T7', date: '2026-12-12', completed: false, xp: 0 },
          { day: 'CN', date: '2026-12-13', completed: false, xp: 0 },
        ],
      },
    } as unknown as ReturnType<typeof gamificationLib.useStreakQuery>);

    vi.spyOn(gamificationLib, 'useLeaderboardQuery').mockReturnValue({
      data: {
        tier: 'Vàng',
        week_start: '2026-11-23',
        user_rank: 1,
        user_xp_this_week: 500,
        rankings: [],
      },
      isPending: false,
    } as unknown as ReturnType<typeof gamificationLib.useLeaderboardQuery>);

    renderAchievementsPage();

    fireEvent.click(screen.getByRole('button', { name: 'Chuỗi 9 ngày' }));

    expect(screen.getByText('9 ngày streak')).toBeTruthy();
    expect(
      screen.getByText('Chỉ 5 ngày nữa thôi bạn sẽ đạt kỷ lục streak dài nhất của chính bạn!'),
    ).toBeTruthy();
    expect(screen.getByLabelText('Tiến độ chuỗi học trong tuần')).toBeTruthy();

    // Synchronized metrics bar shows XP & clicking hearts badge opens floating hearts card
    expect(screen.getByLabelText('4.200 XP')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: '5 trên 5 năng lượng' }));
    expect(screen.getByText('Năng lượng')).toBeTruthy();
    expect(screen.getByText('Bạn có đầy đủ năng lượng')).toBeTruthy();
  });
});
