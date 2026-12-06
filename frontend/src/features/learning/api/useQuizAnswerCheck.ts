import { useMutation } from '@tanstack/react-query';
import { apiClient, endpoints } from '@/core/api/client';

export interface QuizAnswerCheckResult {
  correct: boolean;
  correct_answer: number;
  explanation: string;
}

export function useQuizAnswerCheck(lessonId: number | string | undefined) {
  return useMutation({
    mutationFn: async (payload: { question_index: number; answer: number }) => {
      const response = await apiClient.post<{ data: QuizAnswerCheckResult }>(
        endpoints.learning.checkAnswer(lessonId!),
        payload,
      );
      return response.data.data;
    },
  });
}
