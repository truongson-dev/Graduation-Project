import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api, endpoints } from '@/core/api/client';

export type AdminDashboardDays = 7 | 14 | 30;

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
  posts: number;
}

export interface AdminDashboardCommunityTopic {
  slug: string;
  name: string;
  posts_count: number;
  color_token: string;
}

export interface AdminDashboardCommunityStats {
  total_posts: number;
  total_replies: number;
  posts_today: number;
  total_likes: number;
  active_authors: number;
  top_topics: AdminDashboardCommunityTopic[];
}

export interface AdminDashboardData {
  days: number;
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
  community: AdminDashboardCommunityStats;
  recent_sessions: AdminDashboardRecentSession[];
  activity: AdminDashboardActivityPoint[];
}

export function useAdminDashboard(days: AdminDashboardDays = 7) {
  return useQuery({
    queryKey: ['admin', 'dashboard', days],
    queryFn: async () =>
      (
        await api.get<{ data: AdminDashboardData }>(endpoints.admin.dashboard, {
          params: { days },
        })
      ).data.data,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}
