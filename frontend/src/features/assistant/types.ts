export interface AssistantSource {
  id: number | string;
  type: 'lesson' | 'faq' | string;
  title: string;
  url?: string | null;
  snippet?: string | null;
}

export interface AssistantSeries {
  key: string;
  label: string;
  unit?: string;
}

export interface AssistantStatsPoint {
  label: string;
  value?: number;
  average?: number;
  latest?: number;
  session_id?: string;
  session_title?: string;
  [key: string]: string | number | null | undefined;
}

export interface AssistantStatsArtifact {
  type: 'presentation_stats';
  chart_type: 'line' | 'bar' | 'radar' | 'table';
  metric?: string;
  title: string;
  subtitle?: string;
  unit?: string;
  x_key?: string;
  series: AssistantSeries[];
  data: AssistantStatsPoint[];
  summary?: { label: string; value: string }[];
  empty?: boolean;
  empty_message?: string;
  lower_is_better?: boolean;
  action?: { label: string; url: string };
}

export interface AssistantArtifact {
  id?: number;
  type: string;
  payload: AssistantStatsArtifact | Record<string, unknown>;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: AssistantSource[];
  artifacts?: AssistantArtifact[];
  status?: 'streaming' | 'done' | 'error';
  created_at?: string | null;
}

export interface AssistantConversation {
  id: string;
  title: string;
  created_at: string | null;
  updated_at: string | null;
}

export interface AssistantPageContext {
  route?: string;
  mode?: 'debate';
  debate_topic?: string;
  debate_stance?: 'support' | 'oppose';
  lesson_id?: number;
  course_slug?: string;
}

export interface AssistantChatPayload {
  message: string;
  conversation_id?: string | null;
  context?: AssistantPageContext;
}

export type AssistantStreamEvent =
  | { type: 'meta'; conversation_id?: string | null }
  | { type: 'sources'; sources: AssistantSource[] }
  | { type: 'artifact'; artifact: AssistantStatsArtifact }
  | { type: 'text_delta'; delta: string }
  | {
      type: 'done';
      conversation_id?: string | null;
      assistant_message_id?: string | null;
    }
  | {
      type: 'error';
      code?: string;
      message?: string;
      conversation_id?: string | null;
      discarded_conversation?: boolean;
    }
  | { type: string; [key: string]: unknown };
