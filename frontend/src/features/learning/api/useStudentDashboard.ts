import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { apiClient, endpoints } from '@/core/api/client';

export type DashboardDays = 7 | 14 | 30;

export interface StudentDashboardNextLesson {
  course_slug: string;
  course_title: string;
  section_title: string;
  lesson_id: number;
  lesson_title: string;
  lesson_type: string;
  xp_reward: number;
}

export interface StudentDashboardOverview {
  total_xp: number;
  xp_this_week: number;
  xp_today: number;
  xp_multiplier: number;
  current_streak: number;
  longest_streak: number;
  completed_today: boolean;
  lives_count: number;
  lives_max: number;
  lives_refill_at: string | null;
  tournament_tier: string;
  tournament_rank: number;
  days_remaining: number;
  lessons_completed_total: number;
  lessons_total: number;
  overall_percentage: number;
  next_lesson: StudentDashboardNextLesson | null;
}

export interface StudentDashboardActivityPoint {
  date: string;
  label: string;
  xp: number;
  lessons_completed: number;
  presentations_count: number;
  debates_count?: number;
  completed: boolean;
}

export interface StudentDashboardWeekDay {
  day: string;
  date: string;
  completed: boolean;
  xp: number;
}

export interface StudentDashboardSectionProgress {
  id: number;
  title: string;
  status: 'complete' | 'current' | 'locked' | string;
  completed: number;
  total: number;
  percentage: number;
  average_best_score: number | null;
}

export interface StudentDashboardCourseProgress {
  id: number;
  slug: string;
  title: string;
  is_enrolled?: boolean;
  completed_sections: number;
  total_sections: number;
  completed_lessons: number;
  total_lessons: number;
  percentage: number;
  next_lesson: {
    id: number;
    title: string;
    section: string;
  } | null;
  sections: StudentDashboardSectionProgress[];
}

export interface StudentDashboardRadarScores {
  eye_contact: number;
  posture: number;
  slide_coverage: number;
  speech_pace_score: number;
  fluency_score: number;
}

export interface StudentDashboardPresentationTrendPoint {
  id: string;
  title: string;
  date_label: string;
  created_at: string | null;
  overall_score: number;
  words_per_minute: number;
  fillers_count: number;
  eye_contact_percent: number;
  posture_score: number;
}

export interface StudentDashboardRecentSession {
  id: string;
  title: string;
  status: 'processing' | 'completed' | 'failed' | string;
  overall_score: number | null;
  duration_seconds: number;
  words_per_minute: number | null;
  created_at: string | null;
}

export interface StudentDashboardPresentationAnalytics {
  total_sessions: number;
  completed_sessions: number;
  practice_duration_minutes: number;
  average_score: number;
  latest_score: number | null;
  score_delta: number | null;
  avg_wpm: number;
  avg_fillers: number;
  latest_wpm: number | null;
  latest_fillers: number | null;
  radar: {
    average: StudentDashboardRadarScores;
    latest: StudentDashboardRadarScores;
  };
  trend: StudentDashboardPresentationTrendPoint[];
  recent_sessions: StudentDashboardRecentSession[];
  top_improvement_tip: string | null;
}

export interface StudentDashboardDailyGoal {
  id: string;
  title: string;
  current: number;
  target: number;
  unit: string;
  completed: boolean;
}

export interface StudentDashboardAchievement {
  id: string;
  name: string;
  icon: string;
  unlocked_at: string | null;
}

export interface StudentDashboardData {
  days: DashboardDays;
  overview: StudentDashboardOverview;
  activity_series: StudentDashboardActivityPoint[];
  this_week: StudentDashboardWeekDay[];
  courses_progress: StudentDashboardCourseProgress[];
  presentation_analytics: StudentDashboardPresentationAnalytics;
  daily_goals: StudentDashboardDailyGoal[];
  achievements: StudentDashboardAchievement[];
  generated_at: string;
  today: string;
}

export function studentDashboardQueryKey(days: DashboardDays) {
  return ['learning', 'dashboard', days] as const;
}

export function useStudentDashboardQuery(days: DashboardDays = 14, enabled = true) {
  return useQuery({
    queryKey: studentDashboardQueryKey(days),
    enabled,
    queryFn: async () => {
      const response = await apiClient.get<{ data: StudentDashboardData }>(
        endpoints.learning.dashboard,
        { params: { days } },
      );
      return response.data.data;
    },
    staleTime: 30_000,
    placeholderData: keepPreviousData,
  });
}
