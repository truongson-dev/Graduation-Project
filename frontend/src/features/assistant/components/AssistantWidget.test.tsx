import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, useLocation } from 'react-router';
import { api } from '@/core/api/client';
import { AssistantWidget } from './AssistantWidget';

vi.mock('@/features/auth/api/auth', () => ({
  useMe: () => ({ data: { id: 7, name: 'Nguyễn Văn Nam' } }),
}));

function LocationProbe() {
  const location = useLocation();

  return <div data-testid="location">{`${location.pathname}${location.search}`}</div>;
}

function renderWidget(initialPath = '/home') {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialPath]}>
        <LocationProbe />
        <AssistantWidget />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function sseResponse(frames: Record<string, unknown>[]): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      frames.forEach((frame) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(frame)}\n\n`));
      });
      controller.close();
    },
  });

  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  document.cookie = 'XSRF-TOKEN=test-token; path=/';
  window.localStorage.clear();
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  window.localStorage.clear();
});

async function sendChatMessage(text: string) {
  fireEvent.click(screen.getByRole('button', { name: 'Mở trợ lý AI' }));
  const textarea = screen.getByLabelText('Nhập câu hỏi cho trợ lý AI');
  fireEvent.change(textarea, { target: { value: text } });
  fireEvent.click(screen.getByRole('button', { name: 'Gửi tin nhắn' }));
}

describe('AssistantWidget', () => {
  it('is hidden on the live presentation page and admin area', () => {
    renderWidget('/practice/live');
    expect(screen.queryByRole('button', { name: 'Mở trợ lý AI' })).toBeNull();
    cleanup();

    renderWidget('/admin/users');
    expect(screen.queryByRole('button', { name: 'Mở trợ lý AI' })).toBeNull();
  });

  it('opens the panel, streams a formatted reply with sources, and navigates to a cited lesson', async () => {
    fetchMock.mockResolvedValue(
      sseResponse([
        { type: 'meta', conversation_id: 'conv-1' },
        {
          type: 'sources',
          sources: [
            {
              id: 11,
              type: 'lesson',
              title: 'Bài Mô hình PREP',
              url: '/courses/ky-nang-mem/learn/lesson?lesson=5',
              snippet: 'Mô hình PREP gồm 4 bước.',
            },
          ],
        },
        { type: 'text_delta', delta: 'Theo tài liệu [1], ' },
        { type: 'text_delta', delta: '**Mô hình PREP** gồm 4 bước.' },
        { type: 'done', conversation_id: 'conv-1', assistant_message_id: 'msg-1' },
      ]),
    );

    renderWidget('/home');

    fireEvent.click(screen.getByRole('button', { name: 'Mở trợ lý AI' }));

    expect(screen.getByRole('dialog')).toBeTruthy();
    expect(screen.getByText('Bạn cần giúp gì?')).toBeTruthy();
    expect(screen.getByRole('dialog').querySelector('.assistant-welcome-orb')).toBeTruthy();
    expect(screen.queryByText('Hôm nay nên học gì?')).toBeNull();
    expect(document.activeElement).toBe(screen.getByLabelText('Nhập câu hỏi cho trợ lý AI'));

    const textarea = screen.getByLabelText('Nhập câu hỏi cho trợ lý AI');
    fireEvent.change(textarea, { target: { value: 'Mô hình PREP là gì?' } });
    fireEvent.click(screen.getByRole('button', { name: 'Gửi tin nhắn' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/ai/chat');
    expect(init.method).toBe('POST');
    expect(init.credentials).toBe('include');
    expect(JSON.parse(String(init.body))).toMatchObject({
      message: 'Mô hình PREP là gì?',
      conversation_id: null,
      context: { route: '/home' },
    });

    await waitFor(() => expect(screen.getByText('Mô hình PREP').tagName).toBe('STRONG'));
    expect(screen.getByRole('dialog').textContent).toContain('Mô hình PREP gồm 4 bước.');
    expect(window.localStorage.getItem('softskill_assistant_conversation_7')).toBe('conv-1');

    const sourceButton = screen.getByRole('button', { name: /Bài Mô hình PREP/ });
    fireEvent.click(sourceButton);

    await waitFor(() =>
      expect(screen.getByTestId('location').textContent).toBe(
        '/courses/ky-nang-mem/learn/lesson?lesson=5',
      ),
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Mở trợ lý AI' })).toBeTruthy();
  });

  it('renders presentation statistics artifacts and their action link', async () => {
    fetchMock.mockResolvedValue(
      sseResponse([
        { type: 'meta', conversation_id: 'conv-stats' },
        {
          type: 'artifact',
          artifact: {
            type: 'presentation_stats',
            chart_type: 'table',
            title: 'Điểm thuyết trình (3 phiên gần nhất)',
            subtitle: 'Dữ liệu từ các phiên đã hoàn thành',
            unit: 'điểm',
            series: [{ key: 'value', label: 'Điểm tổng', unit: 'điểm' }],
            data: [
              { label: '01/12', value: 60 },
              { label: '02/12', value: 80 },
            ],
            summary: [{ label: 'Trung bình', value: '70 điểm' }],
            action: { label: 'Xem báo cáo chi tiết', url: '/practice/review' },
          },
        },
        { type: 'text_delta', delta: 'Bạn có 2 phiên gần đây.' },
        { type: 'done', conversation_id: 'conv-stats', assistant_message_id: 'msg-2' },
      ]),
    );

    renderWidget('/practice/setup');

    await sendChatMessage('Thống kê điểm thuyết trình của tôi bằng bảng');

    await waitFor(() => expect(screen.getByText('Điểm thuyết trình (3 phiên gần nhất)')).toBeTruthy());
    expect(screen.getByRole('table')).toBeTruthy();
    expect(screen.getByText('70 điểm')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Xem báo cáo chi tiết/ }));

    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/practice/review'));
  });

  it('closes on Escape and restores focus to the floating button', async () => {
    renderWidget('/home');

    const fab = screen.getByRole('button', { name: 'Mở trợ lý AI' });
    fireEvent.click(fab);
    expect(screen.getByRole('dialog')).toBeTruthy();

    fireEvent.keyDown(document, { key: 'Escape' });

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Mở trợ lý AI' })),
    );
  });

  it('restores the last conversation with its persisted sources and artifacts', async () => {
    window.localStorage.setItem('softskill_assistant_conversation_7', 'conv-old');

    const getSpy = vi.spyOn(api, 'get').mockResolvedValue({
      data: {
        data: [
          {
            id: 'm-assistant',
            role: 'assistant',
            content: 'Trả lời cũ có nguồn.',
            status: 'completed',
            created_at: null,
            sources: [
              {
                id: 1,
                type: 'lesson',
                title: 'Bài cũ',
                url: '/courses/ky-nang-mem/learn/lesson?lesson=1',
                snippet: null,
              },
            ],
            artifacts: [
              {
                id: 1,
                type: 'presentation_stats',
                payload: {
                  type: 'presentation_stats',
                  chart_type: 'table',
                  title: 'Bảng thống kê cũ',
                  series: [{ key: 'value', label: 'Điểm tổng' }],
                  data: [{ label: '01/12', value: 80 }],
                  summary: [],
                  action: { label: 'Xem báo cáo', url: '/practice/review' },
                },
              },
            ],
          },
          {
            id: 'm-user',
            role: 'user',
            content: 'Câu hỏi cũ',
            status: 'completed',
            created_at: null,
            sources: [],
            artifacts: [],
          },
        ],
      },
    } as never);

    renderWidget('/home');
    fireEvent.click(screen.getByRole('button', { name: 'Mở trợ lý AI' }));

    await waitFor(() => expect(screen.getByText('Trả lời cũ có nguồn.')).toBeTruthy());
    expect(getSpy).toHaveBeenCalledWith(
      '/ai/conversations/conv-old/messages',
      expect.objectContaining({ params: { per_page: 50 } }),
    );
    expect(screen.getByText('Bảng thống kê cũ')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Bài cũ/ })).toBeTruthy();

    const userMessage = screen.getByText('Câu hỏi cũ');
    const assistantMessage = screen.getByText('Trả lời cũ có nguồn.');
    expect(
      userMessage.compareDocumentPosition(assistantMessage) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('inserts a newline on Enter and only sends when clicking the send button', async () => {
    fetchMock.mockResolvedValue(
      sseResponse([
        { type: 'meta', conversation_id: 'conv-enter' },
        { type: 'text_delta', delta: 'Đã nhận tin nhắn.' },
        { type: 'done', conversation_id: 'conv-enter', assistant_message_id: 'msg-enter' },
      ]),
    );

    renderWidget('/home');
    fireEvent.click(screen.getByRole('button', { name: 'Mở trợ lý AI' }));

    const textarea = screen.getByLabelText('Nhập câu hỏi cho trợ lý AI');
    fireEvent.change(textarea, { target: { value: 'Dòng một' } });

    const enterEvent = new KeyboardEvent('keydown', {
      key: 'Enter',
      code: 'Enter',
      bubbles: true,
      cancelable: true,
    });
    textarea.dispatchEvent(enterEvent);

    expect(enterEvent.defaultPrevented).toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByText('AI có thể mắc lỗi, vui lòng đối chiếu lại câu trả lời.')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Gửi tin nhắn' }));

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toMatchObject({ message: 'Dòng một' });
  });

  it('deletes the active conversation from history and clears it locally', async () => {
    window.localStorage.setItem('softskill_assistant_conversation_7', 'conv-old');
    let deleted = false;

    const getSpy = vi.spyOn(api, 'get').mockImplementation((url: string) => {
      if (url === '/ai/conversations/conv-old/messages') {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 'm-assistant',
                role: 'assistant',
                content: 'Trả lời cũ',
                status: 'completed',
                created_at: null,
                sources: [],
                artifacts: [],
              },
            ],
          },
        } as never);
      }

      if (url === '/ai/conversations') {
        return Promise.resolve({
          data: {
            data: deleted
              ? []
              : [
                  {
                    id: 'conv-old',
                    title: 'Hội thoại cũ',
                    created_at: '2026-12-18T08:00:00+07:00',
                    updated_at: '2026-12-18T08:05:00+07:00',
                  },
                ],
          },
        } as never);
      }

      return Promise.reject(new Error(`Unexpected GET ${url}`));
    });

    const deleteSpy = vi.spyOn(api, 'delete').mockImplementation(() => {
      deleted = true;

      return Promise.resolve({ data: null } as never);
    });
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    renderWidget('/home');
    fireEvent.click(screen.getByRole('button', { name: 'Mở trợ lý AI' }));
    await waitFor(() => expect(screen.getByText('Trả lời cũ')).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'Lịch sử trò chuyện' }));
    await waitFor(() => expect(screen.getByRole('button', { name: /^Hội thoại cũ/ })).toBeTruthy());

    fireEvent.click(screen.getByRole('button', { name: 'Xóa cuộc trò chuyện Hội thoại cũ' }));

    await waitFor(() => expect(deleteSpy).toHaveBeenCalledWith('/ai/conversations/conv-old'));
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: /^Hội thoại cũ/ })).toBeNull(),
    );
    expect(window.localStorage.getItem('softskill_assistant_conversation_7')).toBeNull();
    expect(getSpy).toHaveBeenCalledWith(
      '/ai/conversations/conv-old/messages',
      expect.objectContaining({ params: { per_page: 50 } }),
    );
  });

  it('shows a safe error message when the backend rejects the request', async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ message: 'Trợ lý AI đang bận. Vui lòng thử lại sau.' }), {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    renderWidget('/home');
    await sendChatMessage('Chào bạn');

    await waitFor(() => expect(screen.getByText('Trợ lý AI đang bận. Vui lòng thử lại sau.')).toBeTruthy());
    expect(screen.getByText('Chào bạn')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Đóng thông báo lỗi' }));
    expect(screen.queryByText('Trợ lý AI đang bận. Vui lòng thử lại sau.')).toBeNull();
  });

  it('clears the pending conversation id when the backend discards an empty failed conversation', async () => {
    fetchMock.mockResolvedValue(
      sseResponse([
        { type: 'meta', conversation_id: 'conv-temp' },
        {
          type: 'error',
          code: 'ai_failed',
          message: 'Trợ lý AI tạm thời không phản hồi. Vui lòng thử lại.',
          conversation_id: null,
          discarded_conversation: true,
        },
      ]),
    );

    renderWidget('/home');
    await sendChatMessage('Chào bạn');

    await waitFor(() =>
      expect(screen.getByText('Trợ lý AI tạm thời không phản hồi. Vui lòng thử lại.')).toBeTruthy(),
    );
    expect(window.localStorage.getItem('softskill_assistant_conversation_7')).toBeNull();
  });

  it('stops streaming when the user clicks the stop button', async () => {
    const encoder = new TextEncoder();
    let streamController: ReadableStreamDefaultController<Uint8Array> | null = null;

    fetchMock.mockImplementation((_url: string, init?: RequestInit) => {
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          streamController = controller;
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: 'meta', conversation_id: 'conv-slow' })}\n\n`),
          );
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ type: 'text_delta', delta: 'Đang trả lời dở' })}\n\n`,
            ),
          );
        },
      });

      init?.signal?.addEventListener('abort', () => {
        try {
          streamController?.error(new DOMException('Aborted', 'AbortError'));
        } catch {
          // Stream may already be closed.
        }
      });

      return Promise.resolve(
        new Response(stream, { status: 200, headers: { 'Content-Type': 'text/event-stream' } }),
      );
    });

    renderWidget('/home');
    await sendChatMessage('Giải thích giúp tôi');

    await waitFor(() => expect(screen.getByText('Đang trả lời dở')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Dừng tạo câu trả lời' }));

    await waitFor(() => expect(screen.getByRole('button', { name: 'Gửi tin nhắn' })).toBeTruthy());
    expect(screen.getByText('Đang trả lời dở')).toBeTruthy();
  });
});
