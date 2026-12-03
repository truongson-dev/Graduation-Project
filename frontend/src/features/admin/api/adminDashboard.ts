import { useQuery } from '@tanstack/react-query';
import { api, endpoints } from '@/core/api/client';

export interface AdminDashboardRecentSession {
  id: string | number;
  student_name: string;
  title: string;
  overall_score: string;
  status: string;
  created_at: string;
}

export interface AdminDashboardActivityPoint {
  date: string;
  sessions: number;
  active_users: number;
}

export interface AdminDashboardData {
  users: { total: number; active_today: number };
  exercises: { active: number; total: number };
  presentations: { total: number; completed: number };
  ai: {
    average_score: number;
    average_words_per_minute: number;
    average_fillers: number;
    average_eye_contact: number;
    average_posture: number;
  };
  pending_feedback: number;
  recent_sessions: AdminDashboardRecentSession[];
  activity: AdminDashboardActivityPoint[];
}

export function useAdminDashboard() {
  return useQuery({
    queryKey: ['admin', 'dashboard'],
    queryFn: async () =>
      (await api.get<{ data: AdminDashboardData }>(endpoints.admin.dashboard)).data.data,
    staleTime: 30_000,
  });
}
