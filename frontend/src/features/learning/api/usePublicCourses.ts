import { useQuery } from '@tanstack/react-query';
import { apiClient, endpoints } from '@/core/api/client';

export interface PublicCourse {
  id: number;
  title: string;
  slug: string;
  description?: string | null;
  subtitle?: string | null;
  sections_count: number;
  lessons_count: number;
  is_active: boolean;
  cover_image_url?: string | null;
  audience?: string | null;
  level?: string | null;
  duration?: string | null;
  objectives?: string | null;
  sections?: Array<{ id: number; title: string; subtitle?: string | null; lessons_count: number }>;
}

export function usePublicCoursesQuery() {
  return useQuery({
    queryKey: ['public-courses'],
    queryFn: async () => (await apiClient.get<{ data: PublicCourse[] }>(endpoints.courses)).data.data,
    staleTime: 60_000,
  });
}
