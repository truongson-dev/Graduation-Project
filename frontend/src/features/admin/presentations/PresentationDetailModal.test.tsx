import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { toast } from '@/components/ui/sonner';
import {
  getAdminPresentationAudioUrl,
  useAdminPresentationDetail,
  useRetryAdminPresentationAi,
  type AdminPresentationSession,
} from '../api/adminPresentations';

declare global {
  namespace Chai {
    interface Assertion {
      toBeInTheDocument(): Assertion;
    }
  }
}

expect.extend({
  toBeInTheDocument(received) {
    const pass = received !== null && received !== undefined;
    return {
      pass,
      message: () => `expected element ${pass ? 'not ' : ''}to be in document`,
    };
  },
});

vi.mock('../api/adminPresentations', () => ({
  useAdminPresentationDetail: vi.fn(),
  useRetryAdminPresentationAi: vi.fn(),
  getAdminPresentationAudioUrl: vi.fn((id: string) => `/api/v1/admin/presentations/${id}/audio`),
}));

vi.mock('@/components/ui/sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('@/features/presentation/components/PresentationWaveformPlayer', () => ({
  PresentationWaveformPlayer: ({ audioUrl }: { audioUrl: string | null }) => (
    <div data-testid="presentation-waveform-player" data-audio-url={audioUrl ?? ''} />
  ),
}));

import { PresentationDetailModal } from './PresentationDetailModal';

function makeSession(overrides: Partial<AdminPresentationSession> = {}): AdminPresentationSession {
  return {
    id: 'session-1',
    title: 'Thuyết trình sản phẩm',
    status: 'completed',
    created_at: '2026-11-19T08:30:00Z',
    language: 'vi',
    ...overrides,
  };
}

function mockDetail(
  session: AdminPresentationSession | undefined,
  overrides: Record<string, unknown> = {},
) {
  vi.mocked(useAdminPresentationDetail).mockReturnValue({
    data: session,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
    ...overrides,
  } as any);
}

