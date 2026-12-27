<?php

namespace App\Http\Controllers\Api\V1\Community;

use App\Enums\CommunityPostStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Community\StoreCommunityPostRequest;
use App\Http\Requests\Community\StoreCommunityReplyRequest;
use App\Http\Requests\Community\StoreCommunityReportRequest;
use App\Http\Resources\Community\CommunityPostResource;
use App\Models\CommunityPost;
use App\Models\User;
use App\Services\Community\CommunityFeedService;
use App\Services\Community\CommunityHydrationService;
use App\Services\Community\CommunityModerationService;
use App\Services\Community\CommunityWriteService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class CommunityPostController extends Controller
{
    public function __construct(
        private readonly CommunityFeedService $feedService,
        private readonly CommunityWriteService $writeService,
        private readonly CommunityHydrationService $hydrationService,
        private readonly CommunityModerationService $moderationService,
    ) {}

    /**
     * Create a new community post or multi-part self-thread.
     */
    public function store(StoreCommunityPostRequest $request): JsonResponse
    {
        /** @var User $author */
        $author = $request->user();
        $post = $this->writeService->createThread($author, $request->validated());

        $selfThreads = $this->hydrationService->fetchSelfThreadItems([$post->id]);
        $allNodes = collect([$post]);
        foreach ($selfThreads as $group) {
            foreach ($group as $item) {
                $allNodes->push($item);
            }
        }
        $viewerContext = $this->hydrationService->hydrateViewerContext($allNodes, $author);

        return response()->json([
            'data' => (new CommunityPostResource($post, $viewerContext, $selfThreads))->toArray($request),
        ], 201);
    }

    /**
     * Show a thread detail with ancestors, self-thread chain, and 2-level reply tree.
     */
    public function show(Request $request, CommunityPost $post): JsonResponse
    {
        if (
            $post->status !== CommunityPostStatus::Published
            || $post->is_hidden_by_author
            || ! $post->hasVisibleAncestors()
        ) {
            abort(404, 'Bài viết không tồn tại hoặc đã bị xóa.');
        }

        /** @var User $viewer */
        $viewer = $request->user();
        abort_unless($post->canBeViewedBy($viewer), 404);
        $detail = $this->feedService->getThreadDetail($viewer, $post);
        $context = $detail['viewer_context'];

        return response()->json([
            'data' => [
                'post' => (new CommunityPostResource($detail['post'], $context))->toArray($request),
                'root_author_id' => $detail['root_author_id'],
                'ancestors' => $detail['ancestors']
                    ->map(static fn (CommunityPost $item): array => (new CommunityPostResource($item, $context))->toArray($request))
                    ->values()
                    ->all(),
                'self_thread_items' => $detail['self_thread_items']
                    ->map(static fn (CommunityPost $item): array => (new CommunityPostResource($item, $context))->toArray($request))
                    ->values()
                    ->all(),
                'replies' => $detail['replies']
                    ->map(static fn (CommunityPost $item): array => (new CommunityPostResource($item, $context))->toArray($request))
                    ->values()
                    ->all(),
            ],
        ]);
    }

    /**
     * Lazy-load direct replies for a specific post branch.
     */
    public function replies(Request $request, CommunityPost $post): JsonResponse
    {
        if (
            $post->status !== CommunityPostStatus::Published
            || $post->is_hidden_by_author
            || ! $post->hasVisibleAncestors()
        ) {
            abort(404, 'Bài viết không tồn tại hoặc đã bị xóa.');
        }

        $validated = $request->validate([
            'cursor' => ['nullable', 'string', 'max:512'],
            'limit' => ['nullable', 'integer', 'min:1', 'max:50'],
        ]);

        /** @var User $viewer */
        $viewer = $request->user();
        abort_unless($post->canBeViewedBy($viewer), 404);
        $cursor = isset($validated['cursor']) ? (string) $validated['cursor'] : '';
        $limit = isset($validated['limit']) ? (int) $validated['limit'] : 20;
        $result = $this->feedService->getBranchReplies(
            $viewer,
            $post,
            $cursor !== '' ? $cursor : null,
            $limit,
        );

        return response()->json([
            'data' => $result['replies']
                ->map(static fn (CommunityPost $item): array => (new CommunityPostResource($item, $result['viewer_context']))->toArray($request))
                ->values()
                ->all(),
            'meta' => [
                'next_cursor' => $result['next_cursor'],
                'has_more' => $result['has_more'],
            ],
        ]);
    }

    /**
     * Stream an attachment belonging to a restricted post.
     */
    public function media(Request $request, CommunityPost $post, int $media): BinaryFileResponse
    {
        abort_unless(
            $post->status === CommunityPostStatus::Published
                && ! $post->is_hidden_by_author
                && $post->hasVisibleAncestors()
                && $post->canBeViewedBy($request->user()),
            404
        );

        $attachment = $post->media()->whereKey($media)
            ->where('collection_name', 'private_post_media')->firstOrFail();

        return response()->file($attachment->getPath(), [
            'Content-Type' => $attachment->mime_type,
            'Cache-Control' => 'private, no-store',
        ]);
    }

    /**
     * Create a reply under a post or comment node.
     */
    public function storeReply(StoreCommunityReplyRequest $request, CommunityPost $post): JsonResponse
    {
        /** @var User $author */
        $author = $request->user();
        $reply = $this->writeService->createReply($author, $post, $request->validated());
        $context = $this->hydrationService->hydrateViewerContext(collect([$reply]), $author);

        return response()->json([
            'data' => (new CommunityPostResource($reply, $context))->toArray($request),
        ], 201);
    }

    /**
     * Soft-delete a post owned by the authenticated user.
     */
    public function destroy(Request $request, CommunityPost $post): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        $this->writeService->softDeletePost($actor, $post);

        return response()->json([
            'message' => 'Đã xóa bài viết.',
        ]);
    }

    /**
     * Submit an abuse report for a community post or reply.
     */
    public function report(StoreCommunityReportRequest $request, CommunityPost $post): JsonResponse
    {
        /** @var User $reporter */
        $reporter = $request->user();
        abort_unless($post->canBeViewedBy($reporter), 404);
        $report = $this->moderationService->submitReport($reporter, $post, $request->validated());

        return response()->json([
            'data' => [
                'id' => $report->id,
                'post_id' => $report->post_id,
                'reason' => $report->reason->value,
                'status' => $report->status->value,
            ],
            'message' => 'Đã gửi báo cáo. Cảm ơn bạn đã giúp cộng đồng an toàn hơn.',
        ], 201);
    }

    /**
     * Toggle hiding a reply by the root post author.
     */
    public function hideReply(Request $request, CommunityPost $post): JsonResponse
    {
        /** @var User $actor */
        $actor = $request->user();
        $hidden = $this->writeService->toggleHideReply($actor, $post);

        return response()->json([
            'data' => [
                'id' => $post->id,
                'is_hidden_by_author' => $hidden,
            ],
        ]);
    }
}
