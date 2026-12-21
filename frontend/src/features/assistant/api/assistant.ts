import { api, API_BASE_URL, endpoints, ensureCsrfCookie, readCookie } from '@/core/api/client';
import type {
  AssistantChatPayload,
  AssistantConversation,
  AssistantMessage,
  AssistantStreamEvent,
} from '../types';
import { parseSseStream } from '../sse';

export class AssistantApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'AssistantApiError';
  }
}

interface StreamAssistantChatOptions {
  signal?: AbortSignal;
  onEvent: (event: AssistantStreamEvent) => void;
}

/**
 * Send a chat message and consume the backend SSE stream using fetch (axios cannot stream in browsers).
 */
export async function streamAssistantChat(
  payload: AssistantChatPayload,
  { signal, onEvent }: StreamAssistantChatOptions,
): Promise<void> {
  await ensureCsrfCookie();

  let response = await sendChatRequest(payload, signal);

  if (response.status === 419) {
    await ensureCsrfCookie(true);
    response = await sendChatRequest(payload, signal);
  }

  if (!response.ok) {
    throw await toApiError(response);
  }

  if (!response.body) {
    throw new AssistantApiError('Máy chủ không trả về dữ liệu phản hồi.');
  }

  for await (const event of parseSseStream(response.body)) {
    onEvent(event as AssistantStreamEvent);
  }
}

async function sendChatRequest(
  payload: AssistantChatPayload,
  signal?: AbortSignal,
): Promise<Response> {
  const headers: Record<string, string> = {
    Accept: 'text/event-stream',
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };

  const xsrf = readCookie('XSRF-TOKEN');
  if (xsrf) {
    headers['X-XSRF-TOKEN'] = xsrf;
  }

  return fetch(`${API_BASE_URL}${endpoints.ai.chat}`, {
    method: 'POST',
    credentials: 'include',
    headers,
    body: JSON.stringify(payload),
    signal,
  });
}

async function toApiError(response: Response): Promise<AssistantApiError> {
  let message = 'Không thể kết nối tới trợ lý AI. Vui lòng thử lại.';

  try {
    const data = (await response.json()) as {
      message?: string;
      errors?: Record<string, string[]>;
    };
    const firstFieldError = data.errors ? Object.values(data.errors)[0]?.[0] : undefined;
    message = firstFieldError ?? data.message ?? message;
  } catch {
    // Keep the generic fallback message when the error body is not JSON.
  }

  if (response.status === 429) {
    message = message || 'Bạn đang gửi quá nhiều câu hỏi. Vui lòng thử lại sau ít phút.';
  }

  return new AssistantApiError(message, response.status);
}

export async function fetchConversations(): Promise<AssistantConversation[]> {
  const response = await api.get<{ data: AssistantConversation[] }>(endpoints.ai.conversations, {
    params: { per_page: 15 },
  });

  return response.data.data;
}

export async function deleteConversation(conversationId: string): Promise<void> {
  await api.delete(endpoints.ai.conversation(conversationId));
}

export async function fetchConversationMessages(
  conversationId: string,
): Promise<AssistantMessage[]> {
  const response = await api.get<{ data: AssistantMessage[] }>(
    endpoints.ai.conversationMessages(conversationId),
    { params: { per_page: 50 } },
  );

  // The API returns messages newest-first for cursor pagination; display them oldest-first.
  return response.data.data
    .slice()
    .reverse()
    .map((message) => ({
      id: message.id,
      role: message.role === 'assistant' ? 'assistant' : 'user',
      content: message.content,
      sources: message.sources ?? [],
      artifacts: message.artifacts ?? [],
      status: 'done',
      created_at: message.created_at,
    }));
}
