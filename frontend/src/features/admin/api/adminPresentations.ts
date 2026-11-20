import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, apiUrl, endpoints } from '@/core/api/client';
import type { PaginationMeta } from '../components/PaginationBar';
import type { RadarDataPoint } from '@/features/presentation/components/PresentationRadarChart';

export type PresentationSessionStatus = 'pending' | 'processing' | 'completed' | 'failed' | string;

export interface PresentationUserRef {
  id?: number;
  name?: string;
  email?: string;
  avatar_url?: string | null;
}

export interface AdminPresentationSession {
  id: string;
  user_id?: number;
  title: string;
  status: PresentationSessionStatus;
  error_message?: string | null;
  slide_content?: string | null;
  duration_seconds?: number;
  audio_duration_seconds?: number;
  audio_path?: string | null;
  audio_url?: string | null;
  audio_stream_url?: string | null;
  overall_score?: number | null;
  words_per_minute?: number | null;
  fillers_count?: number | null;
  eye_contact_percent?: number | null;
  posture_score?: number | null;
  slide_coverage_score?: number | null;
  is_reading_slides?: boolean;
  elaboration_quality?: number | null;
  voice_feedback?: string | null;
  body_language_feedback?: string | null;
  transcript?: string | null;
  strengths?: string[];
  improvements?: string[];
  actionable_tips?: string[];
  instructor_notes?: string | null;
  instructor_feedback_at?: string | null;
  reviewed_by_id?: number | null;
  created_at?: string | null;
  updated_at?: string | null;
  user?: PresentationUserRef | null;
  student?: PresentationUserRef | null;
  reviewed_by?: PresentationUserRef | null;
  reviewedBy?: PresentationUserRef | null;
  radar_metrics?: RadarDataPoint[];
}

export interface AdminPresentationsQueryParams {
  search?: string;
  student?: string;
  status?: string;
  min_score?: number;
  max_score?: number;
  date_from?: string;
  date_to?: string;
  page?: number;
  per_page?: number;
}

export interface AdminPresentationsResponse {
  data: AdminPresentationSession[];
  meta: PaginationMeta;
  links?: Record<string, unknown>;
}

export interface SubmitInstructorFeedbackInput {
  id: string;
  instructor_notes: string;
}

const DEFAULT_PRESENTATION_PARAMS: AdminPresentationsQueryParams = {};

/**
 * Returns absolute backend URL for streaming/playing recorded presentation audio.
 */
export function getAdminPresentationAudioUrl(id: string): string {
  if (!id) return '';
  return apiUrl(endpoints.admin.presentationAudio(id));
}

/**
 * Query presentation sessions across all students with filters and pagination.
 */
export function useAdminPresentations(
  params: AdminPresentationsQueryParams = DEFAULT_PRESENTATION_PARAMS,
) {
  return useQuery({
    queryKey: ['admin', 'presentations', params],
    queryFn: async () => {
      const response = await api.get<AdminPresentationsResponse>(endpoints.admin.presentations, {
        params,
      });
      return response.data;
    },
    staleTime: 30_000,
  });
}

/**
 * Query detailed information of a single presentation session.
 */
export function useAdminPresentationDetail(id: string | null | undefined) {
  return useQuery({
    queryKey: ['admin', 'presentations', id],
    queryFn: async () => {
      if (!id) throw new Error('Presentation ID is required');
      const response = await api.get<{ data: AdminPresentationSession }>(
        endpoints.admin.presentation(id),
      );
      return response.data?.data ?? response.data;
    },
    enabled: typeof id === 'string' && id.length > 0,
    staleTime: 30_000,
  });
}

/**
 * Submit instructor feedback & notes for a student's presentation session.
 */
export function useSubmitInstructorFeedback() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, instructor_notes }: SubmitInstructorFeedbackInput) => {
      const response = await api.patch(endpoints.admin.presentationFeedback(id), {
        instructor_notes,
      });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'presentations'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'presentations', variables.id] });
    },
  });
}

/**
 * Trigger an AI re-evaluation retry for a presentation session.
 */
export function useRetryAdminPresentationAi() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await api.post(endpoints.admin.presentationRetry(id));
      return response.data;
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'presentations'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'presentations', id] });
    },
  });
}
