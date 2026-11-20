import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, endpoints } from '@/core/api/client';

export {
  useAdminDashboard,
  type AdminDashboardData,
  type AdminDashboardRecentSession,
  type AdminDashboardActivityPoint,
} from './adminDashboard';

export * from './adminUsers';

export interface AdminLearningPath {
  id: number;
  title: string;
  subtitle: string | null;
  lessons: Array<{ title: string; sort_order: number }>;
}

export function useAdminLearningPaths() {
  return useQuery({
    queryKey: ['admin', 'learning-paths'],
    queryFn: async () => (await api.get<{ data: AdminLearningPath[] }>(endpoints.admin.learningPaths)).data.data,
  });
}

export function useUpdateAdminLearningPath() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, lessons, title, subtitle }: { id: number; lessons: AdminLearningPath['lessons']; title?: string; subtitle?: string | null }) =>
      (await api.patch<{ data: AdminLearningPath }>(endpoints.admin.learningPath(id), { lessons, title, subtitle })).data.data,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'learning-paths'] });
      queryClient.invalidateQueries({ queryKey: ['learning-paths'] });
    },
  });
}
