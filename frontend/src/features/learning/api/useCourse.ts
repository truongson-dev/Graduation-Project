import { useQuery } from '@tanstack/react-query';
import { apiClient, endpoints } from '@/core/api/client';
import type {
  CourseDetail,
  LeaderboardPeriodApi,
  SectionDetail,
} from '../types';

export const learningKeys = {
  all: ['learning'] as const,
  course: (slug: string) => ['learning', 'course', slug] as const,
  section: (id: number | string) => ['learning', 'section', id] as const,
  lesson: (id: number | string) => ['learning', 'lesson', id] as const,
  attempts: (id: number | string, params?: { page?: number; per_page?: number }) =>
    params
      ? (['learning', 'lesson', id, 'attempts', params] as const)
      : (['learning', 'lesson', id, 'attempts'] as const),
  gamification: () => ['learning', 'gamification'] as const,
  streak: () => ['learning', 'streak'] as const,
  leaderboard: (period: LeaderboardPeriodApi = 'week') =>
    ['learning', 'leaderboard', period] as const,
};

export function useCourseQuery(slug: string) {
  return useQuery({
    queryKey: learningKeys.course(slug),
    queryFn: async () => {
      const response = await apiClient.get<{ data: CourseDetail }>(
        endpoints.learning.course(slug),
      );
      return response.data.data;
    },
    enabled: Boolean(slug),
  });
}

export function useSectionQuery(sectionId: number | string | undefined) {
  return useQuery({
    queryKey: learningKeys.section(sectionId ?? ''),
    queryFn: async () => {
      const response = await apiClient.get<{ data: SectionDetail }>(
        endpoints.learning.section(sectionId!),
      );
      return response.data.data;
    },
    enabled: Boolean(sectionId),
  });
}
