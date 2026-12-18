import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, endpoints } from '@/core/api/client';
import type {
  ExerciseAnswerResult,
  ExerciseStartResult,
  LessonExerciseResult,
} from '../types';
import { learningKeys } from './useCourse';
import { syncLivesToGamificationCache } from './useGamification';

export function useStartLessonExercise(lessonId: number | string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const response = await apiClient.post<{ data: ExerciseStartResult }>(
        endpoints.learning.exerciseStart(lessonId!),
      );
      return response.data.data;
    },
    onSuccess: (data) => {
      syncLivesToGamificationCache(queryClient, data);
    },
  });
}

export function useAnswerLessonExercise(lessonId: number | string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: {
      attempt_id: number;
      question_index: number;
      answer: unknown;
    }) => {
      const response = await apiClient.post<{ data: ExerciseAnswerResult }>(
        endpoints.learning.exerciseAnswer(lessonId!),
        payload,
      );
      return response.data.data;
    },
    onSuccess: (data) => {
      syncLivesToGamificationCache(queryClient, data);
    },
  });
}

export function useFinishLessonExercise(lessonId: number | string | undefined) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: { attempt_id: number }) => {
      const response = await apiClient.post<{ data: LessonExerciseResult }>(
        endpoints.learning.exerciseFinish(lessonId!),
        payload,
      );
      return response.data.data;
    },
    onSuccess: (data) => {
      syncLivesToGamificationCache(queryClient, data);
      void queryClient.invalidateQueries({ queryKey: learningKeys.all });
    },
  });
}
