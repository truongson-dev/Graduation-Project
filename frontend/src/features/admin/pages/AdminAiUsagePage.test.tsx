import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { AdminAiUsagePage } from './AdminAiUsagePage';
import type { AdminAiUsageLogsResponse, AdminAiUsageSummary } from '../api/adminAiUsage';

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

const mockSummary = vi.fn();
const mockLogs = vi.fn();

vi.mock('../api/adminAiUsage', () => ({
  useAdminAiUsageSummary: (params?: unknown) => mockSummary(params),
  useAdminAiUsageLogs: (params?: unknown) => mockLogs(params),
}));

vi.mock('@/features/auth/api/auth', () => ({
  useMe: () => ({ data: { name: 'Admin Master', roles: ['admin'] } }),
  useLogout: () => ({ mutate: vi.fn() }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function buildSummary(): AdminAiUsageSummary {
  return {
    days: 7,
    filters: {
      feature: null,
      component: null,
      provider: null,
      model: null,
      status: null,
      user_id: null,
    },
    totals: {
      calls: 12,
      errors: 1,
      aborted: 0,
      error_rate: 1 / 12,
      input_tokens: 9000,
      output_tokens: 2500,
      cache_read_input_tokens: 0,
      cache_write_input_tokens: 0,
      reasoning_tokens: 0,
      total_tokens: 11500,
      total_cost_usd: 0.0042,
      average_latency_ms: 640,
      cache_hits: 3,
      cache_hit_rate: 0.25,
      average_chat_cost_usd: 0.0008,
      estimated_cache_savings_usd: 0.0024,
      unpriced_calls: 0,
    },
    features: [
      {
        feature: 'chat',
        calls: 9,
        errors: 0,
        aborted: 0,
        error_rate: 0,
        input_tokens: 7000,
        output_tokens: 2000,
        total_tokens: 9000,
        total_cost_usd: 0.0032,
        average_latency_ms: 520,
        cache_hits: 3,
      },
      {
        feature: 'answer_grading',
        calls: 3,
        errors: 1,
        aborted: 0,
        error_rate: 1 / 3,
        input_tokens: 2000,
        output_tokens: 500,
        total_tokens: 2500,
        total_cost_usd: 0.001,
        average_latency_ms: 900,
        cache_hits: 0,
      },
    ],
    models: [
      {
        provider: 'gemini',
        model: 'gemini-3.1-flash-lite',
        calls: 8,
        input_tokens: 6000,
        output_tokens: 1800,
        total_tokens: 7800,
        total_cost_usd: 0.003,
        average_latency_ms: 600,
      },
    ],
    trend: [
      { date: '2026-12-20', calls: 5, total_tokens: 5000, total_cost_usd: 0.002, cache_hits: 1 },
      { date: '2026-12-21', calls: 7, total_tokens: 6500, total_cost_usd: 0.0022, cache_hits: 2 },
    ],
  };
}

function buildLogs(): AdminAiUsageLogsResponse {
  return {
    data: [
      {
        id: 1,
        request_id: 'req-1',
        feature: 'chat',
        component: 'chat_reply',
        provider: 'gemini',
        model: 'gemini-3.1-flash-lite',
        status: 'success',
        user_id: 2,
        user: { id: 2, name: 'Nguyễn Văn A', email: 'a@example.com' },
        input_tokens: 1000,
        output_tokens: 250,
        total_tokens: 1250,
        cache_read_input_tokens: 0,
        cache_write_input_tokens: 0,
        reasoning_tokens: 0,
        estimated_cost_usd: 0.000625,
        latency_ms: 850,
        metadata: { conversation_id: 'conv-1' },
        created_at: '2026-12-21T09:30:00+07:00',
      },
    ],
    meta: {
      current_page: 1,
      last_page: 1,
      per_page: 20,
      total: 1,
      days: 7,
    },
  };
}

describe('AdminAiUsagePage', () => {
  it('renders AI cost KPIs, feature breakdown, models and recent logs', () => {
    mockSummary.mockReturnValue({
      data: buildSummary(),
      isPending: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });
    mockLogs.mockReturnValue({
      data: buildLogs(),
      isPending: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    render(
      <MemoryRouter initialEntries={['/admin/ai-usage']}>
        <AdminAiUsagePage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Tổng chi phí ước tính')).toBeInTheDocument();
    expect(screen.getByText('$0.0042')).toBeInTheDocument();
    expect(screen.getAllByText('Chat trợ lý').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Chấm bài tự luận').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('gemini-3.1-flash-lite').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Nguyễn Văn A')).toBeInTheDocument();
  });

  it('refetches summary and logs when changing the day range', () => {
    const summaryRefetch = vi.fn();
    const logsRefetch = vi.fn();

    mockSummary.mockReturnValue({
      data: buildSummary(),
      isPending: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: summaryRefetch,
    });
    mockLogs.mockReturnValue({
      data: buildLogs(),
      isPending: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: logsRefetch,
    });

    render(
      <MemoryRouter initialEntries={['/admin/ai-usage']}>
        <AdminAiUsagePage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole('button', { name: '30 ngày' }));

    expect(mockSummary).toHaveBeenLastCalledWith(
      expect.objectContaining({ days: 30 }),
    );
    expect(mockLogs).toHaveBeenLastCalledWith(
      expect.objectContaining({ days: 30, page: 1 }),
    );
  });
});
