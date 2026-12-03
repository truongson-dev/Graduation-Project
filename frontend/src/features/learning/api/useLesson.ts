import { useQuery } from '@tanstack/react-query';
import { apiClient, endpoints } from '@/core/api/client';
import type { LessonDetail } from '../types';
import { learningKeys } from './useLearningPath';

export interface LessonAttemptsQueryParams {
  page?: number;
  per_page?: number;
}

export interface LessonAttemptsPaginatedResponse {
  data: unknown[];
  current_page: number;
  last_page: number;
  total: number;
  per_page: number;
}

export function useLessonQuery(lessonId: number | string | undefined) {
  return useQuery({
    queryKey: learningKeys.lesson(lessonId ?? ''),
    queryFn: async () => {
      const response = await apiClient.get<{ data: LessonDetail }>(
        endpoints.learning.lesson(lessonId!),
      );
      return response.data.data;
    },
    enabled: Boolean(lessonId),
  });
}

export function useLessonAttemptsQuery(
  lessonId: number | string | undefined,
  params: LessonAttemptsQueryParams = {},
) {
  return useQuery({
    queryKey: learningKeys.attempts(lessonId ?? '', params),
    queryFn: async () => {
      const response = await apiClient.get<LessonAttemptsPaginatedResponse>(
        endpoints.learning.attempts(lessonId!),
        { params },
      );
      return response.data;
    },
    enabled: Boolean(lessonId),
  });
}
