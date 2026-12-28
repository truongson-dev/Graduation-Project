<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\AdminAuditAction;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminDebateSessionIndexRequest;
use App\Http\Resources\AdminDebateSessionResource;
use App\Http\Resources\DebateSessionResource;
use App\Jobs\EvaluateDebateSessionJob;
use App\Models\AdminAuditLog;
use App\Models\AiUsageLog;
use App\Models\DebateSession;
use App\Models\User;
use App\Services\Debate\DebateEvaluationService;
use App\Support\CommunityTextHelper;
use App\Support\DebateConfig;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminDebateSessionController extends Controller
{
    /**
     * List and filter debate sessions across all learners.
     */
    public function index(AdminDebateSessionIndexRequest $request): AnonymousResourceCollection
    {
        $perPage = max(1, min((int) $request->validated('per_page', 15), 100));
        $sessions = $this->applyFilters(DebateSession::query(), $request)
            ->with(['user.media'])
            ->withCount('turns')
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate($perPage);

        return AdminDebateSessionResource::collection($sessions);
    }

    /**
     * Aggregate monitoring statistics for filtered debate sessions.
     */
    public function stats(AdminDebateSessionIndexRequest $request): JsonResponse
    {
        $validated = $request->validated();
        $days = (int) ($validated['days'] ?? 14);

        if (! in_array($days, [7, 14, 30], true)) {
            $days = 14;
        }

        $sessions = $this->applyFilters(DebateSession::query(), $request)
            ->select([
                'id',
                'user_id',
                'topic_text',
                'language',
                'learner_side',
                'status',
                'overall_score',
                'score_band',
                'xp_awarded',
                'created_at',
            ])
            ->get();

        $statuses = ['preparing', 'in_progress', 'judging', 'completed', 'failed', 'cancelled'];
        $statusCounts = array_fill_keys($statuses, 0);

        foreach ($sessions as $session) {
            if (array_key_exists($session->status, $statusCounts)) {
                $statusCounts[$session->status]++;
            }
        }

        $total = $sessions->count();
        $completed = $statusCounts['completed'];
        $failed = $statusCounts['failed'];
        $scoredSessions = $sessions->where('status', 'completed')->filter(
            static fn (DebateSession $session): bool => $session->overall_score !== null
        );
        $averageScore = $scoredSessions->isNotEmpty()
            ? round((float) $scoredSessions->avg('overall_score'), 1)
            : 0.0;
        $xpTotal = (int) $sessions->sum('xp_awarded');

        $bandDistribution = [];

        foreach (DebateConfig::rubric()['bands'] as $band) {
            $bandDistribution[] = [
                'key' => (string) $band['key'],
                'label' => (string) $band['label'],
                'count' => $sessions->where('score_band', (string) $band['key'])->count(),
            ];
        }

        $languageDistribution = [];

        foreach (['vi', 'en'] as $language) {
            $languageDistribution[] = [
                'language' => (string) $language,
                'count' => $sessions->where('language', (string) $language)->count(),
            ];
        }

        $statusDistribution = [];

        foreach ($statuses as $status) {
            $statusDistribution[] = [
                'status' => (string) $status,
                'count' => (int) $statusCounts[$status],
            ];
        }

        $timezone = (string) config('app.learning_timezone', 'Asia/Ho_Chi_Minh');
        $startDate = now($timezone)->subDays($days - 1)->startOfDay();
        $endDate = now($timezone)->endOfDay();
        $trendMap = [];

        for ($i = 0; $i < $days; $i++) {
            $date = $startDate->copy()->addDays($i)->toDateString();
            $trendMap[$date] = [
                'date' => $date,
                'total' => 0,
                'completed' => 0,
                'failed' => 0,
            ];
        }

        foreach ($sessions as $session) {
            if ($session->created_at === null) {
                continue;
            }

            $date = $session->created_at->setTimezone($timezone)->toDateString();

            if (! isset($trendMap[$date])) {
                continue;
            }

            $trendMap[$date]['total']++;

            if ($session->status === 'completed') {
                $trendMap[$date]['completed']++;
            } elseif ($session->status === 'failed') {
                $trendMap[$date]['failed']++;
            }
        }

        $topTopics = $sessions
            ->filter(static fn (DebateSession $session): bool => trim((string) $session->topic_text) !== '')
            ->countBy('topic_text')
            ->sortDesc()
            ->take(5)
            ->map(static fn (int $count, string $topicText): array => [
                'topic_text' => $topicText,
                'count' => $count,
            ])
            ->values()
            ->all();

        $aiUsage = AiUsageLog::query()
            ->whereIn('feature', ['debate_opponent', 'debate_judge', 'debate_moderation'])
            ->whereBetween('created_at', [$startDate->copy()->setTimezone('UTC'), $endDate->copy()->setTimezone('UTC')])
            ->selectRaw('COUNT(*) as calls, COALESCE(SUM(estimated_cost_usd), 0) as cost_usd')
            ->first();

        return response()->json([
            'data' => [
                'total' => $total,
                'completed' => $completed,
                'preparing' => $statusCounts['preparing'],
                'in_progress' => $statusCounts['in_progress'],
                'judging' => $statusCounts['judging'],
                'failed' => $failed,
                'cancelled' => $statusCounts['cancelled'],
                'completion_rate' => $total > 0 ? round($completed / $total * 100, 1) : 0.0,
                'failure_rate' => $total > 0 ? round($failed / $total * 100, 1) : 0.0,
                'average_score' => $averageScore,
                'xp_awarded_total' => $xpTotal,
                'status_distribution' => $statusDistribution,
                'score_band_distribution' => $bandDistribution,
                'language_distribution' => $languageDistribution,
                'trend' => array_values($trendMap),
                'top_topics' => $topTopics,
                'ai_usage' => [
                    'calls' => (int) ($aiUsage?->calls ?? 0),
                    'cost_usd' => round((float) ($aiUsage?->cost_usd ?? 0), 8),
                ],
            ],
        ]);
    }

    /**
     * Stream filtered debate sessions as a UTF-8 CSV download.
     */
    public function export(AdminDebateSessionIndexRequest $request): StreamedResponse
    {
        $query = $this->applyFilters(DebateSession::query(), $request)
            ->with(['user.media'])
            ->orderByDesc('created_at')
            ->orderByDesc('id');

        $filename = 'phien-phan-bien-'.now()->format('Ymd-His').'.csv';

        return response()->streamDownload(function () use ($query): void {
            echo "\xEF\xBB\xBF";

            $handle = fopen('php://output', 'w');

            if ($handle === false) {
                return;
            }

            fputcsv($handle, [
                'Học viên',
                'Email',
                'Chủ đề',
                'Nguồn chủ đề',
                'Ngôn ngữ',
                'Phe người học',
                'Trạng thái',
                'Điểm tổng',
                'Band điểm',
                'XP',
                'Lỗi AI',
                'Ngày tạo',
                'Ngày hoàn thành',
            ], ',', '"', '');

            $query->chunk(200, function ($sessions) use ($handle): void {
                foreach ($sessions as $session) {
                    /** @var DebateSession $session */
                    $user = $session->user;

                    $row = [
                        $user?->name ?? '',
                        $user?->email ?? '',
                        $session->topic_text,
                        $session->topic_source,
                        $session->language,
                        $session->learner_side,
                        $this->statusLabel($session->status),
                        $session->overall_score ?? '',
                        $session->score_band ?? '',
                        $session->xp_awarded,
                        $session->error_message ?? '',
                        $session->created_at?->format('Y-m-d H:i:s') ?? '',
                        $session->completed_at?->format('Y-m-d H:i:s') ?? '',
                    ];

                    fputcsv(
                        $handle,
                        array_map($this->sanitizeCsvCell(...), $row),
                        ',',
                        '"',
                        '',
                    );
                }
            });

            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    /**
     * Display a debate session with its transcript and report.
     */
    public function show(Request $request, string $id): JsonResponse
    {
        $session = DebateSession::query()
            ->with(['user.media', 'turns', 'topic'])
            ->findOrFail($id);

        return response()->json([
            'data' => AdminDebateSessionResource::make($session)->resolve($request),
        ]);
    }

    /**
     * Retry AI evaluation for a failed debate session.
     */
    public function retry(Request $request, string $id, DebateEvaluationService $service): JsonResponse
    {
        /** @var User $admin */
        $admin = $request->user();
        $session = $service->retry($admin, $id, asAdmin: true);

        return response()->json([
            'message' => 'Đã gửi lại phiên tranh biện vào hàng đợi chấm điểm AI.',
            'data' => DebateSessionResource::make($session)->resolve($request),
        ], 202);
    }

    /**
     * Retry AI evaluation for multiple failed debate sessions.
     */
    public function bulkRetry(Request $request, DebateEvaluationService $service): JsonResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:50'],
            'ids.*' => ['string'],
        ]);

        /** @var list<string> $rawIds */
        $rawIds = array_values($validated['ids']);
        $ids = array_map(static fn (mixed $id): string => (string) $id, $rawIds);
        $sessions = DebateSession::query()
            ->whereIn('id', $ids)
            ->get()
            ->keyBy('id');

        $retried = [];
        $skipped = [];

        foreach ($ids as $id) {
            $sessionId = (string) $id;
            $session = $sessions->get($sessionId);

            if ($session === null) {
                $skipped[] = ['id' => $sessionId, 'reason' => 'not_found'];

                continue;
            }

            if ($session->status !== 'failed') {
                $skipped[] = ['id' => $sessionId, 'reason' => 'not_failed'];

                continue;
            }

            $updated = DebateSession::query()
                ->whereKey($sessionId)
                ->where('status', 'failed')
                ->update([
                    'status' => 'judging',
                    'judging_started_at' => now(),
                    'error_message' => null,
                ]);

            if ($updated === 0) {
                $skipped[] = ['id' => $sessionId, 'reason' => 'not_failed'];

                continue;
            }

            EvaluateDebateSessionJob::dispatch($sessionId);
            $retried[] = $sessionId;
        }

        /** @var User $admin */
        $admin = $request->user();

        AdminAuditLog::query()->create([
            'admin_id' => $admin->id,
            'action' => AdminAuditAction::DebateSessionRetried,
            'subject_type' => 'debate_session',
            'subject_id' => null,
            'metadata' => [
                'bulk' => true,
                'session_ids' => $retried,
                'retried' => $retried,
                'skipped' => $skipped,
            ],
        ]);

        return response()->json([
            'message' => 'Đã gửi lại '.count($retried).' phiên tranh biện vào hàng đợi chấm điểm AI.',
            'data' => [
                'retried' => $retried,
                'skipped' => $skipped,
                'retried_count' => count($retried),
                'skipped_count' => count($skipped),
            ],
        ]);
    }

    /**
     * Apply shared list filters to the debate session query.
     *
     * @return Builder<DebateSession>
     */
    private function applyFilters(Builder $query, AdminDebateSessionIndexRequest $request): Builder
    {
        $validated = $request->validated();
        $search = trim((string) ($validated['search'] ?? ''));

        return $query
            ->when(isset($validated['status']), fn (Builder $q) => $q->where('status', $validated['status']))
            ->when(isset($validated['language']), fn (Builder $q) => $q->where('language', $validated['language']))
            ->when(isset($validated['side']), fn (Builder $q) => $q->where('learner_side', $validated['side']))
            ->when(isset($validated['score_band']), fn (Builder $q) => $q->where('score_band', $validated['score_band']))
            ->when(isset($validated['topic_id']), fn (Builder $q) => $q->where('topic_id', $validated['topic_id']))
            ->when(isset($validated['min_score']), fn (Builder $q) => $q->where('overall_score', '>=', (int) $validated['min_score']))
            ->when(isset($validated['max_score']), fn (Builder $q) => $q->where('overall_score', '<=', (int) $validated['max_score']))
            ->when(isset($validated['date_from']), fn (Builder $q) => $q->whereDate('created_at', '>=', $validated['date_from']))
            ->when(isset($validated['date_to']), fn (Builder $q) => $q->whereDate('created_at', '<=', $validated['date_to']))
            ->when($search !== '', function (Builder $q) use ($search): void {
                $pattern = '%'.CommunityTextHelper::escapeLike($search).'%';
                $q->where(function (Builder $subQuery) use ($pattern): void {
                    $subQuery->whereRaw("topic_text LIKE ? ESCAPE '!'", [$pattern])
                        ->orWhereHas('user', function (Builder $userQuery) use ($pattern): void {
                            $userQuery->whereRaw("name LIKE ? ESCAPE '!'", [$pattern])
                                ->orWhereRaw("email LIKE ? ESCAPE '!'", [$pattern]);
                        });
                });
            });
    }

    private function statusLabel(string $status): string
    {
        return match ($status) {
            'preparing' => 'Chuẩn bị',
            'in_progress' => 'Đang tranh biện',
            'judging' => 'Đang chấm AI',
            'completed' => 'Hoàn thành',
            'failed' => 'Lỗi chấm AI',
            'cancelled' => 'Đã hủy',
            default => $status,
        };
    }

    /**
     * Prevent spreadsheet formula injection in exported CSV cells.
     */
    private function sanitizeCsvCell(mixed $value): string
    {
        if ($value === null) {
            return '';
        }

        if (is_bool($value)) {
            return $value ? 'Có' : 'Không';
        }

        $cell = (string) $value;

        if ($cell !== '' && in_array($cell[0], ['=', '+', '-', '@'], true)) {
            return "'".$cell;
        }

        return $cell;
    }
}
