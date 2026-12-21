<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AiUsageLog;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

class AdminAiUsageController extends Controller
{
    /**
     * List AI usage log entries with filters and pagination.
     *
     * @response array{
     *     data: list<array{
     *         id: int,
     *         request_id: string|null,
     *         feature: string,
     *         component: string,
     *         provider: string|null,
     *         model: string|null,
     *         status: string,
     *         user_id: int|null,
     *         user: array{id: int, name: string, email: string}|null,
     *         input_tokens: int,
     *         output_tokens: int,
     *         total_tokens: int,
     *         cache_read_input_tokens: int,
     *         cache_write_input_tokens: int,
     *         reasoning_tokens: int,
     *         estimated_cost_usd: float|null,
     *         latency_ms: int|null,
     *         metadata: array<string, mixed>|null,
     *         created_at: string|null
     *     }>,
     *     meta: array{current_page: int, last_page: int, per_page: int, total: int, days: int}
     * }
     */
    public function index(Request $request): JsonResponse
    {
        $filters = $this->validatedFilters($request, includePagination: true);
        [$query, $days] = $this->filteredQuery($filters);
        $perPage = max(1, min((int) ($filters['per_page'] ?? 20), 100));

        $logs = $query
            ->with('user:id,name,email')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($perPage);

        $data = collect($logs->items())
            ->map(fn (AiUsageLog $log): array => $this->serializeLog($log))
            ->all();

        return response()->json([
            'data' => $data,
            'meta' => [
                'current_page' => $logs->currentPage(),
                'last_page' => $logs->lastPage(),
                'per_page' => $logs->perPage(),
                'total' => $logs->total(),
                'days' => $days,
            ],
        ]);
    }

