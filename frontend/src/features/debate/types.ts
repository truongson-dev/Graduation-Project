export type DebateLanguage = 'vi' | 'en';
export type DebateSide = 'pro' | 'con';
export type DebateSpeaker = 'learner' | 'ai';
export type DebateTurnPhase = 'opening' | 'rebuttal' | 'closing';
export type DebateDifficulty = 'easy' | 'medium' | 'hard';
export type DebateTurnStatus = 'pending' | 'generating' | 'completed' | 'skipped' | 'failed';
export type DebateSessionStatus =
  | 'preparing'
  | 'in_progress'
  | 'judging'
  | 'completed'
  | 'failed'
  | 'cancelled';

export interface PaginationMeta {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
  from?: number | null;
  to?: number | null;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: PaginationMeta;
  links?: Record<string, unknown>;
}

export interface DebateTopic {
  id: number;
  title: string;
  description: string | null;
  language: DebateLanguage;
  category: string | null;
  difficulty: DebateDifficulty;
}

export interface DebateRubricLevel {
  min: number;
  max: number;
  label: string;
  description: string;
}

export interface DebateRubricCriterion {
  key: string;
  label: string;
  description: string;
  levels: DebateRubricLevel[];
}

export interface DebateScoreBand {
  key: string;
  label: string;
  min: number;
  max: number;
}

export interface DebateRubric {
  max_criterion_score: number;
  criteria: DebateRubricCriterion[];
  bands: DebateScoreBand[];
}

export interface DebateScriptTurn {
  index: number;
  phase: DebateTurnPhase;
  side: DebateSide;
  duration_seconds: number;
}

export interface DebateTimerModeConfig {
  prep_seconds: number;
  turn_seconds: Record<DebateTurnPhase, number>;
  inactivity_cancel_minutes: number;
}

export interface DebateConfig {
  enabled: boolean;
  input_modes: string[];
  languages: string[];
  timer: {
    text: DebateTimerModeConfig;
    voice: DebateTimerModeConfig;
  };
  xp: {
    completion: number;
    bonus: number;
    bonus_threshold: number;
    daily_max_sessions: number;
    min_valid_turn_chars: number;
  };
  limits: {
    min_topic_chars: number;
    max_topic_chars: number;
    max_input_chars: number;
    max_sessions_per_day: number;
    max_turns: number;
  };
  rubric: DebateRubric;
  script: DebateScriptTurn[];
  prompt_version: string;
  rubric_version: string;
}

export interface DebateTurn {
  id: number;
  turn_index: number;
  phase: DebateTurnPhase;
  side: DebateSide;
  speaker: DebateSpeaker;
  content: string | null;
  status: DebateTurnStatus;
  started_at: string | null;
  deadline_at: string | null;
  completed_at: string | null;
  duration_seconds: number | null;
  was_overtime: boolean;
  moderation_flags: string[] | null;
  model: string | null;
  latency_ms: number | null;
  error_message: string | null;
  remaining_seconds: number | null;
}

export interface DebateCriterionReport {
  label?: string;
  score: number;
  comment: string;
}

export interface DebateTurnComment {
  turn_index: number;
  quote: string;
  highlight: string;
  suggestion: string;
}

export interface DebateFallacy {
  turn_index: number;
  type: string;
  quote: string;
  explanation: string;
  fix: string;
}

export interface DebateXpReport {
  awarded: number;
  base: number;
  reason_code: string | null;
  reason: string | null;
}

export interface DebateReport {
  summary: string;
  overall_score: number;
  score_band: DebateScoreBand;
  criteria: Record<string, DebateCriterionReport>;
  strengths: string[];
  improvements: string[];
  actionable_tips: string[];
  turn_comments: DebateTurnComment[];
  fallacies: DebateFallacy[];
  rewrite_suggestion: string;
  time_management_comment: string;
  rubric_note: string;
  rubric_version: string;
  prompt_version: string;
  judge_model: string | null;
  invalid_quotes_dropped: number;
  evaluated_at: string;
  xp: DebateXpReport;
}

export interface DebateSession {
  id: string;
  user_id: number;
  topic_id: number | null;
  topic_text: string;
  topic_source: 'bank' | 'custom';
  language: DebateLanguage;
  learner_side: DebateSide;
  input_mode: string;
  status: DebateSessionStatus;
  current_turn_index: number;
  current_actor: string | null;
  prep_ends_at: string | null;
  prep_remaining_seconds: number;
  started_at: string | null;
  last_activity_at: string | null;
  judging_started_at: string | null;
  completed_at: string | null;
  overall_score: number | null;
  score_band: string | null;
  scores: Record<string, number | null>;
  strengths: string[] | null;
  improvements: string[] | null;
  actionable_tips: string[] | null;
  report: DebateReport | null;
  rubric_version: string | null;
  prompt_version: string | null;
  judge_model: string | null;
  xp_awarded: number;
  xp_awarded_at: string | null;
  error_message: string | null;
  created_at: string | null;
  updated_at: string | null;
  turns: DebateTurn[];
}

export interface DebateSseMetaEvent {
  type: 'meta';
  session_id: string;
  turn_index: number;
}

export interface DebateSseTextDeltaEvent {
  type: 'text_delta';
  delta: string;
}

export interface DebateSseDoneEvent {
  type: 'done';
  turn: DebateTurn;
  next_actor: string | null;
  session_status: DebateSessionStatus;
}

export interface DebateSseErrorEvent {
  type: 'error';
  code: string;
  message: string;
  retryable: boolean;
}

export type DebateSseEvent =
  | DebateSseMetaEvent
  | DebateSseTextDeltaEvent
  | DebateSseDoneEvent
  | DebateSseErrorEvent;

export interface AdminDebateTopic extends DebateTopic {
  is_active: boolean;
  created_by: number | null;
  creator: { id: number; name: string; email: string } | null;
  created_at: string | null;
  updated_at: string | null;
  deleted_at: string | null;
}

export interface AdminDebateSession extends DebateSession {
  turns_count: number;
  user: { id: number; name: string; email: string; avatar_url?: string | null } | null;
  student: { id: number; name: string; email: string; avatar_url?: string | null } | null;
}

export interface AdminDebateSessionStats {
  total: number;
  completed: number;
  preparing: number;
  in_progress: number;
  judging: number;
  failed: number;
  cancelled: number;
  completion_rate: number;
  failure_rate: number;
  average_score: number;
  xp_awarded_total: number;
  status_distribution: Array<{ status: string; count: number }>;
  score_band_distribution: Array<{ key: string; label: string; count: number }>;
  language_distribution: Array<{ language: string; count: number }>;
  trend: Array<{ date: string; total: number; completed: number; failed: number }>;
  top_topics: Array<{ topic_text: string; count: number }>;
  ai_usage: { calls: number; cost_usd: number };
}

export const PHASE_LABELS: Record<DebateTurnPhase, string> = {
  opening: 'Mở bài',
  rebuttal: 'Phản biện',
  closing: 'Kết luận',
};

export const SIDE_LABELS: Record<DebateSide, string> = {
  pro: 'Ủng hộ (Pro)',
  con: 'Phản đối (Con)',
};

export const DIFFICULTY_LABELS: Record<string, string> = {
  easy: 'Dễ',
  medium: 'Trung bình',
  hard: 'Khó',
};

export const SESSION_STATUS_LABELS: Record<DebateSessionStatus, string> = {
  preparing: 'Đang chuẩn bị',
  in_progress: 'Đang tranh biện',
  judging: 'AI đang chấm điểm',
  completed: 'Hoàn thành',
  failed: 'Chấm điểm thất bại',
  cancelled: 'Đã hủy',
};
