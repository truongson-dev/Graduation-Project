import { useState } from 'react';
import { AlertCircle, RefreshCw, Sparkles } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getApiError } from '@/core/api/client';
import {
  useAdminAiUsageLogs,
  useAdminAiUsageSummary,
  type AdminAiUsageDays,
  type AdminAiUsageFeatureRow,
  type AdminAiUsageLog,
  type AdminAiUsageStatus,
} from '../api/adminAiUsage';
import { AdminShell } from '../components/AdminShell';
import { PaginationBar } from '../components/PaginationBar';

const DAY_OPTIONS: Array<{ value: AdminAiUsageDays; label: string }> = [
  { value: 7, label: '7 ngày' },
  { value: 14, label: '14 ngày' },
  { value: 30, label: '30 ngày' },
];

const STATUS_OPTIONS: Array<{ value: AdminAiUsageStatus | ''; label: string }> = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'success', label: 'Thành công' },
  { value: 'error', label: 'Lỗi' },
  { value: 'aborted', label: 'Bị huỷ' },
];

const FEATURE_LABELS: Record<string, string> = {
  chat: 'Chat trợ lý',
  answer_grading: 'Chấm bài tự luận',
  presentation_evaluation: 'Đánh giá thuyết trình',
  knowledge_indexing: 'Đánh chỉ mục tri thức',
};

const COMPONENT_LABELS: Record<string, string> = {
  preflight: 'Kiểm tra an toàn',
  stats_intent: 'Phân loại thống kê',
  rag_query_embedding: 'Embedding câu hỏi',
  knowledge_embedding: 'Embedding tri thức',
  chat_reply: 'Trả lời chat',
  chat_response_cache: 'Cache câu trả lời',
  presentation_stats_template: 'Template thống kê',
  answer_grader: 'Chấm bài',
  presentation_evaluator: 'Đánh giá thuyết trình',
};

const VND_PER_USD = 26_000;

function formatUsd(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }

  if (value === 0) {
    return '$0';
  }

  if (Math.abs(value) < 0.01) {
    return `$${value.toFixed(6).replace(/0+$/, '').replace(/\.$/, '')}`;
  }

  return `$${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })}`;
}

function formatVnd(value: number): string {
  return `≈ ${Math.round(value * VND_PER_USD).toLocaleString('vi-VN')}đ`;
}

function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }

  return value.toLocaleString('vi-VN');
}

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function formatLatency(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return '—';
  }

  if (value < 1000) {
    return `${Math.round(value)} ms`;
  }

  return `${(value / 1000).toFixed(1)} s`;
}

function formatDateTime(value: string | null): { date: string; time: string } {
  if (!value) {
    return { date: '—', time: '' };
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return { date: '—', time: '' };
  }

  return {
    date: parsed.toLocaleDateString('vi-VN'),
    time: parsed.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
  };
}

function statusBadge(status: string) {
  switch (status) {
    case 'success':
      return (
        <Badge
          variant="outline"
          className="gap-1.5 rounded-full border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700"
        >
          <span className="size-1.5 rounded-full bg-emerald-500" />
          Thành công
        </Badge>
      );
    case 'aborted':
      return (
        <Badge
          variant="outline"
          className="gap-1.5 rounded-full border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700"
        >
          <span className="size-1.5 rounded-full bg-amber-500" />
          Bị huỷ
        </Badge>
      );
    default:
      return (
        <Badge
          variant="outline"
          className="gap-1.5 rounded-full border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700"
        >
          <span className="size-1.5 rounded-full bg-rose-500" />
          Lỗi
        </Badge>
      );
  }
}

