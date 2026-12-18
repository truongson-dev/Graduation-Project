<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\CommunityReportReason;
use App\Enums\CommunityReportStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ResolveCommunityReportRequest;
use App\Http\Resources\AdminCommunityPostResource;
use App\Http\Resources\AdminCommunityReportResource;
use App\Models\CommunityPost;
use App\Models\CommunityReport;
use App\Models\User;
use App\Services\Community\CommunityModerationService;
use App\Support\CommunityTextHelper;
use Carbon\CarbonImmutable;
use DateTimeInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminCommunityReportController extends Controller
{
    /**
     * List reported posts grouped by post for the moderation queue.
     */
    public function index(Request $request): JsonResponse
    {
        $status = $request->string('status')->trim()->value();
        if (! in_array($status, ['pending', 'resolved', 'dismissed', 'all'], true)) {
            $status = 'pending';
        }

        $reasonInput = $request->string('reason')->trim()->value();
        $reason = in_array($reasonInput, array_column(CommunityReportReason::cases(), 'value'), true)
            ? $reasonInput
            : null;

        $search = $request->string('search')->trim()->value();
        $perPage = max(1, min($request->integer('per_page', 15), 100));

        $reportFilter = static function (Builder $query) use ($status, $reason): void {
            if ($status !== 'all') {
                $query->where('status', $status);
            }

            if ($reason !== null) {
                $query->where('reason', $reason);
            }
        };

        $postsQuery = CommunityPost::query()
            ->withTrashed()
            ->with(['author.communityProfile', 'author.media', 'topicTag'])
            ->whereHas('reports', $reportFilter)
            ->withCount([
                'reports as pending_reports_count' => static fn (Builder $query): Builder => $query
                    ->where('status', CommunityReportStatus::Pending->value),
            ])
            ->withMax(['reports as latest_reported_at' => $reportFilter], 'created_at')
            ->when($search !== '', static function (Builder $query) use ($search): void {
                $bodyPattern = '%'.CommunityTextHelper::escapeLike(CommunityTextHelper::normalizeForSearch($search)).'%';
                $namePattern = '%'.CommunityTextHelper::escapeLike($search).'%';
                $query->where(function (Builder $subQuery) use ($bodyPattern, $namePattern): void {
                    $subQuery->whereRaw("body_search LIKE ? ESCAPE '!'", [$bodyPattern])
                        ->orWhereHas('author', function (Builder $authorQuery) use ($namePattern): void {
                            $authorQuery->whereRaw("name LIKE ? ESCAPE '!'", [$namePattern]);
                        });
                });
            })
            ->orderByDesc('latest_reported_at')
            ->orderByDesc('id');

        $posts = $postsQuery->paginate($perPage);

        $postIds = $posts->getCollection()
            ->pluck('id')
            ->map(static fn (mixed $id): int => (int) $id)
            ->all();

        $reportsByPost = CommunityReport::query()
            ->whereIn('post_id', $postIds)
            ->when($status !== 'all', static fn (Builder $query): Builder => $query->where('status', $status))
            ->when($reason !== null, static fn (Builder $query): Builder => $query->where('reason', $reason))
            ->with(['reporter:id,name', 'resolvedBy:id,name'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->get()
            ->groupBy('post_id');

        $data = $posts->getCollection()->map(function (CommunityPost $post) use ($reportsByPost, $request): array {
            $reports = $reportsByPost->get($post->id, collect());
            $latestReportedAt = $post->getAttribute('latest_reported_at');

            return [
                'post' => (new AdminCommunityPostResource($post))->toArray($request),
                'pending_reports_count' => (int) $post->getAttribute('pending_reports_count'),
                'latest_reported_at' => is_string($latestReportedAt) && $latestReportedAt !== ''
                    ? CarbonImmutable::parse($latestReportedAt)->format(DateTimeInterface::ATOM)
                    : null,
                'reports' => $reports
                    ->map(static fn (CommunityReport $report): array => (new AdminCommunityReportResource($report))->toArray($request))
                    ->values()
                    ->all(),
            ];
        })->values()->all();

        return response()->json([
            'data' => $data,
            'meta' => [
                'current_page' => $posts->currentPage(),
                'last_page' => $posts->lastPage(),
                'per_page' => $posts->perPage(),
                'total' => $posts->total(),
            ],
        ]);
    }

    /**
     * Resolve a pending community report by dismissing it or moderating the reported post.
     */
    public function resolve(
        ResolveCommunityReportRequest $request,
        CommunityReport $report,
        CommunityModerationService $moderationService,
    ): JsonResponse {
        /** @var User $admin */
        $admin = $request->user();
        $decision = (string) $request->validated('decision');
        $note = $request->validated('note');
        $note = is_string($note) ? $note : null;

        $resolved = $moderationService->resolveReport($admin, $report, $decision, $note);
        $resolved->load([
            'reporter:id,name',
            'resolvedBy:id,name',
            'post.author.communityProfile',
            'post.author.media',
            'post.topicTag',
        ]);

        $messages = [
            'dismiss' => 'Đã bỏ qua báo cáo.',
            'hide' => 'Đã ẩn bài viết được báo cáo.',
            'remove' => 'Đã gỡ bài viết được báo cáo.',
        ];

        return response()->json([
            'data' => (new AdminCommunityReportResource($resolved))->toArray($request),
            'message' => $messages[$decision] ?? 'Đã xử lý báo cáo.',
        ]);
    }
}
