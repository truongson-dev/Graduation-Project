import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { api } from '@/core/api/client';
import { streamDebateTurn, useDebateSession } from './debate';
import type { DebateSession, DebateSseEvent } from '../types';
import type { ReactNode } from 'react';

vi.mock('@/core/api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/core/api/client')>();
  return {
    ...actual,
    ensureCsrfCookie: vi.fn().mockResolvedValue(undefined),
    readCookie: vi.fn().mockReturnValue('csrf-token'),
    api: {
      ...actual.api,
      get: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
    },
  };
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('streamDebateTurn', () => {
  it('parses SSE meta, delta, and done frames from a streamed response', async () => {
    const encoder = new TextEncoder();
    const frames = [
      { type: 'meta', session_id: 'sess-1', turn_index: 2 },
      { type: 'text_delta', delta: 'Xin ' },
      { type: 'text_delta', delta: 'chào' },
      {
        type: 'done',
        turn: { turn_index: 2, status: 'completed' },
        next_actor: 'learner',
        session_status: 'in_progress',
      },
    ];
    const body = frames.map((frame) => `data: ${JSON.stringify(frame)}\n\n`).join('');
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode(body));
        controller.close();
      },
    });

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(stream, {
        status: 200,
        headers: { 'Content-Type': 'text/event-stream' },
      }),
    );
    vi.stubGlobal('fetch', fetchMock);

    const events: DebateSseEvent[] = [];
    await streamDebateTurn('sess-1', { onEvent: (event) => events.push(event) });

    expect(events.map((event) => event.type)).toEqual([
      'meta',
      'text_delta',
      'text_delta',
      'done',
    ]);
    expect(events[1]).toEqual({ type: 'text_delta', delta: 'Xin ' });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/debate/sessions/sess-1/turns/stream'),
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    );
  });

  it('throws a DebateApiError with the backend message on non-stream errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ message: 'AI đang bận. Vui lòng thử lại.' }), {
          status: 503,
          headers: { 'Content-Type': 'application/json' },
        }),
      ),
    );

    await expect(
      streamDebateTurn('sess-1', { onEvent: () => undefined }),
    ).rejects.toMatchObject({
      message: 'AI đang bận. Vui lòng thử lại.',
      status: 503,
    });
  });
});

describe('useDebateSession', () => {
  it('polls while the session is judging', async () => {
    const session = { id: 'sess-1', status: 'judging', turns: [] } as unknown as DebateSession;
    const getMock = vi.mocked(api.get).mockResolvedValue({ data: { data: session } } as never);

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );

    const { unmount } = renderHook(() => useDebateSession('sess-1'), { wrapper });

    await waitFor(() => expect(getMock).toHaveBeenCalledTimes(1));

    await waitFor(() => expect(getMock.mock.calls.length).toBeGreaterThanOrEqual(2), {
      timeout: 5000,
    });

    unmount();
  });
});