beforeAll(() => {
  if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

beforeEach(() => {
  vi.mocked(useAdminPresentationDetail).mockReturnValue({
    data: undefined,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
  } as any);
  vi.mocked(useRetryAdminPresentationAi).mockReturnValue({
    mutate: vi.fn(),
    mutateAsync: vi.fn(),
    isPending: false,
  } as any);
  vi.mocked(getAdminPresentationAudioUrl).mockImplementation(
    (id: string) => `/api/v1/admin/presentations/${id}/audio`,
  );
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('PresentationDetailModal', () => {
  it('renders completed session details, transcript, feedback and slide content', () => {
    const session = makeSession({
      id: 'session-completed',
      title: 'Thuyết trình về biến đổi khí hậu',
      status: 'completed',
      student: { name: 'Nguyễn Minh Anh', email: 'minh.anh@example.com' },
      overall_score: 88,
      words_per_minute: 128,
      fillers_count: 2,
      duration_seconds: 125,
      eye_contact_percent: 84,
      posture_score: 79,
      slide_coverage_score: 82,
      transcript: 'Hôm nay ừm chúng ta sẽ cùng tìm hiểu về biến đổi khí hậu.',
      strengths: ['Mở đầu rõ ràng và thu hút'],
      improvements: ['Cần thêm ví dụ thực tế'],
      actionable_tips: ['Hít thở sâu trước khi chuyển ý'],
      slide_content: '1. Nguyên nhân\n2. Giải pháp',
      voice_feedback: 'Giọng nói truyền cảm, nhịp điệu tốt.',
      body_language_feedback: 'Cử chỉ tự nhiên, giao tiếp mắt ổn định.',
      elaboration_quality: 'Phân tích sâu sắc' as unknown as number,
      audio_url: 'https://cdn.example.com/audio.mp3',
      audio_available: true,
    });
    mockDetail(session);

    render(<PresentationDetailModal isOpen={true} onClose={vi.fn()} sessionId={session.id} />);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Thuyết trình về biến đổi khí hậu')).toBeInTheDocument();
    expect(screen.getByText('Nguyễn Minh Anh')).toBeInTheDocument();
    expect(screen.getByText(/minh\.anh@example\.com/)).toBeInTheDocument();
    expect(screen.getByText('Hoàn thành')).toBeInTheDocument();
    expect(screen.getByLabelText('Điểm tổng quan 88 trên 100')).toBeInTheDocument();

    const fillerMark = screen.getAllByText('ừm').find((element) => element.tagName === 'MARK');
    expect(fillerMark).toBeTruthy();
    expect(screen.getByText(/chúng ta sẽ cùng tìm hiểu/)).toBeInTheDocument();

    expect(screen.getByText('Mở đầu rõ ràng và thu hút')).toBeInTheDocument();
    expect(screen.getByText('Cần thêm ví dụ thực tế')).toBeInTheDocument();
    expect(screen.getByText('Mẹo: Hít thở sâu trước khi chuyển ý')).toBeInTheDocument();
    expect(screen.getByText(/1\. Nguyên nhân/)).toBeInTheDocument();

    expect(screen.getByText('Giọng nói truyền cảm, nhịp điệu tốt.')).toBeInTheDocument();
    expect(screen.getByText('Cử chỉ tự nhiên, giao tiếp mắt ổn định.')).toBeInTheDocument();
    expect(screen.getByText('Phân tích sâu sắc')).toBeInTheDocument();

    expect(screen.getByRole('button', { name: /tải bản ghi/i })).toBeInTheDocument();
    const audioLink = screen.getByRole('link', { name: /tải âm thanh/i });
    expect(audioLink.getAttribute('href')).toBe('https://cdn.example.com/audio.mp3');
    expect(screen.getByTestId('presentation-waveform-player').getAttribute('data-audio-url')).toBe(
      'https://cdn.example.com/audio.mp3',
    );
  });

  it('shows failed banner with error message and confirms AI retry', async () => {
    const retryMutate = vi.fn();
    vi.mocked(useRetryAdminPresentationAi).mockReturnValue({
      mutate: retryMutate,
      mutateAsync: vi.fn(),
      isPending: false,
    } as any);

    const session = makeSession({
      id: 'session-failed',
      status: 'failed',
      error_message: 'Không tìm thấy tệp âm thanh của phiên.',
      overall_score: null,
    });
    mockDetail(session);

    render(<PresentationDetailModal isOpen={true} onClose={vi.fn()} sessionId={session.id} />);

    const alert = screen.getByRole('alert');
    expect(alert).toBeInTheDocument();
    expect(screen.getByText('Không tìm thấy tệp âm thanh của phiên.')).toBeInTheDocument();

    fireEvent.click(within(alert).getByRole('button', { name: /chấm lại ai/i }));

    const confirmDialog = screen.getByRole('alertdialog');
    expect(
      within(confirmDialog).getByText('Chấm lại phiên thuyết trình bằng AI?'),
    ).toBeInTheDocument();

    fireEvent.click(within(confirmDialog).getByRole('button', { name: /chấm lại ai/i }));

    expect(retryMutate).toHaveBeenCalledTimes(1);
    expect(retryMutate.mock.calls[0]?.[0]).toBe('session-failed');

    const callbacks = retryMutate.mock.calls[0]?.[1] as
      | { onSuccess?: (response: { message: string }) => void }
      | undefined;

    await act(async () => {
      callbacks?.onSuccess?.({ message: 'Đã gửi yêu cầu chấm lại AI thành công.' });
    });

    expect(toast.success).toHaveBeenCalledWith('Đã gửi yêu cầu chấm lại AI thành công.');
    expect(screen.queryByRole('alertdialog')).toBeNull();
  });

  it('shows processing banner and builds fallback radar metrics when radar_metrics is missing', () => {
    const session = makeSession({
      id: 'session-processing',
      status: 'processing',
      started_processing_at: '2026-11-19T09:00:00Z',
      overall_score: 70,
      slide_coverage_score: 80,
      words_per_minute: 120,
      eye_contact_percent: 90,
      posture_score: 60,
      audio_available: false,
    });
    mockDetail(session);

    render(<PresentationDetailModal isOpen={true} onClose={vi.fn()} sessionId={session.id} />);

    expect(screen.getByText('AI đang phân tích bài thuyết trình...')).toBeInTheDocument();
    expect(screen.getByText('Đang chấm AI')).toBeInTheDocument();
    expect(screen.getByText(/tự động cập nhật/)).toBeInTheDocument();
    expect(screen.getByText('Chưa có bản ghi âm')).toBeInTheDocument();
    expect(screen.getByTestId('presentation-waveform-player').getAttribute('data-audio-url')).toBe(
      '',
    );

    expect(screen.getByText('Bao quát').parentElement?.textContent).toContain('80');
    expect(screen.getByText('Diễn giải').parentElement?.textContent).toContain('70');
    expect(screen.getByText('Giọng nói').parentElement?.textContent).toContain('75');
    expect(screen.getByText('Ánh mắt').parentElement?.textContent).toContain('90');
    expect(screen.getByText('Tư thế').parentElement?.textContent).toContain('60');
  });

  it('returns null when modal is closed', () => {
    const { container } = render(
      <PresentationDetailModal isOpen={false} onClose={vi.fn()} sessionId="session-x" />,
    );

    expect(container.firstChild).toBeNull();
    expect(useAdminPresentationDetail).toHaveBeenCalledWith(null);
  });

  it('shows a loading skeleton when no session is available and detail is pending', () => {
    vi.mocked(useAdminPresentationDetail).mockReturnValue({
      data: undefined,
      isPending: true,
      isError: false,
      refetch: vi.fn(),
    } as any);

    render(<PresentationDetailModal isOpen={true} onClose={vi.fn()} sessionId="session-loading" />);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Chi tiết phiên thuyết trình')).toBeInTheDocument();
    expect(screen.getByLabelText('Đang tải chi tiết phiên thuyết trình')).toBeInTheDocument();
    expect(screen.getByText('Đang tải dữ liệu bài thuyết trình...')).toBeInTheDocument();
  });

  it('renders initialSession immediately while detail is still loading', () => {
    const initialSession = makeSession({
      id: 'session-initial',
      title: 'Phiên tạm từ danh sách',
      status: 'completed',
      student: { name: 'Trần Thu Hà' },
      overall_score: 75,
    });
    vi.mocked(useAdminPresentationDetail).mockReturnValue({
      data: undefined,
      isPending: true,
      isError: false,
      refetch: vi.fn(),
    } as any);

    render(
      <PresentationDetailModal
        isOpen={true}
        onClose={vi.fn()}
        sessionId={initialSession.id}
        initialSession={initialSession}
      />,
    );

    expect(screen.getByText('Phiên tạm từ danh sách')).toBeInTheDocument();
    expect(screen.getByText('Trần Thu Hà')).toBeInTheDocument();
    expect(screen.getByLabelText('Điểm tổng quan 75 trên 100')).toBeInTheDocument();
    expect(screen.queryByLabelText('Đang tải chi tiết phiên thuyết trình')).toBeNull();
  });
});
