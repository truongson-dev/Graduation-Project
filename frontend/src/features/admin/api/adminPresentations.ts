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
  created_at?: string | null;
  updated_at?: string | null;
  user?: PresentationUserRef | null;
  student?: PresentationUserRef | null;
  radar_metrics?: RadarDataPoint[];
  has_slide_content?: boolean;
  audio_available?: boolean;
  started_processing_at?: string | null;
  language?: string;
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

export interface AdminPresentationStatsParams {
  search?: string;
  student?: string;
  min_score?: number;
  max_score?: number;
  date_from?: string;
  date_to?: string;
  days?: 7 | 14 | 30;
}

export interface AdminPresentationStats {
  total: number;
  completed: number;
  processing: number;
  pending: number;
  failed: number;
  completion_rate: number;
  failure_rate: number;
  average_score: number;
  average_wpm: number;
  average_fillers: number;
  average_duration_seconds: number;
  with_audio: number;
  with_slide: number;
  status_distribution: Array<{ status: string; count: number }>;
  score_distribution: Array<{ label: string; count: number }>;
  trend: Array<{ date: string; total: number; completed: number; failed: number }>;
  top_students: Array<{
    user_id: number;
    name: string;
    email: string;
    avatar_url?: string | null;
    sessions_count: number;
    completed_count: number;
    average_score: number;
  }>;
}

export interface BulkRetryResponse {
  message: string;
  data: {
    retried: string[];
    skipped: Array<{ id: string; reason: string }>;
    retried_count: number;
    skipped_count: number;
  };
}

export interface AdminPresentationsResponse {
  data: AdminPresentationSession[];
  meta: PaginationMeta;
  links?: Record<string, unknown>;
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
    refetchInterval: (query) => {
      const sessions = query.state.data?.data;
      if (
        sessions?.some((session) => session.status === 'processing' || session.status === 'pending')
      ) {
        return 5_000;
      }
      return false;
    },
  });
}

/**
 * Query aggregated statistics for admin presentation management.
 */
export function useAdminPresentationStats(params: AdminPresentationStatsParams = {}) {
  return useQuery({
    queryKey: ['admin', 'presentations', 'stats', params],
    queryFn: async () => {
      const response = await api.get<{ data: AdminPresentationStats }>(
        endpoints.admin.presentationStats,
        { params },
      );
      return response.data.data;
    },
    staleTime: 30_000,
    refetchInterval: (query) => {
      const stats = query.state.data;
      if (stats && (stats.processing > 0 || stats.pending > 0)) {
        return 10_000;
      }
      return false;
    },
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
    refetchInterval: (query) => {
      const session = query.state.data;
      if (session?.status === 'processing' || session?.status === 'pending') {
        return 4_000;
      }
      return false;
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
      const response = await api.post<{ message: string; data: AdminPresentationSession }>(
        endpoints.admin.presentationRetry(id),
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'presentations'] });
    },
  });
}

/**
 * Delete a presentation session, optionally recording a reason.
 */
export function useDeleteAdminPresentation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason?: string }) => {
      const trimmedReason = reason?.trim();
      const response = await api.delete<{ message: string }>(endpoints.admin.presentation(id), {
        data: trimmedReason ? { reason: trimmedReason } : undefined,
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'presentations'] });
    },
  });
}

/**
 * Bulk retry AI evaluation for multiple presentation sessions.
 */
export function useBulkRetryAdminPresentations() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      const response = await api.post<BulkRetryResponse>(endpoints.admin.presentationBulkRetry, {
        ids,
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'presentations'] });
    },
  });
}

function filenameFromContentDisposition(header?: string | null): string | null {
  if (!header) return null;

  const utf8Match = header.match(/filename\*\s*=\s*(?:UTF-8''|utf-8'')([^;]+)/i);
  if (utf8Match?.[1]) {
    const raw = utf8Match[1].trim().replace(/^"|"$/g, '');
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  }

  const quotedMatch = header.match(/filename\s*=\s*"([^"]+)"/i);
  if (quotedMatch?.[1]) {
    return quotedMatch[1].trim();
  }

  const bareMatch = header.match(/filename\s*=\s*([^;]+)/i);
  if (bareMatch?.[1]) {
    return bareMatch[1].trim().replace(/^"|"$/g, '');
  }

  return null;
}

/**
 * Download filtered presentation sessions as a CSV file.
 * Returns the filename used for the download.
 */
export async function downloadAdminPresentationsCsv(
  params: AdminPresentationsQueryParams,
): Promise<string> {
  const cleanedParams: Record<string, string | number> = {};

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      cleanedParams[key] = value as string | number;
    }
  }

  const response = await api.get(endpoints.admin.presentationExport, {
    params: cleanedParams,
    responseType: 'blob',
  });

  const headers = response.headers as Record<string, string | undefined> | undefined;
  const disposition = headers?.['content-disposition'] ?? headers?.['Content-Disposition'];
  const fallbackDate = new Date().toISOString().slice(0, 10);
  const filename =
    filenameFromContentDisposition(disposition) || `phien-thuyet-trinh-${fallbackDate}.csv`;

  if (typeof document !== 'undefined' && typeof URL !== 'undefined') {
    const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = filename;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
  }

  return filename;
}
