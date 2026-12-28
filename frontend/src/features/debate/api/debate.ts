import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  api,
  API_BASE_URL,
  endpoints,
  ensureCsrfCookie,
  readCookie,
} from '@/core/api/client';
import { parseSseStream } from '@/features/assistant/sse';
import type {
  DebateConfig,
  DebateLanguage,
  DebateSession,
  DebateSide,
  DebateSseEvent,
  DebateTopic,
  PaginatedResponse,
} from '../types';

export interface DebateTopicsParams {
  language?: DebateLanguage;
  category?: string;
  difficulty?: string;
  q?: string;
  per_page?: number;
  page?: number;
}

export interface DebateSessionsParams {
  status?: string;
  language?: string;
  per_page?: number;
  page?: number;
}

export interface CreateDebateSessionPayload {
  topic_id?: number;
  topic_text?: string;
  language: DebateLanguage;
  side: DebateSide;
}

export const debateTopicsQueryKey = ['debate', 'topics'] as const;
export const debateConfigQueryKey = ['debate', 'config'] as const;
export const debateSessionsQueryKey = ['debate', 'sessions'] as const;
export const debateSessionQueryKey = (id: string) => ['debate', 'sessions', id] as const;

export class DebateApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'DebateApiError';
  }
}

export function useDebateTopics(params: DebateTopicsParams = {}) {
  return useQuery({
    queryKey: [...debateTopicsQueryKey, params],
    queryFn: async () => {
      const response = await api.get<PaginatedResponse<DebateTopic>>(endpoints.debate.topics, {
        params,
      });
      return response.data;
    },
    staleTime: 60_000,
  });
}

export function useDebateConfig() {
  return useQuery({
    queryKey: debateConfigQueryKey,
    queryFn: async () => {
      const response = await api.get<{ data: DebateConfig }>(endpoints.debate.config);
      return response.data.data;
    },
    staleTime: 5 * 60_000,
  });
}

export function useDebateSessions(params: DebateSessionsParams = {}) {
  return useQuery({
    queryKey: [...debateSessionsQueryKey, params],
    queryFn: async () => {
      const response = await api.get<PaginatedResponse<DebateSession>>(endpoints.debate.sessions, {
        params,
      });
      return response.data;
    },
    staleTime: 15_000,
  });
}

export function useDebateSession(id: string | undefined | null) {
  return useQuery({
    queryKey: debateSessionQueryKey(id ?? 'none'),
    queryFn: async () => {
      if (!id) throw new Error('Debate session ID is required');
      const response = await api.get<{ data: DebateSession }>(endpoints.debate.session(id));
      return response.data.data;
    },
    enabled: Boolean(id),
    refetchInterval: (query) => (query.state.data?.status === 'judging' ? 2500 : false),
  });
}

export function useCreateDebateSession() {
  const queryClient = useQueryClient();

  return useMutation<DebateSession, Error, CreateDebateSessionPayload>({
    mutationFn: async (payload) => {
      const response = await api.post<{ data: DebateSession; message: string }>(
        endpoints.debate.sessions,
        payload,
      );
      return response.data.data;
    },
    onSuccess: (session) => {
      queryClient.setQueryData(debateSessionQueryKey(session.id), session);
      void queryClient.invalidateQueries({ queryKey: debateSessionsQueryKey });
    },
  });
}

function useSessionMutation<TVariables>(
  mutationFn: (variables: TVariables) => Promise<DebateSession>,
  getSessionId: (variables: TVariables) => string,
) {
  const queryClient = useQueryClient();

  return useMutation<DebateSession, Error, TVariables>({
    mutationFn,
    onSuccess: (session, variables) => {
      queryClient.setQueryData(debateSessionQueryKey(getSessionId(variables)), session);
      void queryClient.invalidateQueries({ queryKey: debateSessionsQueryKey });
    },
  });
}

export function useStartDebateSession() {
  return useSessionMutation<string>(
    async (id) => {
      const response = await api.post<{ data: DebateSession }>(endpoints.debate.start(id));
      return response.data.data;
    },
    (id) => id,
  );
}

export function useSubmitDebateTurn() {
  return useSessionMutation<{ id: string; content: string }>(
    async ({ id, content }) => {
      const response = await api.post<{ data: DebateSession }>(endpoints.debate.turns(id), {
        content,
      });
      return response.data.data;
    },
    ({ id }) => id,
  );
}

export function useSkipDebateTurn() {
  return useSessionMutation<string>(
    async (id) => {
      const response = await api.post<{ data: DebateSession }>(endpoints.debate.skipTurn(id));
      return response.data.data;
    },
    (id) => id,
  );
}

export function useCancelDebateSession() {
  return useSessionMutation<string>(
    async (id) => {
      const response = await api.post<{ data: DebateSession }>(endpoints.debate.cancel(id));
      return response.data.data;
    },
    (id) => id,
  );
}

export function useRetryDebateSession() {
  return useSessionMutation<string>(
    async (id) => {
      const response = await api.post<{ data: DebateSession }>(endpoints.debate.retry(id));
      return response.data.data;
    },
    (id) => id,
  );
}

export function useDeleteDebateSession() {
  const queryClient = useQueryClient();

  return useMutation<{ message: string }, Error, string>({
    mutationFn: async (id) => {
      const response = await api.delete<{ message: string }>(endpoints.debate.session(id));
      return response.data;
    },
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: debateSessionQueryKey(id) });
      void queryClient.invalidateQueries({ queryKey: debateSessionsQueryKey });
    },
  });
}

interface StreamDebateTurnOptions {
  signal?: AbortSignal;
  onEvent: (event: DebateSseEvent) => void;
}

/**
 * Call the debate opponent SSE endpoint using fetch and forward typed JSON frames.
 */
export async function streamDebateTurn(
  sessionId: string,
  { signal, onEvent }: StreamDebateTurnOptions,
): Promise<void> {
  await ensureCsrfCookie();

  let response = await sendStreamRequest(sessionId, signal);

  if (response.status === 419) {
    await ensureCsrfCookie(true);
    response = await sendStreamRequest(sessionId, signal);
  }

  if (!response.ok) {
    throw await toStreamApiError(response);
  }

  if (!response.body) {
    throw new DebateApiError('Máy chủ không trả về dữ liệu phản hồi.');
  }

  for await (const event of parseSseStream(response.body)) {
    onEvent(event as unknown as DebateSseEvent);
  }
}

async function sendStreamRequest(sessionId: string, signal?: AbortSignal): Promise<Response> {
  const headers: Record<string, string> = {
    Accept: 'text/event-stream',
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };

  const xsrf = readCookie('XSRF-TOKEN');
  if (xsrf) {
    headers['X-XSRF-TOKEN'] = xsrf;
  }

  return fetch(`${API_BASE_URL}${endpoints.debate.streamTurn(sessionId)}`, {
    method: 'POST',
    credentials: 'include',
    headers,
    body: JSON.stringify({}),
    signal,
  });
}

async function toStreamApiError(response: Response): Promise<DebateApiError> {
  let message = 'Không thể kết nối tới AI đối thủ. Vui lòng thử lại.';

  try {
    const data = (await response.json()) as {
      message?: string;
      errors?: Record<string, string[]>;
    };
    const firstFieldError = data.errors ? Object.values(data.errors)[0]?.[0] : undefined;
    message = firstFieldError ?? data.message ?? message;
  } catch {
    // Keep generic fallback when error body is not JSON.
  }

  return new DebateApiError(message, response.status);
}
