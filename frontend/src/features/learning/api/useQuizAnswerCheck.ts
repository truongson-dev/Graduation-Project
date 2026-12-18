import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, endpoints } from '@/core/api/client';
import { syncLivesToGamificationCache } from './useGamification';

export interface QuizAnswerCheckResult {
  correct: boolean;
  correct_answer: number;
  selected_answer: number;
  explanation: string;
  lives_count: number;
  lives_max: number;
  lives_refill_at?: string | null;
  is_out_of_lives: boolean;
}

export function useQuizAnswerCheck(lessonId: number | string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      question_index: number;
      answer: number;
      session_id: string;
    }) => {
      const response = await apiClient.post<{ data: QuizAnswerCheckResult }>(
        endpoints.learning.checkAnswer(lessonId!),
        payload,
      );
      return response.data.data;
    },
    onSuccess: (data) => {
      syncLivesToGamificationCache(queryClient, data);
    },
  });
}
