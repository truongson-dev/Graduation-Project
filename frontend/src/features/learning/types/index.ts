export type LessonType = 'theory' | 'quiz' | 'writing' | 'video' | 'postcard' | 'document';

export type LessonProgressStatus = 'locked' | 'unlocked' | 'in_progress' | 'passed' | 'failed';

export type SectionStatus = 'complete' | 'current' | 'locked';

export interface QuizQuestion {
  text: string;
  options: string[];
  explanation?: string;
}

export type LeaderboardPeriodApi = 'week' | 'month' | 'all';

export interface QuizResult {
  question_index: number;
  correct: boolean;
  correct_answer?: unknown;
  explanation?: string;
}

export interface AiFeedback {
  summary: string;
  strengths: string[];
  improvements: string[];
}

/**
 * Learner-safe exercise question returned by the API. Correct answers are never
 * included before the learner submits an answer.
 */
export type ExerciseQuestion =
  | { type: 'choice'; question: string; options: string[] }
  | { type: 'true_false'; question: string }
  | { type: 'fill_blank'; question: string }
  | { type: 'arrange'; question: string; items: string[] }
  | { type: 'match'; question: string; left_items: string[]; right_items: string[] };

export interface ExerciseStartResult {
  attempt_id: number;
  total_questions: number;
  questions: ExerciseQuestion[];
  lives_count: number;
  lives_max: number;
  lives_refill_at?: string | null;
}

export interface ExerciseAnswerResult {
  question_index: number;
  correct: boolean;
  correct_answer: unknown;
  explanation: string;
  selected_answer: unknown;
  attempt_id: number;
  answered_count: number;
  correct_count: number;
  total_questions: number;
  attempt_status: 'in_progress' | 'completed' | 'out_of_lives' | string;
  is_out_of_lives: boolean;
  lives_count: number;
  lives_max: number;
  lives_refill_at?: string | null;
}

export interface LessonExerciseResult extends AttemptResult {
  exercise_attempt_id: number;
  correct_count: number;
  wrong_count: number;
  total_questions: number;
  attempt_status: string;
  lives_count: number;
  lives_max: number;
  lives_refill_at?: string | null;
  results?: Array<{
    question_index: number;
    correct: boolean;
    correct_answer?: unknown;
    explanation?: string;
  }>;
}

export interface LessonContent {
  markdown?: string;
  images?: Array<{ url: string; alt: string }>;
  attachments?: Array<{ url: string; name: string; type: string }>;
  questions?: QuizQuestion[];
  prompt?: string;
  rubric?: string;
  sample_answer?: string;
  url?: string;
  description?: string;
  review_game?: ExerciseQuestion[];
  exercise_enabled?: boolean;
  exercisable?: boolean;
  exercise_pass_threshold?: number;
}

export interface LessonSummary {
  id: number;
  title: string;
  type: LessonType;
  sort_order: number;
  pass_threshold: number;
  xp_reward: number;
  status: LessonProgressStatus;
  best_score?: number | null;
  completed_at?: string | null;
  review_game_count?: number;
  exercise_enabled?: boolean;
}

export interface SectionSummary {
  id: number;
  title: string;
  subtitle?: string | null;
  icon: string;
  sort_order: number;
  lessons_count: number;
  status: SectionStatus;
  progress: {
    completed: number;
    total: number;
  };
  lessons?: LessonSummary[];
}

export interface CourseSummary {
  id: number;
  title: string;
  slug: string;
  description?: string | null;
  sections_count: number;
  user_progress: {
    completed_sections: number;
    total_sections: number;
    percentage: number;
  };
}

export interface CourseDetail {
  id: number;
  title: string;
  slug: string;
  description?: string | null;
  sections: SectionSummary[];
  summary: {
    completed_sections: number;
    total_sections: number;
    completed_lessons: number;
    total_lessons: number;
    percentage: number;
    next_lesson?: {
      id: number;
      title: string;
      section: string;
    } | null;
  };
}

export interface SectionDetail {
  id: number;
  course_id: number;
  title: string;
  subtitle?: string | null;
  icon: string;
  sort_order: number;
  lessons: LessonSummary[];
}

export interface LessonDetail {
  id: number;
  title: string;
  type: LessonType;
  pass_threshold: number;
  xp_reward: number;
  section: {
    id: number;
    title: string;
  };
  status: LessonProgressStatus;
  best_score?: number | null;
  content: LessonContent;
}

export interface AttemptSubmission {
  answers?: number[];
  content?: string;
  completed?: boolean;
  session_id?: string;
}

export interface AttemptResult {
  attempt_id: number;
  score: number;
  passed: boolean;
  xp_earned: number;
  xp_bonus?: number;
  milestone_bonus?: number;
  results?: QuizResult[] | null;
  ai_feedback?: AiFeedback | null;
  next_lesson?: {
    id: number;
    title: string;
  } | null;
  lives_count?: number;
  lives_max?: number;
  lives_refill_at?: string | null;
}

export interface GamificationData {
  total_xp: number;
  xp_multiplier: number;
  current_streak: number;
  longest_streak: number;
  lives_count: number;
  lives_max: number;
  lives_refill_at?: string | null;
  tournament_tier: string;
  tournament_rank?: number | null;
  days_remaining?: number;
  season_ends_at?: string;
}

export interface DailyStreakDay {
  day: string;
  date: string;
  completed: boolean;
  xp: number;
}

export interface StreakData {
  current_streak: number;
  longest_streak: number;
  this_week: DailyStreakDay[];
  completed_today: boolean;
}

export interface LeaderboardRanking {
  rank: number;
  user_id: number;
  user_name: string;
  username?: string | null;
  avatar_url?: string | null;
  tier?: string;
  xp?: number;
  xp_this_week: number;
}

export interface LeaderboardData {
  tier: string;
  tier_order?: string[];
  period?: LeaderboardPeriodApi;
  period_start?: string | null;
  season_ends_at?: string;
  days_remaining?: number;
  total_participants?: number;
  next_tier?: string;
  week_start: string;
  week_end?: string;
  rankings: LeaderboardRanking[];
  user_rank: number;
  user_username?: string | null;
  user_xp?: number;
  user_xp_this_week: number;
  promotion_limit?: number;
  relegation_start?: number;
}
