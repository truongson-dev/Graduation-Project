import {
  type QueryClient,
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { apiClient, endpoints } from '@/core/api/client';
import type {
  GamificationData,
  LeaderboardData,
  LeaderboardPeriodApi,
  MonthlyStreakCalendarData,
  StreakData,
} from '../types';
import { learningKeys } from './useCourse';

export interface LivesSnapshot {
  lives_count: number;
  lives_max?: number;
  lives_refill_at?: string | null;
}

/**
 * Reflect the server's latest lives instantly in the gamification cache, then
 * trigger a refetch so XP/streak data stays consistent.
 */
export function syncLivesToGamificationCache(queryClient: QueryClient, lives: LivesSnapshot) {
  queryClient.setQueryData<GamificationData>(learningKeys.gamification(), (current) =>
    current
      ? {
          ...current,
          lives_count: lives.lives_count,
          lives_max: lives.lives_max ?? current.lives_max,
          lives_refill_at: lives.lives_refill_at ?? null,
        }
      : current,
  );
  void queryClient.invalidateQueries({ queryKey: learningKeys.gamification() });
}

export function useGamificationQuery() {
  return useQuery({
    queryKey: learningKeys.gamification(),
    queryFn: async () => {
      const response = await apiClient.get<{ data: GamificationData }>(
        endpoints.learning.gamification,
      );
      return response.data.data;
    },
  });
}

export function useConsumeLifeMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const response = await apiClient.post<{
        data: { lives_count: number; lives_max: number; lives_refill_at?: string | null };
      }>(endpoints.learning.consumeLife);
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: learningKeys.gamification() });
    },
  });
}

export function useStreakQuery(enabled = true) {
  return useQuery({
    queryKey: learningKeys.streak(),
    queryFn: async () => {
      const response = await apiClient.get<{ data: StreakData }>(endpoints.learning.streak);
      return response.data.data;
    },
    enabled,
  });
}

export function useMonthlyStreakQuery(month: string) {
  return useQuery({
    queryKey: [...learningKeys.streak(), 'calendar', month],
    queryFn: async () => {
      const response = await apiClient.get<{ data: StreakData & { calendar?: MonthlyStreakCalendarData } }>(
        endpoints.learning.streak,
        { params: { month } },
      );
      if (!response.data.data.calendar) {
        throw new Error('Không thể tải lịch học tháng này.');
      }
      return response.data.data.calendar;
    },
  });
}

export function useLeaderboardQuery(period: LeaderboardPeriodApi = 'week') {
  return useQuery({
    queryKey: learningKeys.leaderboard(period),
    queryFn: async () => {
      const response = await apiClient.get<{ data: LeaderboardData }>(
        endpoints.learning.leaderboard,
        { params: { period } },
      );
      return response.data.data;
    },
    placeholderData: keepPreviousData,
  });
}