function FeatureBreakdownTable({ rows }: { rows: AdminAiUsageFeatureRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="px-5 py-10 text-center text-sm text-slate-500">
        Chưa có dữ liệu sử dụng AI trong khoảng thời gian này.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          <tr>
            <th className="px-5 py-3">Chức năng</th>
            <th className="px-4 py-3 text-right">Lượt gọi</th>
            <th className="px-4 py-3 text-right">Token</th>
            <th className="px-4 py-3 text-right">Chi phí</th>
            <th className="px-4 py-3 text-right">Cache</th>
            <th className="px-4 py-3 text-right">Lỗi</th>
            <th className="px-5 py-3 text-right">Độ trễ TB</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {rows.map((row) => (
            <tr key={row.feature} className="text-slate-700">
              <td className="px-5 py-3.5 font-semibold text-slate-900">
                {FEATURE_LABELS[row.feature] ?? row.feature}
                <span className="ml-2 text-xs font-normal text-slate-400">{row.feature}</span>
              </td>
              <td className="px-4 py-3.5 text-right">{formatNumber(row.calls)}</td>
              <td className="px-4 py-3.5 text-right">
                {formatNumber(row.total_tokens)}
                <span className="block text-[11px] text-slate-400">
                  {formatNumber(row.input_tokens)} vào / {formatNumber(row.output_tokens)} ra
                </span>
              </td>
              <td className="px-4 py-3.5 text-right font-semibold text-slate-900">
                {formatUsd(row.total_cost_usd)}
              </td>
              <td className="px-4 py-3.5 text-right">{formatNumber(row.cache_hits)}</td>
              <td className="px-4 py-3.5 text-right">
                {row.errors > 0 ? (
                  <span className="font-semibold text-rose-600">
                    {formatNumber(row.errors)} ({formatPercent(row.error_rate)})
                  </span>
                ) : (
                  '0'
                )}
              </td>
              <td className="px-5 py-3.5 text-right">{formatLatency(row.average_latency_ms)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RecentLogsTable({ logs, loading }: { logs: AdminAiUsageLog[]; loading: boolean }) {
  if (logs.length === 0) {
    return (
      <div className="px-5 py-10 text-center text-sm text-slate-500">
        {loading ? 'Đang tải nhật ký...' : 'Chưa có lượt gọi AI nào phù hợp với bộ lọc.'}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[980px] text-left text-sm">
        <thead className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
          <tr>
            <th className="px-5 py-3">Thời gian</th>
            <th className="px-4 py-3">Chức năng / thành phần</th>
            <th className="px-4 py-3">Model</th>
            <th className="px-4 py-3">Người dùng</th>
            <th className="px-4 py-3 text-right">Token</th>
            <th className="px-4 py-3 text-right">Chi phí</th>
            <th className="px-4 py-3 text-right">Xử lý</th>
            <th className="px-5 py-3">Trạng thái</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {logs.map((log) => {
            const when = formatDateTime(log.created_at);

            return (
              <tr key={log.id} className="align-top text-slate-700">
                <td className="whitespace-nowrap px-5 py-3.5">
                  <span className="block font-medium text-slate-900">{when.time}</span>
                  <span className="text-[11px] text-slate-400">{when.date}</span>
                </td>
                <td className="px-4 py-3.5">
                  <span className="block font-semibold text-slate-900">
                    {FEATURE_LABELS[log.feature] ?? log.feature}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    {COMPONENT_LABELS[log.component] ?? log.component}
                  </span>
                </td>
                <td className="px-4 py-3.5">
                  <span className="block">{log.model ?? '—'}</span>
                  <span className="text-[11px] text-slate-400">{log.provider ?? '—'}</span>
                </td>
                <td className="px-4 py-3.5">
                  {log.user ? (
                    <>
                      <span className="block font-medium text-slate-900">{log.user.name}</span>
                      <span className="text-[11px] text-slate-400">{log.user.email}</span>
                    </>
                  ) : (
                    <span className="text-slate-400">Hệ thống</span>
                  )}
                </td>
                <td className="px-4 py-3.5 text-right">
                  <span className="block font-medium text-slate-900">
                    {formatNumber(log.input_tokens)} / {formatNumber(log.output_tokens)}
                  </span>
                  <span className="text-[11px] text-slate-400">vào / ra</span>
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold text-slate-900">
                  {log.status === 'error' && log.estimated_cost_usd === null
                    ? '—'
                    : formatUsd(log.estimated_cost_usd)}
                </td>
                <td className="px-4 py-3.5 text-right">{formatLatency(log.latency_ms)}</td>
                <td className="px-5 py-3.5">{statusBadge(log.status)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function AdminAiUsagePage() {
  const [days, setDays] = useState<AdminAiUsageDays>(7);
  const [feature, setFeature] = useState('');
  const [status, setStatus] = useState<AdminAiUsageStatus | ''>('');
  const [page, setPage] = useState(1);

  const filters = {
    days,
    feature: feature || undefined,
    status: status || undefined,
  };

  const summary = useAdminAiUsageSummary(filters);
  const logs = useAdminAiUsageLogs({ ...filters, page, per_page: 20 });
  const data = summary.data;
  const totals = data?.totals;
  const trend = data?.trend ?? [];
  const maxTrendCost = Math.max(1e-9, ...trend.map((point) => point.total_cost_usd));
  const features = data?.features ?? [];
  const models = data?.models ?? [];

  const handleDaysChange = (nextDays: AdminAiUsageDays) => {
    setDays(nextDays);
    setPage(1);
  };

  return (
    <AdminShell
      title="Sử dụng AI"
      description="Theo dõi lượt gọi, token, chi phí và hiệu quả cache của toàn bộ chức năng AI."
    >
      <div className="space-y-5">
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dfdfdf] bg-white px-4 py-3 shadow-xs sm:px-5">
          <div className="flex flex-wrap items-center gap-2">
            {DAY_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handleDaysChange(option.value)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                  days === option.value
                    ? 'bg-[#1447e6] text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {option.label}
              </button>
            ))}

            <select
              aria-label="Lọc theo chức năng"
              value={feature}
              onChange={(event) => {
                setFeature(event.target.value);
                setPage(1);
              }}
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none focus:border-[#1447e6] focus:ring-2 focus:ring-[#1447e6]/15"
            >
              <option value="">Tất cả chức năng</option>
              {Object.entries(FEATURE_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>

            <select
              aria-label="Lọc theo trạng thái"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as AdminAiUsageStatus | '');
                setPage(1);
              }}
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none focus:border-[#1447e6] focus:ring-2 focus:ring-[#1447e6]/15"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={() => {
              summary.refetch();
              logs.refetch();
            }}
            disabled={summary.isFetching || logs.isFetching}
            className="min-h-[36px] rounded-xl border-slate-200 text-xs font-semibold text-slate-700"
          >
            <RefreshCw
              className={`mr-1.5 size-3.5 ${summary.isFetching || logs.isFetching ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Làm mới
          </Button>
        </section>

        {summary.isPending && !data ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5" aria-label="Đang tải dữ liệu AI">
            {[0, 1, 2, 3, 4].map((item) => (
              <div key={item} className="h-32 animate-pulse rounded-2xl border border-[#dfdfdf] bg-white p-5">
                <div className="h-3.5 w-24 rounded bg-slate-200" />
                <div className="mt-5 h-8 w-28 rounded bg-slate-200" />
                <div className="mt-3 h-2 w-full rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : summary.isError && !data ? (
          <section className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-white px-6 py-12 text-center">
            <AlertCircle className="size-8 text-rose-500" aria-hidden="true" />
            <h2 className="mt-3 font-display text-lg font-semibold text-slate-900">
              Không thể tải dữ liệu sử dụng AI
            </h2>
            <p className="mt-1 max-w-md text-sm text-slate-500">{getApiError(summary.error).message}</p>
            <Button
              type="button"
              onClick={() => summary.refetch()}
              className="mt-5 min-h-[44px] rounded-xl bg-[#1447e6] px-5 text-xs font-semibold text-white hover:bg-[#0d33b3]"
            >
              Thử lại
            </Button>
          </section>
        ) : totals ? (
          <>
            <section aria-label="Chỉ số tổng quan AI" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <article className="rounded-2xl border border-[#dfdfdf] bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold text-slate-500">Tổng chi phí ước tính</p>
                <p className="mt-2 font-display text-2xl font-bold text-slate-900">
                  {formatUsd(totals.total_cost_usd)}
                </p>
                <p className="mt-1 text-xs text-slate-500">{formatVnd(totals.total_cost_usd)}</p>
                {totals.unpriced_calls > 0 && (
                  <p className="mt-1 text-xs font-medium text-amber-600">
                    {formatNumber(totals.unpriced_calls)} lượt chưa có bảng giá
                  </p>
                )}
              </article>

              <article className="rounded-2xl border border-[#dfdfdf] bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold text-slate-500">Lượt gọi AI</p>
                <p className="mt-2 font-display text-2xl font-bold text-slate-900">
                  {formatNumber(totals.calls)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {formatNumber(totals.errors)} lỗi · {formatNumber(totals.aborted)} bị huỷ
                </p>
              </article>

              <article className="rounded-2xl border border-[#dfdfdf] bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold text-slate-500">Tổng token</p>
                <p className="mt-2 font-display text-2xl font-bold text-slate-900">
                  {formatNumber(totals.total_tokens)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {formatNumber(totals.input_tokens)} vào · {formatNumber(totals.output_tokens)} ra
                </p>
              </article>

              <article className="rounded-2xl border border-[#dfdfdf] bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold text-slate-500">Cache câu trả lời</p>
                <p className="mt-2 font-display text-2xl font-bold text-slate-900">
                  {formatNumber(totals.cache_hits)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Tỷ lệ {formatPercent(totals.cache_hit_rate)} · tiết kiệm {formatUsd(totals.estimated_cache_savings_usd)}
                </p>
              </article>

              <article className="rounded-2xl border border-[#dfdfdf] bg-white p-5 shadow-xs">
                <p className="text-xs font-semibold text-slate-500">Lỗi &amp; độ trễ</p>
                <p className="mt-2 font-display text-2xl font-bold text-slate-900">
                  {formatPercent(totals.error_rate)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Độ trễ TB {formatLatency(totals.average_latency_ms)}
                </p>
              </article>
            </section>

            <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <article className="rounded-2xl border border-[#dfdfdf] bg-white shadow-xs xl:col-span-8">
                <header className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-slate-900">
                      Chi phí theo chức năng
                    </h2>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Tổng hợp {days} ngày gần nhất, gồm cả preflight, embedding và cache.
                    </p>
                  </div>
                  <Sparkles className="size-5 text-[#1447e6]" aria-hidden="true" />
                </header>
                <FeatureBreakdownTable rows={features} />
              </article>

              <article className="rounded-2xl border border-[#dfdfdf] bg-white shadow-xs xl:col-span-4">
                <header className="border-b border-slate-100 px-5 py-4 sm:px-6">
                  <h2 className="font-display text-lg font-semibold text-slate-900">Xu hướng theo ngày</h2>
                  <p className="mt-0.5 text-xs text-slate-500">Chi phí ước tính mỗi ngày</p>
                </header>
                <div className="space-y-3 px-5 py-4">
                  {trend.map((point) => {
                    const widthPercent = point.total_cost_usd > 0
                      ? Math.max(4, (point.total_cost_usd / maxTrendCost) * 100)
                      : 0;
                    const [, month, day] = point.date.split('-');

                    return (
                      <div key={point.date} className="text-xs">
                        <div className="flex items-center justify-between gap-2 text-slate-600">
                          <span className="font-medium text-slate-800">
                            {day}/{month}
                          </span>
                          <span>
                            {formatNumber(point.calls)} lượt · {formatNumber(point.cache_hits)} cache ·{' '}
                            <span className="font-semibold text-slate-900">
                              {formatUsd(point.total_cost_usd)}
                            </span>
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-[#1447e6]"
                            style={{ width: `${widthPercent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </article>
            </section>

            <section className="rounded-2xl border border-[#dfdfdf] bg-white shadow-xs">
              <header className="border-b border-slate-100 px-5 py-4 sm:px-6">
                <h2 className="font-display text-lg font-semibold text-slate-900">Theo model / provider</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  So sánh mức sử dụng và chi phí giữa các model. Chi phí hiển thị “—” nếu chưa cấu hình bảng giá.
                </p>
              </header>
              {models.length === 0 ? (
                <div className="px-5 py-8 text-center text-sm text-slate-500">Chưa có dữ liệu model.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[700px] text-left text-sm">
                    <thead className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                      <tr>
                        <th className="px-5 py-3">Provider</th>
                        <th className="px-4 py-3">Model</th>
                        <th className="px-4 py-3 text-right">Lượt gọi</th>
                        <th className="px-4 py-3 text-right">Token</th>
                        <th className="px-4 py-3 text-right">Chi phí</th>
                        <th className="px-5 py-3 text-right">Độ trễ TB</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {models.map((row) => (
                        <tr key={`${row.provider ?? 'none'}-${row.model ?? 'none'}`} className="text-slate-700">
                          <td className="px-5 py-3.5 font-medium text-slate-900">{row.provider ?? '—'}</td>
                          <td className="px-4 py-3.5">{row.model ?? '—'}</td>
                          <td className="px-4 py-3.5 text-right">{formatNumber(row.calls)}</td>
                          <td className="px-4 py-3.5 text-right">{formatNumber(row.total_tokens)}</td>
                          <td className="px-4 py-3.5 text-right font-semibold text-slate-900">
                            {formatUsd(row.total_cost_usd)}
                          </td>
                          <td className="px-5 py-3.5 text-right">{formatLatency(row.average_latency_ms)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="space-y-3">
              <div className="rounded-2xl border border-[#dfdfdf] bg-white shadow-xs">
                <header className="border-b border-slate-100 px-5 py-4 sm:px-6">
                  <h2 className="font-display text-lg font-semibold text-slate-900">Nhật ký gọi AI gần nhất</h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Mỗi dòng là một lời gọi AI; các lời gọi trong cùng một tin nhắn có chung mã yêu cầu.
                  </p>
                </header>
                <RecentLogsTable logs={logs.data?.data ?? []} loading={logs.isFetching} />
              </div>

              <PaginationBar
                meta={logs.data?.meta}
                onPageChange={setPage}
              />
            </section>
          </>
        ) : null}
      </div>
    </AdminShell>
  );
}
