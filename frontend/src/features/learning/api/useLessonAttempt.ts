import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, endpoints } from '@/core/api/client';
import type { AttemptResult, AttemptSubmission } from '../types';
import { learningKeys } from './useCourse';
import { syncLivesToGamificationCache } from './useGamification';

export function useLessonAttemptMutation(lessonId: number | string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: AttemptSubmission) => {
      const response = await apiClient.post<{ data: AttemptResult }>(
        endpoints.learning.attempt(lessonId!),
        payload,
      );
      return response.data.data;
    },
    onSuccess: (data) => {
      if (typeof data.lives_count === 'number') {
        syncLivesToGamificationCache(queryClient, {
          lives_count: data.lives_count,
          lives_max: data.lives_max,
          lives_refill_at: data.lives_refill_at,
        });
      }
      return queryClient.invalidateQueries({ queryKey: learningKeys.all });
    },
  });
}
