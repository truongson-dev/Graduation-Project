import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, endpoints } from '@/core/api/client';
import type {
  AdminDebateSession,
  AdminDebateSessionStats,
  AdminDebateTopic,
  PaginatedResponse,
} from '@/features/debate/types';

export interface AdminDebateTopicsParams {
  language?: string;
  category?: string;
  difficulty?: string;
  is_active?: boolean | number | string;
  q?: string;
  trashed?: 'without' | 'with' | 'only';
  page?: number;
  per_page?: number;
}

export interface AdminDebateTopicPayload {
  title: string;
  description?: string | null;
  language: 'vi' | 'en';
  category?: string | null;
  difficulty?: 'easy' | 'medium' | 'hard';
  is_active?: boolean;
}

export interface AdminDebateSessionsParams {
  status?: string;
  language?: string;
  side?: string;
  score_band?: string;
  topic_id?: number;
  search?: string;
  min_score?: number;
  max_score?: number;
  date_from?: string;
  date_to?: string;
  days?: 7 | 14 | 30;
  page?: number;
  per_page?: number;
}

export interface BulkRetryDebateResponse {
  message: string;
  data: {
    retried: string[];
    skipped: Array<{ id: string; reason: string }>;
    retried_count: number;
    skipped_count: number;
  };
}

const debateTopicsKey = ['admin', 'debate', 'topics'] as const;
const debateSessionsKey = ['admin', 'debate', 'sessions'] as const;

export function useAdminDebateTopics(params: AdminDebateTopicsParams = {}) {
  return useQuery({
    queryKey: [...debateTopicsKey, params],
    queryFn: async () => {
      const response = await api.get<PaginatedResponse<AdminDebateTopic>>(
        endpoints.admin.debateTopics,
        { params },
      );
      return response.data;
    },
    staleTime: 15_000,
  });
}

export function useCreateAdminDebateTopic() {
  const queryClient = useQueryClient();

  return useMutation<AdminDebateTopic, Error, AdminDebateTopicPayload>({
    mutationFn: async (payload) => {
      const response = await api.post<{ data: AdminDebateTopic; message: string }>(
        endpoints.admin.debateTopics,
        payload,
      );
      return response.data.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: debateTopicsKey });
    },
  });
}

export function useUpdateAdminDebateTopic() {
  const queryClient = useQueryClient();

  return useMutation<
    AdminDebateTopic,
    Error,
    { id: number; payload: Partial<AdminDebateTopicPayload> }
  >({
    mutationFn: async ({ id, payload }) => {
      const response = await api.patch<{ data: AdminDebateTopic; message: string }>(
        endpoints.admin.debateTopic(id),
        payload,
      );
      return response.data.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: debateTopicsKey });
    },
  });
}

export function useDeleteAdminDebateTopic() {
  const queryClient = useQueryClient();

  return useMutation<{ message: string }, Error, number>({
    mutationFn: async (id) => {
      const response = await api.delete<{ message: string }>(endpoints.admin.debateTopic(id));
      return response.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: debateTopicsKey });
    },
  });
}

export function useAdminDebateSessions(params: AdminDebateSessionsParams = {}) {
  return useQuery({
    queryKey: [...debateSessionsKey, params],
    queryFn: async () => {
      const response = await api.get<PaginatedResponse<AdminDebateSession>>(
        endpoints.admin.debateSessions,
        { params },
      );
      return response.data;
    },
    staleTime: 15_000,
    refetchInterval: (query) => {
      const sessions = query.state.data?.data;
      if (
        sessions?.some(
          (session) =>
            session.status === 'judging' ||
            session.status === 'in_progress' ||
            session.status === 'preparing',
        )
      ) {
        return 5_000;
      }
      return false;
    },
  });
}

export function useAdminDebateSessionStats(params: AdminDebateSessionsParams = {}) {
  return useQuery({
    queryKey: [...debateSessionsKey, 'stats', params],
    queryFn: async () => {
      const response = await api.get<{ data: AdminDebateSessionStats }>(
        endpoints.admin.debateSessionStats,
        { params },
      );
      return response.data.data;
    },
    staleTime: 20_000,
  });
}

export function useAdminDebateSession(id: string | null | undefined) {
  return useQuery({
    queryKey: [...debateSessionsKey, 'detail', id],
    queryFn: async () => {
      if (!id) throw new Error('Debate session ID is required');
      const response = await api.get<{ data: AdminDebateSession }>(
        endpoints.admin.debateSession(id),
      );
      return response.data.data;
    },
    enabled: typeof id === 'string' && id.length > 0,
    staleTime: 15_000,
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (status === 'judging' || status === 'in_progress' || status === 'preparing') {
        return 4_000;
      }
      return false;
    },
  });
}

export function useRetryAdminDebateSession() {
  const queryClient = useQueryClient();

  return useMutation<AdminDebateSession, Error, string>({
    mutationFn: async (id) => {
      const response = await api.post<{ message: string; data: AdminDebateSession }>(
        endpoints.admin.debateSessionRetry(id),
      );
      return response.data.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: debateSessionsKey });
    },
  });
}

export function useBulkRetryAdminDebateSessions() {
  const queryClient = useQueryClient();

  return useMutation<BulkRetryDebateResponse, Error, string[]>({
    mutationFn: async (ids) => {
      const response = await api.post<BulkRetryDebateResponse>(
        endpoints.admin.debateSessionBulkRetry,
        { ids },
      );
      return response.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: debateSessionsKey });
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
  if (quotedMatch?.[1]) return quotedMatch[1].trim();

  const bareMatch = header.match(/filename\s*=\s*([^;]+)/i);
  if (bareMatch?.[1]) return bareMatch[1].trim().replace(/^"|"$/g, '');

  return null;
}

/**
 * Download filtered debate sessions as a CSV file.
 */
export async function downloadAdminDebateSessionsCsv(
  params: AdminDebateSessionsParams,
): Promise<string> {
  const cleanedParams: Record<string, string | number> = {};

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      cleanedParams[key] = value as string | number;
    }
  }

  const response = await api.get(endpoints.admin.debateSessionExport, {
    params: cleanedParams,
    responseType: 'blob',
  });

  const headers = response.headers as Record<string, string | undefined> | undefined;
  const disposition = headers?.['content-disposition'] ?? headers?.['Content-Disposition'];
  const fallbackDate = new Date().toISOString().slice(0, 10);
  const filename =
    filenameFromContentDisposition(disposition) || `phien-phan-bien-${fallbackDate}.csv`;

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
