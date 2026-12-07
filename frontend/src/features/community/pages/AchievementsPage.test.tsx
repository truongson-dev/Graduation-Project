import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, within } from '@testing-library/react';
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
      isLoading: false,
    } as unknown as ReturnType<typeof gamificationLib.useGamificationQuery>);
  }

  it('renders top 3 podium, tier badge, and weekly standings list from API', () => {
    mockBaseAuthAndGamification(9, 4200);

    vi.spyOn(gamificationLib, 'useLeaderboardQuery').mockReturnValue({
      data: {
        tier: 'Lam Ngọc',
        week_start: '2026-11-23',
        user_rank: 2,
        user_xp_this_week: 1450,
        promotion_limit: 3,
        relegation_start: 8,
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
      isLoading: false,
      isPending: false,
    } as unknown as ReturnType<typeof gamificationLib.useLeaderboardQuery>);

    renderAchievementsPage();

    expect(screen.getByRole('heading', { name: /TOP 3 HỌC VIÊN XUẤT SẮC/i })).toBeTruthy();
    expect(screen.getByText(/Giải Lam Ngọc · Tuần này/i)).toBeTruthy();

    expect(screen.getByText('HẠNG NHẤT')).toBeTruthy();
    expect(screen.getByText('HẠNG NHÌ')).toBeTruthy();
    expect(screen.getByText('HẠNG BA')).toBeTruthy();

    const standings = screen.getByLabelText('Bảng xếp hạng');
    expect(within(standings).getByText('Minh Anh')).toBeTruthy();
    expect(within(standings).getByText('Võ Hoàng Nam')).toBeTruthy();
    expect(within(standings).getByText('Bạn')).toBeTruthy();
    expect(within(standings).getByText('Thu Hà')).toBeTruthy();
    expect(within(standings).getByText('Quốc Trung')).toBeTruthy();
    expect(within(standings).getAllByText('Thăng hạng')).toHaveLength(3);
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
      isLoading: false,
      isPending: false,
      isFetching: false,
      isPlaceholderData: false,
    } as unknown as ReturnType<typeof gamificationLib.useLeaderboardQuery>);

    renderAchievementsPage();

    expect(screen.getByText('Chưa có dữ liệu XP trong tuần này.')).toBeTruthy();
    expect(screen.queryByText('Dữ liệu minh họa')).toBeNull();
    expect(screen.queryByText('Trương Thanh Sơn')).toBeNull();
    expect(screen.queryByText('HẠNG NHẤT')).toBeNull();
  });

  it('marks relegation zone rows according to relegation_start threshold', () => {
    mockBaseAuthAndGamification();

    vi.spyOn(gamificationLib, 'useLeaderboardQuery').mockReturnValue({
      data: {
        tier: 'Vàng',
        week_start: '2026-11-23',
        user_rank: 4,
        user_xp_this_week: 120,
        promotion_limit: 2,
        relegation_start: 4,
        rankings: [
          { rank: 1, user_id: 1, user_name: 'Minh Anh', avatar_url: null, xp_this_week: 1680 },
          { rank: 2, user_id: 3, user_name: 'Đức Huy', avatar_url: null, xp_this_week: 1420 },
          { rank: 3, user_id: 4, user_name: 'Thu Hà', avatar_url: null, xp_this_week: 1290 },
          { rank: 4, user_id: 2, user_name: 'Võ Hoàng Nam', avatar_url: null, xp_this_week: 120 },
        ],
      },
      isLoading: false,
      isPending: false,
    } as unknown as ReturnType<typeof gamificationLib.useLeaderboardQuery>);

    renderAchievementsPage();

    const standings = screen.getByLabelText('Bảng xếp hạng');
    expect(within(standings).getAllByText('Thăng hạng')).toHaveLength(2);
    expect(within(standings).getAllByText('Nguy cơ')).toHaveLength(1);
    expect(within(standings).getByText('Bạn')).toBeTruthy();
  });

  it('renders loading message while leaderboard query is loading', () => {
    mockBaseAuthAndGamification();

    vi.spyOn(gamificationLib, 'useLeaderboardQuery').mockReturnValue({
      data: undefined,
      isLoading: true,
      isPending: true,
    } as unknown as ReturnType<typeof gamificationLib.useLeaderboardQuery>);

    renderAchievementsPage();

    expect(screen.getByText('Đang tải bảng xếp hạng...')).toBeTruthy();
  });
});
