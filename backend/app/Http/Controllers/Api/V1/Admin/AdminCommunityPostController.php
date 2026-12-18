<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\CommunityPostStatus;
use App\Enums\CommunityReportStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ModerateCommunityPostRequest;
use App\Http\Resources\AdminCommunityPostResource;
use App\Models\CommunityPost;
use App\Models\User;
use App\Services\Community\CommunityModerationService;
use App\Support\CommunityTextHelper;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

class AdminCommunityPostController extends Controller
{
    /**
     * @var list<string>
     */
    private const ADMIN_POST_RELATIONS = [
        'author.communityProfile',
        'author.media',
        'topicTag',
    ];

    /**
     * List community posts filtered by moderation status.
     */
    public function index(Request $request): JsonResponse
    {
        $search = $request->string('search')->trim()->value();
        $status = $request->string('status')->trim()->value();
        if (! in_array($status, ['moderated', 'published', 'archived', 'removed', 'all'], true)) {
            $status = 'moderated';
        }

        $perPage = max(1, min($request->integer('per_page', 15), 100));

        $posts = CommunityPost::query()
            ->with(['author.communityProfile', 'author.media', 'topicTag'])
            ->withCount([
                'reports as pending_reports_count' => static fn (Builder $query): Builder => $query
                    ->where('status', CommunityReportStatus::Pending->value),
            ])
            ->when($status === 'moderated', static function (Builder $query): void {
                $query->whereIn('status', [
                    CommunityPostStatus::Archived->value,
                    CommunityPostStatus::Removed->value,
                ]);
            })
            ->when(! in_array($status, ['moderated', 'all'], true), static function (Builder $query) use ($status): void {
                $query->where('status', $status);
            })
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
            ->latest('created_at')
            ->latest('id')
            ->paginate($perPage);

        return AdminCommunityPostResource::collection($posts)->response();
    }

    /**
     * Show moderation context for a post, reply, or repost.
     *
     * @response array{
     *     data: array{
     *         target: array<string, mixed>,
     *         kind: string,
     *         repost_of: array<string, mixed>|null,
     *         root_post: array<string, mixed>|null,
     *         ancestors: list<array<string, mixed>>,
     *         replies: list<array<string, mixed>>,
     *         reposts: list<array<string, mixed>>
     *     }
     * }
     */
    public function context(Request $request, string $post): JsonResponse
    {
        $target = $this->adminPostQuery()->findOrFail($post);
        $kind = $this->resolvePostKind($target);

        $repostOf = null;
        if ($kind === 'repost' && $target->repost_of_id !== null) {
            $repostOf = $this->adminPostQuery()->find($target->repost_of_id);
        }

        $rootPost = null;
        $ancestors = collect();
        $replies = collect();
        $reposts = collect();

        if ($kind === 'post') {
            $rootPost = $target;
            $replies = $this->fetchThreadReplies($target, 50);
            $reposts = $this->fetchRepostsOf($target);
        } else {
            $contextAnchor = $kind === 'repost' ? $repostOf : $target;

            if ($contextAnchor !== null) {
                $chain = $this->fetchAncestorChain($contextAnchor);
                if ($chain->isNotEmpty()) {
                    $rootPost = $chain->first();
                    $ancestors = $chain->slice(1)->values();
                } else {
                    $rootPost = $contextAnchor;
                }

                if ($kind === 'reply') {
                    $replies = $this->adminPostQuery()
                        ->where('parent_id', $target->id)
                        ->orderBy('created_at')
                        ->orderBy('id')
                        ->limit(30)
                        ->get();
                    $reposts = $this->fetchRepostsOf($target);
                } else {
                    $isRootOriginal = $contextAnchor->parent_id === null && $contextAnchor->root_id === null;
                    $replies = $isRootOriginal
                        ? $this->fetchThreadReplies($contextAnchor, 30)
                        : $this->adminPostQuery()
                            ->where('parent_id', $contextAnchor->id)
                            ->orderBy('created_at')
                            ->orderBy('id')
                            ->limit(20)
                            ->get();
                    $reposts = $this->fetchRepostsOf($contextAnchor, $target->id);
                }
            }
        }

        $format = static fn (CommunityPost $item): array => (new AdminCommunityPostResource($item))->toArray($request);

        return response()->json([
            'data' => [
                'target' => $format($target),
                'kind' => $kind,
                'repost_of' => $repostOf !== null ? $format($repostOf) : null,
                'root_post' => $rootPost !== null ? $format($rootPost) : null,
                'ancestors' => $ancestors->map($format)->values()->all(),
                'replies' => $replies->map($format)->values()->all(),
                'reposts' => $reposts->map($format)->values()->all(),
            ],
        ]);
    }

