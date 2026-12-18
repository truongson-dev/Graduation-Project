<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\AdminAuditAction;
use App\Http\Controllers\Controller;
use App\Http\Resources\AdminPresentationResource;
use App\Jobs\EvaluatePresentationJob;
use App\Models\AdminAuditLog;
use App\Models\PresentationSession;
use App\Support\CommunityTextHelper;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AdminPresentationController extends Controller
{
    /**
     * List and filter presentation sessions across all students.
     */
    public function index(Request $request): JsonResponse
    {
        $query = $this->applyFilters(PresentationSession::query(), $request)
            ->with(['user.media'])
            ->latest('created_at');

        $perPage = max(1, min($request->integer('per_page', 15), 100));
        $sessions = $query->paginate($perPage);

        return AdminPresentationResource::collection($sessions)->response();
    }

    /**
     * Aggregate monitoring statistics for filtered presentation sessions.
     */
    public function stats(Request $request): JsonResponse
    {
        $days = $request->integer('days', 14);
        if (! in_array($days, [7, 14, 30], true)) {
            $days = 14;
        }

        $sessions = $this->applyFilters(PresentationSession::query(), $request, false)
            ->select([
                'id',
                'user_id',
                'status',
                'overall_score',
                'words_per_minute',
                'fillers_count',
                'duration_seconds',
                'audio_path',
                'slide_content',
                'created_at',
            ])
            ->with(['user.media'])
            ->get();

        $statusDistributions = [
            'completed' => 0,
            'processing' => 0,
            'pending' => 0,
            'failed' => 0,
        ];

        foreach ($sessions as $session) {
            if (array_key_exists($session->status, $statusDistributions)) {
                $statusDistributions[$session->status]++;
            }
        }

        $total = $sessions->count();
        $completed = $statusDistributions['completed'];
        $failed = $statusDistributions['failed'];
        $completedSessions = $sessions->where('status', 'completed');

        $scoredSessions = $completedSessions->filter(
            static fn (PresentationSession $session): bool => $session->overall_score !== null
        );

        $averageScore = $scoredSessions->isNotEmpty()
            ? round((float) $scoredSessions->avg('overall_score'), 1)
            : 0.0;

        $wpmValues = $completedSessions->pluck('words_per_minute')->filter(
            static fn (mixed $value): bool => $value !== null
        );
        $averageWpm = $wpmValues->isNotEmpty()
            ? round((float) $wpmValues->avg(), 1)
            : 0.0;

        $fillerValues = $completedSessions->pluck('fillers_count')->filter(
            static fn (mixed $value): bool => $value !== null
        );
        $averageFillers = $fillerValues->isNotEmpty()
            ? round((float) $fillerValues->avg(), 1)
            : 0.0;

        $durationValues = $completedSessions->pluck('duration_seconds')->filter(
            static fn (mixed $value): bool => (int) $value > 0
        );

        if ($durationValues->isEmpty()) {
            $durationValues = $sessions->pluck('duration_seconds')->filter(
                static fn (mixed $value): bool => (int) $value > 0
            );
        }

        $averageDuration = $durationValues->isNotEmpty()
            ? (int) round((float) $durationValues->avg())
            : 0;

        $withAudio = $sessions->filter(
            static fn (PresentationSession $session): bool => is_string($session->audio_path) && $session->audio_path !== ''
        )->count();

        $withSlide = $sessions->filter(
            static fn (PresentationSession $session): bool => is_string($session->slide_content) && trim($session->slide_content) !== ''
        )->count();

        $scoreBuckets = [
            '0-59' => 0,
            '60-69' => 0,
            '70-79' => 0,
            '80-89' => 0,
            '90-100' => 0,
        ];

        foreach ($scoredSessions as $session) {
            $score = (int) $session->overall_score;

            if ($score >= 90) {
                $scoreBuckets['90-100']++;
            } elseif ($score >= 80) {
                $scoreBuckets['80-89']++;
            } elseif ($score >= 70) {
                $scoreBuckets['70-79']++;
            } elseif ($score >= 60) {
                $scoreBuckets['60-69']++;
            } else {
                $scoreBuckets['0-59']++;
            }
        }

        $today = now()->startOfDay();
        $startDate = $today->copy()->subDays($days - 1);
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

            $date = $session->created_at->toDateString();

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

        $studentAggregates = [];

        foreach ($completedSessions as $session) {
            $userId = (int) $session->user_id;

            if (! isset($studentAggregates[$userId])) {
                $studentAggregates[$userId] = [
                    'user_id' => $userId,
                    'user' => $session->user,
                    'completed_count' => 0,
                    'scores' => [],
                ];
            }

            $studentAggregates[$userId]['completed_count']++;

            if ($session->overall_score !== null) {
                $studentAggregates[$userId]['scores'][] = (int) $session->overall_score;
            }
        }

        $topStudents = array_map(static function (array $aggregate): array {
            $scores = $aggregate['scores'];
            $averageScore = $scores !== []
                ? round(array_sum($scores) / count($scores), 1)
                : 0.0;
            $user = $aggregate['user'];

            return [
                'user_id' => $aggregate['user_id'],
                'name' => $user?->name ?? '',
                'email' => $user?->email ?? '',
                'avatar_url' => $user?->avatar_url,
                'sessions_count' => $aggregate['completed_count'],
                'completed_count' => $aggregate['completed_count'],
                'average_score' => $averageScore,
            ];
        }, array_values($studentAggregates));

        usort($topStudents, static function (array $left, array $right): int {
            if ($left['average_score'] !== $right['average_score']) {
                return $right['average_score'] <=> $left['average_score'];
            }

            if ($left['completed_count'] !== $right['completed_count']) {
                return $right['completed_count'] <=> $left['completed_count'];
            }

            return $left['user_id'] <=> $right['user_id'];
        });

        $topStudents = array_slice($topStudents, 0, 5);

        return response()->json([
            'data' => [
                'total' => $total,
                'completed' => $completed,
                'processing' => $statusDistributions['processing'],
                'pending' => $statusDistributions['pending'],
                'failed' => $failed,
                'completion_rate' => $total > 0 ? round($completed / $total * 100, 1) : 0.0,
                'failure_rate' => $total > 0 ? round($failed / $total * 100, 1) : 0.0,
                'average_score' => $averageScore,
                'average_wpm' => $averageWpm,
                'average_fillers' => $averageFillers,
                'average_duration_seconds' => $averageDuration,
                'with_audio' => $withAudio,
                'with_slide' => $withSlide,
                'status_distribution' => [
                    ['status' => 'completed', 'count' => $statusDistributions['completed']],
                    ['status' => 'processing', 'count' => $statusDistributions['processing']],
                    ['status' => 'pending', 'count' => $statusDistributions['pending']],
                    ['status' => 'failed', 'count' => $statusDistributions['failed']],
                ],
                'score_distribution' => array_map(
                    static fn (string $label, int $count): array => ['label' => $label, 'count' => $count],
                    array_keys($scoreBuckets),
                    array_values($scoreBuckets),
                ),
                'trend' => array_values($trendMap),
                'top_students' => $topStudents,
            ],
        ]);
    }

    /**
     * Stream filtered presentation sessions as a UTF-8 CSV download.
     */
    public function export(Request $request): StreamedResponse
    {
        $query = $this->applyFilters(PresentationSession::query(), $request)
            ->with(['user.media'])
            ->orderByDesc('created_at')
            ->orderByDesc('id');

        $filename = 'phien-thuyet-trinh-'.now()->format('Ymd-His').'.csv';

        return response()->streamDownload(function () use ($query): void {
            echo "\xEF\xBB\xBF";

            $handle = fopen('php://output', 'w');

            if ($handle === false) {
                return;
            }

            fputcsv($handle, [
                'Học viên',
                'Email',
                'Tiêu đề',
                'Trạng thái',
                'Điểm tổng quan',
                'Tốc độ (WPM)',
                'Từ đệm',
                'Thời lượng (giây)',
                'Ánh mắt (%)',
                'Tư thế',
                'Bao quát slide',
                'Diễn giải',
                'Đọc slide',
                'Ngày nộp',
                'Lỗi AI',
            ], ',', '"', '');

            $query->chunk(200, function ($sessions) use ($handle): void {
                foreach ($sessions as $session) {
                    /** @var PresentationSession $session */
                    $user = $session->user;

                    $row = [
                        $user?->name ?? '',
                        $user?->email ?? '',
                        $session->title ?? '',
                        $this->statusLabel($session->status),
                        $session->overall_score ?? '',
                        $session->words_per_minute ?? '',
                        $session->fillers_count ?? '',
                        $session->duration_seconds ?? '',
                        $session->eye_contact_percent ?? '',
                        $session->posture_score ?? '',
                        $session->slide_coverage_score ?? '',
                        $session->elaboration_quality ?? '',
                        $session->is_reading_slides === null
                            ? ''
                            : ($session->is_reading_slides ? 'Có' : 'Không'),
                        $session->created_at?->format('Y-m-d H:i:s') ?? '',
                        $session->error_message ?? '',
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
     * Display the specified presentation session.
     */
    public function show(string $id): AdminPresentationResource
    {
        $session = PresentationSession::with(['user.media'])->findOrFail($id);

        return AdminPresentationResource::make($session);
    }

    /**
     * Stream recorded audio for a presentation session.
     */
    public function streamAudio(string $id): BinaryFileResponse|JsonResponse
    {
        $session = PresentationSession::find($id);

        if (! $session || ! $session->audio_path || ! Storage::disk('local')->fileExists($session->audio_path)) {
            return response()->json([
                'message' => 'Tệp ghi âm không tồn tại.',
            ], 404);
        }

        $fullPath = Storage::disk('local')->path($session->audio_path);
        $mime = @mime_content_type($fullPath) ?: 'audio/webm';

        return response()->file($fullPath, [
            'Content-Type' => $mime,
            'Accept-Ranges' => 'bytes',
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    /**
     * Retry AI evaluation for a presentation session.
     */
    public function retry(Request $request, string $id): JsonResponse
    {
        $session = PresentationSession::findOrFail($id);

        $updated = PresentationSession::query()
            ->whereKey($session->id)
            ->where('status', 'failed')
            ->update([
                'status' => 'processing',
                'started_processing_at' => now(),
                'error_message' => null,
            ]);

        if ($updated === 0) {
            return response()->json([
                'message' => 'Chỉ có thể chấm lại các bài thuyết trình đang ở trạng thái thất bại.',
            ], 422);
        }

        $session->refresh();
        $session->load(['user.media']);
        EvaluatePresentationJob::dispatch($session);

        $this->writeAudit($request, AdminAuditAction::PresentationSessionRetried, [
            'session_id' => $session->id,
            'user_id' => $session->user_id,
            'title' => $session->title,
            'previous_status' => 'failed',
        ]);

        return response()->json([
            'message' => 'Đã gửi lại bài thuyết trình vào hàng đợi chấm điểm AI.',
            'data' => AdminPresentationResource::make($session),
        ], 202);
    }

    /**
     * Retry AI evaluation for multiple failed presentation sessions.
     */
    public function bulkRetry(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'ids' => ['required', 'array', 'min:1', 'max:50'],
            'ids.*' => ['string'],
        ]);

        /** @var list<string> $ids */
        $ids = array_values($validated['ids']);
        $sessions = PresentationSession::query()
            ->whereIn('id', $ids)
            ->get()
            ->keyBy('id');

        $retried = [];
        $skipped = [];

        foreach ($ids as $id) {
            $session = $sessions->get($id);

            if ($session === null) {
                $skipped[] = [
                    'id' => $id,
                    'reason' => 'not_found',
                ];

                continue;
            }

            if ($session->status !== 'failed') {
                $skipped[] = [
                    'id' => $id,
                    'reason' => 'not_failed',
                ];

                continue;
            }

            $updated = PresentationSession::query()
                ->whereKey($id)
                ->where('status', 'failed')
                ->update([
                    'status' => 'processing',
                    'started_processing_at' => now(),
                    'error_message' => null,
                ]);

            if ($updated === 0) {
                $skipped[] = [
                    'id' => $id,
                    'reason' => 'not_failed',
                ];

                continue;
            }

            $session->refresh();
            $session->load(['user.media']);
            EvaluatePresentationJob::dispatch($session);
            $retried[] = $id;
        }

        $this->writeAudit($request, AdminAuditAction::PresentationSessionBulkRetried, [
            'session_ids' => $retried,
            'retried' => $retried,
            'skipped' => $skipped,
        ]);

        return response()->json([
            'message' => 'Đã gửi lại '.count($retried).' phiên thuyết trình vào hàng đợi chấm điểm AI.',
            'data' => [
                'retried' => $retried,
                'skipped' => $skipped,
                'retried_count' => count($retried),
                'skipped_count' => count($skipped),
            ],
        ]);
    }

    /**
     * Delete a presentation session and its audio file.
     */
    public function destroy(Request $request, string $id): JsonResponse
    {
        $validated = $request->validate([
            'reason' => ['nullable', 'string', 'max:500'],
        ]);

        $session = PresentationSession::findOrFail($id);

        if ($session->status === 'processing') {
            return response()->json([
                'message' => 'Không thể xóa phiên đang chấm AI. Vui lòng đợi xử lý hoàn tất.',
            ], 422);
        }

        $reason = isset($validated['reason']) && is_string($validated['reason'])
            ? trim($validated['reason'])
            : null;

        $result = DB::transaction(function () use ($request, $session, $reason): array|JsonResponse {
            $locked = PresentationSession::query()
                ->whereKey($session->id)
                ->lockForUpdate()
                ->first();

            if ($locked === null) {
                abort(404);
            }

            if ($locked->status === 'processing') {
                return response()->json([
                    'message' => 'Không thể xóa phiên đang chấm AI. Vui lòng đợi xử lý hoàn tất.',
                ], 422);
            }

            $audioPath = $locked->audio_path;

            $metadata = [
                'session_id' => $locked->id,
                'user_id' => $locked->user_id,
                'title' => $locked->title,
                'status' => $locked->status,
                'audio_path' => $audioPath,
                'reason' => $reason !== '' ? $reason : null,
            ];

            $locked->delete();

            $this->writeAudit($request, AdminAuditAction::PresentationSessionDeleted, $metadata);

            return [
                'audio_path' => $audioPath,
            ];
        });

        if ($result instanceof JsonResponse) {
            return $result;
        }

        $audioPath = $result['audio_path'];

        if (is_string($audioPath) && $audioPath !== '' && Storage::disk('local')->fileExists($audioPath)) {
            Storage::disk('local')->delete($audioPath);
        }

        return response()->json([
            'message' => 'Đã xóa phiên thuyết trình thành công.',
        ]);
    }

    /**
     * Apply shared non-status filters to the presentation session query.
     *
     * @param  Builder<PresentationSession>  $query
     * @return Builder<PresentationSession>
     */
    private function applyFilters(Builder $query, Request $request, bool $includeStatus = true): Builder
    {
        $search = $request->string('search')->trim()->value();
        $student = $request->string('student')->trim()->value();
        $status = $request->string('status')->trim()->value();
        $minScore = $request->input('min_score') ?? $request->input('score_min');
        $maxScore = $request->input('max_score') ?? $request->input('score_max');
        $dateFrom = $request->input('date_from') ?? $request->input('start_date') ?? $request->input('from');
        $dateTo = $request->input('date_to') ?? $request->input('end_date') ?? $request->input('to');

        return $query
            ->when($search !== '', function ($q) use ($search): void {
                $pattern = '%'.CommunityTextHelper::escapeLike($search).'%';
                $q->where(function ($subQuery) use ($pattern): void {
                    $subQuery->whereRaw("title LIKE ? ESCAPE '!'", [$pattern])
                        ->orWhereHas('user', function ($uq) use ($pattern): void {
                            $uq->whereRaw("name LIKE ? ESCAPE '!'", [$pattern])
                                ->orWhereRaw("email LIKE ? ESCAPE '!'", [$pattern]);
                        });
                });
            })
            ->when($student !== '', function ($q) use ($student): void {
                $pattern = '%'.CommunityTextHelper::escapeLike($student).'%';
                $q->whereHas('user', function ($uq) use ($pattern): void {
                    $uq->whereRaw("name LIKE ? ESCAPE '!'", [$pattern])
                        ->orWhereRaw("email LIKE ? ESCAPE '!'", [$pattern]);
                });
            })
            ->when($includeStatus && $status !== '', fn ($q) => $q->where('status', $status))
            ->when($minScore !== null && $minScore !== '', fn ($q) => $q->where('overall_score', '>=', (int) $minScore))
            ->when($maxScore !== null && $maxScore !== '', fn ($q) => $q->where('overall_score', '<=', (int) $maxScore))
            ->when($dateFrom, fn ($q) => $q->whereDate('created_at', '>=', $dateFrom))
            ->when($dateTo, fn ($q) => $q->whereDate('created_at', '<=', $dateTo));
    }

    /**
     * Persist an admin action on a presentation session.
     *
     * @param  array<string, mixed>  $metadata
     */
    private function writeAudit(Request $request, AdminAuditAction $action, array $metadata): void
    {
        AdminAuditLog::query()->create([
            'admin_id' => $request->user()->id,
            'action' => $action,
            'subject_type' => 'presentation_session',
            'subject_id' => null,
            'metadata' => $metadata,
        ]);
    }

    private function statusLabel(string $status): string
    {
        return match ($status) {
            'completed' => 'Hoàn thành',
            'processing' => 'Đang chấm AI',
            'failed' => 'Lỗi chấm AI',
            'pending' => 'Chờ xử lý',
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
