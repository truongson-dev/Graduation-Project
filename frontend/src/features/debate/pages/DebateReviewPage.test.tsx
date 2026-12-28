import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DebateReviewPage } from './DebateReviewPage';
import * as debateApi from '../api/debate';
import type { DebateReport, DebateSession, DebateTurn } from '../types';

vi.mock('@/components/layout/StudentPageLayout', () => ({
  StudentPageLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock('../api/debate', () => ({
  useDebateSession: vi.fn(),
  useRetryDebateSession: vi.fn(),
}));

const TURNS: DebateTurn[] = [
  {
    id: 1,
    turn_index: 1,
    phase: 'opening',
    side: 'pro',
    speaker: 'learner',
    content: 'Lập luận mở bài của tôi với ví dụ cụ thể.',
    status: 'completed',
    started_at: null,
    deadline_at: null,
    completed_at: null,
    duration_seconds: 62,
    was_overtime: false,
    moderation_flags: null,
    model: null,
    latency_ms: null,
    error_message: null,
    remaining_seconds: null,
  },
  {
    id: 2,
    turn_index: 2,
    phase: 'opening',
    side: 'con',
    speaker: 'ai',
    content: 'Phản hồi của AI đối thủ.',
    status: 'completed',
    started_at: null,
    deadline_at: null,
    completed_at: null,
    duration_seconds: null,
    was_overtime: false,
    moderation_flags: null,
    model: 'gemini-3.1-flash-lite',
    latency_ms: 1200,
    error_message: null,
    remaining_seconds: null,
  },
];

function makeReport(overrides: Partial<DebateReport> = {}): DebateReport {
  return {
    summary: 'Tổng quan phiên phản biện rất rõ ràng.',
    overall_score: 81,
    score_band: { key: 'strong', label: 'Tốt', min: 75, max: 89 },
    criteria: {
      logic_structure: { label: 'Lập luận & cấu trúc', score: 20, comment: 'Lập luận mạch lạc.' },
      evidence: { label: 'Dẫn chứng & độ tin cậy', score: 18, comment: 'Có ví dụ phù hợp.' },
      rebuttal: { label: 'Phản biện & hồi đáp', score: 21, comment: 'Phản biện trực diện.' },
      expression: { label: 'Diễn đạt & thái độ', score: 22, comment: 'Diễn đạt tốt.' },
    },
    strengths: ['Mở bài rõ ràng', 'Giữ thái độ tôn trọng'],
    improvements: ['Thêm dẫn chứng cụ thể'],
    actionable_tips: ['Chuẩn bị 1 phản ví dụ'],
    turn_comments: [
      {
        turn_index: 1,
        quote: 'Lập luận mở bài',
        highlight: 'Nêu luận điểm rõ ràng.',
        suggestion: 'Bổ sung ví dụ thực tế.',
      },
    ],
    fallacies: [
      {
        turn_index: 1,
        type: 'Khái quát hóa',
        quote: 'Lập luận mở bài',
        explanation: 'Kết luận hơi rộng.',
        fix: 'Giới hạn phạm vi.',
      },
    ],
    rewrite_suggestion: 'Đoạn viết lại mạnh hơn cho luận điểm yếu nhất.',
    time_management_comment: 'Bạn quản lý thời gian tốt.',
    rubric_note: 'Rubric chỉ chấm chất lượng lập luận, không fact-check số liệu.',
    rubric_version: 'debate-rubric-v1',
    prompt_version: 'debate-v1',
    judge_model: 'gemini-3.1-flash-lite',
    invalid_quotes_dropped: 0,
    evaluated_at: new Date().toISOString(),
    xp: { awarded: 30, base: 30, reason_code: null, reason: null },
    ...overrides,
  };
}

function makeSession(overrides: Partial<DebateSession> = {}): DebateSession {
  return {
    id: 'sess-1',
    user_id: 1,
    topic_id: 1,
    topic_text: 'Học sinh nên được học lập trình từ tiểu học.',
    topic_source: 'bank',
    language: 'vi',
    learner_side: 'pro',
    input_mode: 'text',
    status: 'completed',
    current_turn_index: 6,
    current_actor: null,
    prep_ends_at: null,
    prep_remaining_seconds: 0,
    started_at: new Date().toISOString(),
    last_activity_at: null,
    judging_started_at: null,
    completed_at: new Date().toISOString(),
    overall_score: 81,
    score_band: 'strong',
    scores: {
      logic_structure: 20,
      evidence: 18,
      rebuttal: 21,
      expression: 22,
    },
    strengths: ['Mở bài rõ ràng'],
    improvements: ['Thêm dẫn chứng cụ thể'],
    actionable_tips: ['Chuẩn bị 1 phản ví dụ'],
    report: makeReport(),
    rubric_version: 'debate-rubric-v1',
    prompt_version: 'debate-v1',
    judge_model: 'gemini-3.1-flash-lite',
    xp_awarded: 30,
    xp_awarded_at: new Date().toISOString(),
    error_message: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    turns: TURNS,
    ...overrides,
  };
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={['/practice/debate/sess-1/review']}>
        <Routes>
          <Route path="/practice/debate/:id/review" element={<DebateReviewPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

function mockSession(session: DebateSession) {
  const retryMutate = vi.fn().mockResolvedValue(session);
  vi.mocked(debateApi.useDebateSession).mockReturnValue({
    data: session,
    isLoading: false,
    isError: false,
  } as unknown as ReturnType<typeof debateApi.useDebateSession>);
  vi.mocked(debateApi.useRetryDebateSession).mockReturnValue({
    mutateAsync: retryMutate,
    isPending: false,
  } as unknown as ReturnType<typeof debateApi.useRetryDebateSession>);
  return { retryMutate };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('DebateReviewPage', () => {
  it('shows the analyzing screen while judging', () => {
    mockSession(makeSession({ status: 'judging', report: null }));

    renderPage();

    expect(screen.getByText(/AI đang phân tích phiên tranh biện/i)).toBeTruthy();
  });

  it('renders all criteria, report sections, transcript, XP, and no winner/loser result', () => {
    mockSession(makeSession());

    renderPage();

    expect(screen.getByText('81')).toBeTruthy();
    expect(screen.getAllByText('Tốt').length).toBeGreaterThan(0);
    expect(screen.getByText('Lập luận & cấu trúc')).toBeTruthy();
    expect(screen.getByText('Dẫn chứng & độ tin cậy')).toBeTruthy();
    expect(screen.getByText('Phản biện & hồi đáp')).toBeTruthy();
    expect(screen.getByText('Diễn đạt & thái độ')).toBeTruthy();
    expect(screen.getByText('Tổng quan phiên phản biện rất rõ ràng.')).toBeTruthy();
    expect(screen.getAllByText('Mở bài rõ ràng').length).toBeGreaterThan(0);
    expect(screen.getByText('Thêm dẫn chứng cụ thể')).toBeTruthy();
    expect(screen.getByText('Chuẩn bị 1 phản ví dụ')).toBeTruthy();
    expect(screen.getByText(/Nêu luận điểm rõ ràng/i)).toBeTruthy();
    expect(screen.getByText('Khái quát hóa')).toBeTruthy();
    expect(screen.getByText('Đoạn viết lại mạnh hơn cho luận điểm yếu nhất.')).toBeTruthy();
    expect(screen.getByText('Bạn quản lý thời gian tốt.')).toBeTruthy();
    expect(screen.getByText('+30 XP')).toBeTruthy();
    expect(screen.getByText('Bản ghi hội thoại')).toBeTruthy();
    expect(screen.getByText('Lập luận mở bài của tôi với ví dụ cụ thể.')).toBeTruthy();
    expect(screen.getAllByText(/Không tuyên bố thắng\/thua/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Bạn thắng|Bạn thua|AI thắng|AI thua/i)).toBeNull();
  });

  it('shows zero XP with the specific reason for capped or invalid sessions', () => {
    mockSession(
      makeSession({
        xp_awarded: 0,
        xp_awarded_at: null,
        report: makeReport({
          xp: {
            awarded: 0,
            base: 0,
            reason_code: 'daily_limit',
            reason: 'Đã đạt giới hạn 2 phiên nhận XP hôm nay.',
          },
        }),
      }),
    );

    renderPage();

    expect(screen.getByText('0 XP')).toBeTruthy();
    expect(screen.getByText('Đã đạt giới hạn 2 phiên nhận XP hôm nay.')).toBeTruthy();
    expect(screen.getByText(/giới hạn số phiên nhận XP trong hôm nay/i)).toBeTruthy();
  });

  it('lets the learner retry a failed evaluation from the review page', async () => {
    const session = makeSession({
      status: 'failed',
      report: null,
      error_message: 'Đánh giá thất bại.',
    });
    const { retryMutate } = mockSession(session);

    renderPage();

    expect(screen.getByText(/Chấm điểm phiên tranh biện thất bại/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Chấm lại/i }));

    await waitFor(() => {
      expect(retryMutate).toHaveBeenCalledWith('sess-1');
    });
  });
});