    /**
     * Aggregate AI usage, cost, cache and error metrics for the selected filters.
     *
     * @response array{
     *     data: array{
     *         days: int,
     *         filters: array{
     *             feature: string|null,
     *             component: string|null,
     *             provider: string|null,
     *             model: string|null,
     *             status: string|null,
     *             user_id: int|null
     *         },
     *         totals: array{
     *             calls: int,
     *             errors: int,
     *             aborted: int,
     *             error_rate: float,
     *             input_tokens: int,
     *             output_tokens: int,
     *             cache_read_input_tokens: int,
     *             cache_write_input_tokens: int,
     *             reasoning_tokens: int,
     *             total_tokens: int,
     *             total_cost_usd: float,
     *             average_latency_ms: float|null,
     *             cache_hits: int,
     *             cache_hit_rate: float,
     *             average_chat_cost_usd: float,
     *             estimated_cache_savings_usd: float,
     *             unpriced_calls: int
     *         },
     *         features: list<array{
     *             feature: string,
     *             calls: int,
     *             errors: int,
     *             aborted: int,
     *             error_rate: float,
     *             input_tokens: int,
     *             output_tokens: int,
     *             total_tokens: int,
     *             total_cost_usd: float,
     *             average_latency_ms: float|null,
     *             cache_hits: int
     *         }>,
     *         models: list<array{
     *             provider: string|null,
     *             model: string|null,
     *             calls: int,
     *             input_tokens: int,
     *             output_tokens: int,
     *             total_tokens: int,
     *             total_cost_usd: float,
     *             average_latency_ms: float|null
     *         }>,
     *         trend: list<array{
     *             date: string,
     *             calls: int,
     *             total_tokens: int,
     *             total_cost_usd: float,
     *             cache_hits: int
     *         }>
     *     }
     * }
     */
    public function summary(Request $request): JsonResponse
    {
        $filters = $this->validatedFilters($request, includePagination: false);
        [$query, $days] = $this->filteredQuery($filters);
        $startDate = now()->subDays($days - 1)->startOfDay();

        $totalsRow = (clone $query)
            ->selectRaw('COUNT(*) as calls')
            ->selectRaw("COALESCE(SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END), 0) as error_calls")
            ->selectRaw("COALESCE(SUM(CASE WHEN status = 'aborted' THEN 1 ELSE 0 END), 0) as aborted_calls")
            ->selectRaw('COALESCE(SUM(input_tokens), 0) as input_tokens')
            ->selectRaw('COALESCE(SUM(output_tokens), 0) as output_tokens')
            ->selectRaw('COALESCE(SUM(cache_read_input_tokens), 0) as cache_read_input_tokens')
            ->selectRaw('COALESCE(SUM(cache_write_input_tokens), 0) as cache_write_input_tokens')
            ->selectRaw('COALESCE(SUM(reasoning_tokens), 0) as reasoning_tokens')
            ->selectRaw('COALESCE(SUM(estimated_cost_usd), 0) as total_cost_usd')
            ->selectRaw('AVG(latency_ms) as average_latency_ms')
            ->selectRaw("COALESCE(SUM(CASE WHEN provider = 'cache' THEN 1 ELSE 0 END), 0) as cache_hits")
            ->selectRaw("COALESCE(SUM(CASE WHEN provider NOT IN ('cache', 'template') AND estimated_cost_usd IS NULL THEN 1 ELSE 0 END), 0) as unpriced_calls")
            ->first();

        $calls = (int) ($totalsRow->calls ?? 0);
        $errors = (int) ($totalsRow->error_calls ?? 0);
        $aborted = (int) ($totalsRow->aborted_calls ?? 0);
        $cacheHits = (int) ($totalsRow->cache_hits ?? 0);
        $inputTokens = (int) ($totalsRow->input_tokens ?? 0);
        $outputTokens = (int) ($totalsRow->output_tokens ?? 0);
        $totalCostUsd = round((float) ($totalsRow->total_cost_usd ?? 0), 8);

        $chatQuery = $this->applyFilters(
            AiUsageLog::query()->where('created_at', '>=', $this->rangeStart($days)),
            $filters,
        )->where('feature', 'chat');

        $chatCostUsd = round((float) (clone $chatQuery)->sum('estimated_cost_usd'), 8);
        $paidChatTurns = (int) (clone $chatQuery)->where('component', 'chat_reply')->count();
        $averageChatCostUsd = $paidChatTurns > 0 ? round($chatCostUsd / $paidChatTurns, 8) : 0.0;

        $features = (clone $query)
            ->select('feature')
            ->selectRaw('COUNT(*) as calls')
            ->selectRaw("COALESCE(SUM(CASE WHEN status = 'error' THEN 1 ELSE 0 END), 0) as error_calls")
            ->selectRaw("COALESCE(SUM(CASE WHEN status = 'aborted' THEN 1 ELSE 0 END), 0) as aborted_calls")
            ->selectRaw('COALESCE(SUM(input_tokens), 0) as input_tokens')
            ->selectRaw('COALESCE(SUM(output_tokens), 0) as output_tokens')
            ->selectRaw('COALESCE(SUM(estimated_cost_usd), 0) as total_cost_usd')
            ->selectRaw('AVG(latency_ms) as average_latency_ms')
            ->selectRaw("COALESCE(SUM(CASE WHEN provider = 'cache' THEN 1 ELSE 0 END), 0) as cache_hits")
            ->groupBy('feature')
            ->orderByDesc('total_cost_usd')
            ->get()
            ->map(function ($row): array {
                $featureCalls = (int) $row->calls;
                $featureErrors = (int) $row->error_calls;
                $featureInput = (int) $row->input_tokens;
                $featureOutput = (int) $row->output_tokens;

                return [
                    'feature' => (string) $row->feature,
                    'calls' => $featureCalls,
                    'errors' => $featureErrors,
                    'aborted' => (int) $row->aborted_calls,
                    'error_rate' => $featureCalls > 0 ? round($featureErrors / $featureCalls, 4) : 0.0,
                    'input_tokens' => $featureInput,
                    'output_tokens' => $featureOutput,
                    'total_tokens' => $featureInput + $featureOutput,
                    'total_cost_usd' => round((float) $row->total_cost_usd, 8),
                    'average_latency_ms' => $row->average_latency_ms !== null ? round((float) $row->average_latency_ms, 1) : null,
                    'cache_hits' => (int) $row->cache_hits,
                ];
            })
            ->values()
            ->all();

        $models = (clone $query)
            ->select('provider', 'model')
            ->selectRaw('COUNT(*) as calls')
            ->selectRaw('COALESCE(SUM(input_tokens), 0) as input_tokens')
            ->selectRaw('COALESCE(SUM(output_tokens), 0) as output_tokens')
            ->selectRaw('COALESCE(SUM(estimated_cost_usd), 0) as total_cost_usd')
            ->selectRaw('AVG(latency_ms) as average_latency_ms')
            ->groupBy('provider', 'model')
            ->orderByDesc('total_cost_usd')
            ->limit(30)
            ->get()
            ->map(function ($row): array {
                $modelCalls = (int) $row->calls;
                $modelInput = (int) $row->input_tokens;
                $modelOutput = (int) $row->output_tokens;

                return [
                    'provider' => $row->provider !== null ? (string) $row->provider : null,
                    'model' => $row->model !== null ? (string) $row->model : null,
                    'calls' => $modelCalls,
                    'input_tokens' => $modelInput,
                    'output_tokens' => $modelOutput,
                    'total_tokens' => $modelInput + $modelOutput,
                    'total_cost_usd' => round((float) $row->total_cost_usd, 8),
                    'average_latency_ms' => $row->average_latency_ms !== null ? round((float) $row->average_latency_ms, 1) : null,
                ];
            })
            ->values()
            ->all();

        $trendRows = (clone $query)
            ->selectRaw('DATE(created_at) as date')
            ->selectRaw('COUNT(*) as calls')
            ->selectRaw('COALESCE(SUM(input_tokens + output_tokens), 0) as total_tokens')
            ->selectRaw('COALESCE(SUM(estimated_cost_usd), 0) as total_cost_usd')
            ->selectRaw("COALESCE(SUM(CASE WHEN provider = 'cache' THEN 1 ELSE 0 END), 0) as cache_hits")
            ->groupByRaw('DATE(created_at)')
            ->get()
            ->keyBy('date');

        $trend = [];
        for ($i = 0; $i < $days; $i++) {
            $date = (string) $startDate->copy()->addDays($i)->toDateString();
            $row = $trendRows->get($date);
            $trend[] = [
                'date' => $date,
                'calls' => (int) ($row->calls ?? 0),
                'total_tokens' => (int) ($row->total_tokens ?? 0),
                'total_cost_usd' => round((float) ($row->total_cost_usd ?? 0), 8),
                'cache_hits' => (int) ($row->cache_hits ?? 0),
            ];
        }

        return response()->json([
            'data' => [
                'days' => $days,
                'filters' => [
                    'feature' => $filters['feature'] ?? null,
                    'component' => $filters['component'] ?? null,
                    'provider' => $filters['provider'] ?? null,
                    'model' => $filters['model'] ?? null,
                    'status' => $filters['status'] ?? null,
                    'user_id' => isset($filters['user_id']) ? (int) $filters['user_id'] : null,
                ],
                'totals' => [
                    'calls' => $calls,
                    'errors' => $errors,
                    'aborted' => $aborted,
                    'error_rate' => $calls > 0 ? round($errors / $calls, 4) : 0.0,
                    'input_tokens' => $inputTokens,
                    'output_tokens' => $outputTokens,
                    'cache_read_input_tokens' => (int) ($totalsRow->cache_read_input_tokens ?? 0),
                    'cache_write_input_tokens' => (int) ($totalsRow->cache_write_input_tokens ?? 0),
                    'reasoning_tokens' => (int) ($totalsRow->reasoning_tokens ?? 0),
                    'total_tokens' => $inputTokens + $outputTokens,
                    'total_cost_usd' => $totalCostUsd,
                    'average_latency_ms' => $totalsRow->average_latency_ms !== null ? round((float) $totalsRow->average_latency_ms, 1) : null,
                    'cache_hits' => $cacheHits,
                    'cache_hit_rate' => $calls > 0 ? round($cacheHits / $calls, 4) : 0.0,
                    'average_chat_cost_usd' => $averageChatCostUsd,
                    'estimated_cache_savings_usd' => round($cacheHits * $averageChatCostUsd, 8),
                    'unpriced_calls' => (int) ($totalsRow->unpriced_calls ?? 0),
                ],
                'features' => $features,
                'models' => $models,
                'trend' => $trend,
            ],
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function validatedFilters(Request $request, bool $includePagination): array
    {
        $rules = [
            'days' => ['nullable', 'integer', 'in:7,14,30'],
            'feature' => ['nullable', 'string', 'max:40'],
            'component' => ['nullable', 'string', 'max:48'],
            'provider' => ['nullable', 'string', 'max:32'],
            'model' => ['nullable', 'string', 'max:96'],
            'status' => ['nullable', 'string', 'in:success,error,aborted'],
            'user_id' => ['nullable', 'integer', 'min:1'],
        ];

        if ($includePagination) {
            $rules['per_page'] = ['nullable', 'integer', 'min:1', 'max:100'];
            $rules['page'] = ['nullable', 'integer', 'min:1'];
        }

        return $request->validate($rules);
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return array{0: Builder<AiUsageLog>, 1: int}
     */
    private function filteredQuery(array $filters): array
    {
        $days = (int) ($filters['days'] ?? 7);

        $query = $this->applyFilters(
            AiUsageLog::query()->where('created_at', '>=', $this->rangeStart($days)),
            $filters,
        );

        return [$query, $days];
    }

    /**
     * @param  Builder<AiUsageLog>  $query
     * @param  array<string, mixed>  $filters
     * @return Builder<AiUsageLog>
     */
    private function applyFilters(Builder $query, array $filters): Builder
    {
        foreach (['feature', 'component', 'provider', 'model', 'status'] as $column) {
            $value = $filters[$column] ?? null;
            if (is_string($value) && $value !== '') {
                $query->where($column, $value);
            }
        }

        if (isset($filters['user_id'])) {
            $query->where('user_id', (int) $filters['user_id']);
        }

        return $query;
    }

    private function rangeStart(int $days): CarbonInterface
    {
        return Carbon::now()->subDays(max(1, $days) - 1)->startOfDay();
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeLog(AiUsageLog $log): array
    {
        $inputTokens = (int) $log->input_tokens;
        $outputTokens = (int) $log->output_tokens;

        return [
            'id' => (int) $log->id,
            'request_id' => $log->request_id,
            'feature' => $log->feature,
            'component' => $log->component,
            'provider' => $log->provider,
            'model' => $log->model,
            'status' => $log->status,
            'user_id' => $log->user_id,
            'user' => $log->user !== null ? [
                'id' => (int) $log->user->id,
                'name' => $log->user->name,
                'email' => $log->user->email,
            ] : null,
            'input_tokens' => $inputTokens,
            'output_tokens' => $outputTokens,
            'total_tokens' => $inputTokens + $outputTokens,
            'cache_read_input_tokens' => (int) $log->cache_read_input_tokens,
            'cache_write_input_tokens' => (int) $log->cache_write_input_tokens,
            'reasoning_tokens' => (int) $log->reasoning_tokens,
            'estimated_cost_usd' => $log->estimated_cost_usd !== null ? (float) $log->estimated_cost_usd : null,
            'latency_ms' => $log->latency_ms,
            'metadata' => $log->metadata,
            'created_at' => $log->created_at?->toIso8601String(),
        ];
    }
}
