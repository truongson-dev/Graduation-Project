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

    expect(screen.getByRole('heading', { name: /Giải đấu Lam Ngọc/i })).toBeTruthy();

    const summary = screen.getByLabelText('Tổng quan thứ hạng cá nhân');
    expect(within(summary).getByText('#2')).toBeTruthy();
    expect(within(summary).getByText('1.450')).toBeTruthy();
    expect(within(summary).getByText('9')).toBeTruthy();

    const podium = screen.getByLabelText('Vinh danh Top 3');
    expect(within(podium).getByRole('link', { name: 'Minh Anh' }).getAttribute('href')).toBe(
      '/profile/minhanh1',
    );
    expect(within(podium).getByRole('link', { name: 'Võ Hoàng Nam' }).getAttribute('href')).toBe(
      '/profile/vohoangnam2',
    );
    expect(within(podium).getByRole('link', { name: 'Thu Hà' }).getAttribute('href')).toBe(
      '/profile/thuha3',
    );

    const avatarImg = within(podium).getByAltText('Minh Anh') as HTMLImageElement;
    expect(avatarImg.getAttribute('src')).toBe('https://example.com/minh-anh.jpg');

    const standings = screen.getByLabelText('Danh sách thứ hạng');
    expect(within(standings).getByRole('link', { name: 'Quốc Trung' }).getAttribute('href')).toBe(
      '/profile/quoctrung4',
    );
    expect(within(standings).queryByText('Minh Anh')).toBeNull();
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
    expect(screen.queryByLabelText('Vinh danh Top 3')).toBeNull();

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
});
