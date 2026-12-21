import { useQuery } from '@tanstack/react-query';
import { api, endpoints } from '@/core/api/client';
import type { PaginationMeta } from '../components/PaginationBar';

export type AdminAiUsageDays = 7 | 14 | 30;
export type AdminAiUsageStatus = 'success' | 'error' | 'aborted';

export interface AdminAiUsageFilters {
  days?: AdminAiUsageDays;
  feature?: string;
  component?: string;
  provider?: string;
  model?: string;
  status?: AdminAiUsageStatus;
  user_id?: number;
}

export interface AdminAiUsageLogQuery extends AdminAiUsageFilters {
  page?: number;
  per_page?: number;
}

export interface AdminAiUsageTotals {
  calls: number;
  errors: number;
  aborted: number;
  error_rate: number;
  input_tokens: number;
  output_tokens: number;
  cache_read_input_tokens: number;
  cache_write_input_tokens: number;
  reasoning_tokens: number;
  total_tokens: number;
  total_cost_usd: number;
  average_latency_ms: number | null;
  cache_hits: number;
  cache_hit_rate: number;
  average_chat_cost_usd: number;
  estimated_cache_savings_usd: number;
  unpriced_calls: number;
}

export interface AdminAiUsageFeatureRow {
  feature: string;
  calls: number;
  errors: number;
  aborted: number;
  error_rate: number;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  total_cost_usd: number;
  average_latency_ms: number | null;
  cache_hits: number;
}

export interface AdminAiUsageModelRow {
  provider: string | null;
  model: string | null;
  calls: number;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  total_cost_usd: number;
  average_latency_ms: number | null;
}

export interface AdminAiUsageTrendPoint {
  date: string;
  calls: number;
  total_tokens: number;
  total_cost_usd: number;
  cache_hits: number;
}

export interface AdminAiUsageSummary {
  days: number;
  filters: {
    feature: string | null;
    component: string | null;
    provider: string | null;
    model: string | null;
    status: string | null;
    user_id: number | null;
  };
  totals: AdminAiUsageTotals;
  features: AdminAiUsageFeatureRow[];
  models: AdminAiUsageModelRow[];
  trend: AdminAiUsageTrendPoint[];
}

export interface AdminAiUsageLog {
  id: number;
  request_id: string | null;
  feature: string;
  component: string;
  provider: string | null;
  model: string | null;
  status: string;
  user_id: number | null;
  user: {
    id: number;
    name: string;
    email: string;
  } | null;
  input_tokens: number;
  output_tokens: number;
  total_tokens: number;
  cache_read_input_tokens: number;
  cache_write_input_tokens: number;
  reasoning_tokens: number;
  estimated_cost_usd: number | null;
  latency_ms: number | null;
  metadata: Record<string, unknown> | null;
  created_at: string | null;
}

export interface AdminAiUsageLogsResponse {
  data: AdminAiUsageLog[];
  meta: PaginationMeta & { days: number };
}

function compactParams(params: Record<string, unknown>): Record<string, string | number> {
  const result: Record<string, string | number> = {};

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') {
      continue;
    }

    if (typeof value === 'string' || typeof value === 'number') {
      result[key] = value;
    }
  }

  return result;
}

/**
 * Query aggregated AI usage, cost, cache and error metrics.
 */
export function useAdminAiUsageSummary(params: AdminAiUsageFilters = {}) {
  return useQuery({
    queryKey: ['admin', 'ai-usage', 'summary', params],
    queryFn: async () => {
      const response = await api.get<{ data: AdminAiUsageSummary }>(endpoints.admin.aiUsageSummary, {
        params: compactParams({ ...params }),
      });

      return response.data.data;
    },
    staleTime: 30_000,
  });
}

/**
 * Query paginated AI usage log entries.
 */
export function useAdminAiUsageLogs(params: AdminAiUsageLogQuery = {}) {
  return useQuery({
    queryKey: ['admin', 'ai-usage', 'logs', params],
    queryFn: async () => {
      const response = await api.get<AdminAiUsageLogsResponse>(endpoints.admin.aiUsage, {
        params: compactParams({ ...params }),
      });

      return response.data;
    },
    staleTime: 15_000,
  });
}