    /**
     * Hide, remove, or restore a community post.
     */
    public function moderate(
        ModerateCommunityPostRequest $request,
        CommunityPost $post,
        CommunityModerationService $moderationService,
    ): JsonResponse {
        /** @var User $admin */
        $admin = $request->user();
        $action = (string) $request->validated('action');
        $note = $request->validated('note');
        $note = is_string($note) ? $note : null;

        $moderated = $moderationService->moderatePost($admin, $post, $action, $note);
        $moderated->load(['author.communityProfile', 'author.media', 'topicTag']);
        $moderated->loadCount([
            'reports as pending_reports_count' => static fn (Builder $query): Builder => $query
                ->where('status', CommunityReportStatus::Pending->value),
        ]);

        $messages = [
            'hide' => 'Đã ẩn bài viết.',
            'remove' => 'Đã gỡ bài viết.',
            'restore' => 'Đã khôi phục bài viết.',
        ];

        return response()->json([
            'data' => (new AdminCommunityPostResource($moderated))->toArray($request),
            'message' => $messages[$action] ?? 'Đã cập nhật bài viết.',
        ]);
    }

    private function adminPostQuery(): Builder
    {
        return CommunityPost::query()
            ->withTrashed()
            ->with(self::ADMIN_POST_RELATIONS)
            ->withCount([
                'reports as pending_reports_count' => static fn (Builder $query): Builder => $query
                    ->where('status', CommunityReportStatus::Pending->value),
            ]);
    }

    private function resolvePostKind(CommunityPost $post): string
    {
        if ($post->repost_of_id !== null) {
            return 'repost';
        }

        if ($post->parent_id !== null || $post->depth > 0) {
            return 'reply';
        }

        return 'post';
    }

    /**
     * @return Collection<int, CommunityPost>
     */
    private function fetchAncestorChain(CommunityPost $post): Collection
    {
        $chain = collect();
        $visited = [$post->id => true];
        $parentId = $post->parent_id;
        $hops = 0;

        while ($parentId !== null && $hops < 100) {
            if (isset($visited[$parentId])) {
                break;
            }

            $visited[$parentId] = true;
            $parent = $this->adminPostQuery()->find($parentId);
            if ($parent === null) {
                break;
            }

            $chain->prepend($parent);
            $parentId = $parent->parent_id;
            $hops++;
        }

        return $chain->values();
    }

    /**
     * @return Collection<int, CommunityPost>
     */
    private function fetchThreadReplies(CommunityPost $post, int $limit): Collection
    {
        return $this->adminPostQuery()
            ->where(function (Builder $query) use ($post): void {
                $query->where('root_id', $post->id)
                    ->orWhere('parent_id', $post->id);
            })
            ->where('id', '!=', $post->id)
            ->orderBy('created_at')
            ->orderBy('id')
            ->limit($limit)
            ->get();
    }

    /**
     * @return Collection<int, CommunityPost>
     */
    private function fetchRepostsOf(CommunityPost $post, ?int $excludePostId = null): Collection
    {
        return $this->adminPostQuery()
            ->where('repost_of_id', $post->id)
            ->when($excludePostId !== null, static fn (Builder $query): Builder => $query->where('id', '!=', $excludePostId))
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->limit(20)
            ->get();
    }
}
