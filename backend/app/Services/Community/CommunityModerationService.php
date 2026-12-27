<?php

namespace App\Services\Community;

use App\Enums\AdminAuditAction;
use App\Enums\CommunityPostStatus;
use App\Enums\CommunityReportReason;
use App\Enums\CommunityReportStatus;
use App\Models\AdminAuditLog;
use App\Models\CommunityPost;
use App\Models\CommunityReport;
use App\Models\CommunityTopicTag;
use App\Models\User;
use App\Support\CommunityTextHelper;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CommunityModerationService
{
    public function __construct(
        private readonly CommunityWriteService $writeService,
        private readonly CommunityTrendingService $trendingService,
    ) {}

    /**
     * Submit an abuse report for a visible community post.
     *
     * @param  array{reason: CommunityReportReason|string, details?: string|null}  $data
     *
     * @throws ValidationException
     */
    public function submitReport(User $reporter, CommunityPost $post, array $data): CommunityReport
    {
        $reportedPost = CommunityPost::query()
            ->whereKey($post->id)
            ->whereNull('deleted_at')
            ->where('status', CommunityPostStatus::Published->value)
            ->where('is_hidden_by_author', false)
            ->first();

        if ($reportedPost === null || ! $reportedPost->hasVisibleAncestors()) {
            throw ValidationException::withMessages([
                'post' => ['Bài viết không còn khả dụng để báo cáo.'],
            ]);
        }

        if ($reportedPost->user_id === $reporter->id) {
            throw ValidationException::withMessages([
                'post' => ['Bạn không thể báo cáo bài viết của chính mình.'],
            ]);
        }

        $reason = $data['reason'] instanceof CommunityReportReason
            ? $data['reason']
            : CommunityReportReason::from((string) $data['reason']);
        $details = $this->normalizeNote($data['details'] ?? null);

        $alreadyReported = CommunityReport::query()
            ->where('reporter_id', $reporter->id)
            ->where('post_id', $reportedPost->id)
            ->exists();

        if ($alreadyReported) {
            throw ValidationException::withMessages([
                'post' => ['Bạn đã báo cáo bài viết này.'],
            ]);
        }

        try {
            return CommunityReport::query()->create([
                'reporter_id' => $reporter->id,
                'post_id' => $reportedPost->id,
                'reason' => $reason,
                'details' => $details,
                'status' => CommunityReportStatus::Pending,
            ]);
        } catch (UniqueConstraintViolationException) {
            throw ValidationException::withMessages([
                'post' => ['Bạn đã báo cáo bài viết này.'],
            ]);
        }
    }

    /**
     * Resolve a pending report by dismissing it or moderating the reported post.
     *
     * @throws ValidationException
     */
    public function resolveReport(User $admin, CommunityReport $report, string $decision, ?string $note = null): CommunityReport
    {
        if (! in_array($decision, ['dismiss', 'hide', 'remove'], true)) {
            throw ValidationException::withMessages([
                'decision' => ['Quyết định xử lý không hợp lệ.'],
            ]);
        }

        $normalizedNote = $this->normalizeNote($note);

        $result = DB::transaction(function () use ($admin, $report, $decision, $normalizedNote): array {
            $lockedReport = CommunityReport::query()
                ->whereKey($report->id)
                ->lockForUpdate()
                ->first();

            if ($lockedReport === null) {
                abort(404);
            }

            if ($lockedReport->status !== CommunityReportStatus::Pending) {
                throw ValidationException::withMessages([
                    'report' => ['Báo cáo này đã được xử lý.'],
                ]);
            }

            if ($decision === 'dismiss') {
                $lockedReport->update([
                    'status' => CommunityReportStatus::Dismissed,
                    'resolved_by' => $admin->id,
                    'resolved_at' => now(),
                    'resolution_note' => $normalizedNote,
                ]);

                $this->writeAudit(
                    $admin,
                    AdminAuditAction::CommunityReportDismissed,
                    'community_report',
                    $lockedReport->id,
                    array_filter([
                        'post_id' => $lockedReport->post_id,
                        'note' => $normalizedNote,
                    ], static fn (mixed $value): bool => $value !== null),
                );

                return ['report' => $lockedReport, 'post_changed' => false];
            }

            $lockedPost = CommunityPost::query()
                ->whereKey($lockedReport->post_id)
                ->lockForUpdate()
                ->first();

            if ($lockedPost === null) {
                throw ValidationException::withMessages([
                    'post' => ['Bài viết đã bị tác giả xóa, không thể thực hiện thao tác này.'],
                ]);
            }

            $this->applyPostModeration($lockedPost, $decision, $admin, $normalizedNote, (int) $lockedReport->id);

            return [
                'report' => $lockedReport->fresh() ?? $lockedReport,
                'post_changed' => true,
            ];
        }, 3);

        if ($result['post_changed']) {
            $this->trendingService->forgetCache();
        }

        /** @var CommunityReport $freshReport */
        $freshReport = $result['report'];

        return $freshReport;
    }

    /**
     * Hide, remove, or restore a community post.
     *
     * @throws ValidationException
     */
    public function moderatePost(User $admin, CommunityPost $post, string $action, ?string $note = null): CommunityPost
    {
        if (! in_array($action, ['hide', 'remove', 'restore'], true)) {
            throw ValidationException::withMessages([
                'action' => ['Hành động không hợp lệ.'],
            ]);
        }

        $normalizedNote = $this->normalizeNote($note);

        $updated = DB::transaction(function () use ($admin, $post, $action, $normalizedNote): CommunityPost {
            $lockedPost = CommunityPost::query()
                ->whereKey($post->id)
                ->lockForUpdate()
                ->first();

            if ($lockedPost === null) {
                throw ValidationException::withMessages([
                    'post' => ['Bài viết đã bị tác giả xóa, không thể thực hiện thao tác này.'],
                ]);
            }

            $this->applyPostModeration($lockedPost, $action, $admin, $normalizedNote);

            return $lockedPost->fresh() ?? $lockedPost;
        }, 3);

        $this->trendingService->forgetCache();

        return $updated;
    }

    /**
     * Transition a locked post to its new moderation status and record side effects.
     *
     * @throws ValidationException
     */
    private function applyPostModeration(
        CommunityPost $post,
        string $action,
        User $admin,
        ?string $note,
        ?int $reportId = null,
    ): void {
        if ($post->trashed() || $post->status === CommunityPostStatus::Deleted) {
            throw ValidationException::withMessages([
                'post' => ['Bài viết đã bị tác giả xóa, không thể thực hiện thao tác này.'],
            ]);
        }

        $previousStatus = $post->status;

        [$targetStatus, $allowedFrom, $auditAction, $invalidMessage] = match ($action) {
            'hide' => [
                CommunityPostStatus::Archived,
                [CommunityPostStatus::Published],
                AdminAuditAction::CommunityPostHidden,
                'Chỉ có thể ẩn bài viết đang xuất bản.',
            ],
            'remove' => [
                CommunityPostStatus::Removed,
                [CommunityPostStatus::Published, CommunityPostStatus::Archived],
                AdminAuditAction::CommunityPostRemoved,
                'Chỉ có thể gỡ bài viết đang xuất bản hoặc đã ẩn.',
            ],
            'restore' => [
                CommunityPostStatus::Published,
                [CommunityPostStatus::Archived, CommunityPostStatus::Removed],
                AdminAuditAction::CommunityPostRestored,
                'Chỉ có thể khôi phục bài viết đã ẩn hoặc đã gỡ.',
            ],
            default => throw ValidationException::withMessages([
                'action' => ['Hành động không hợp lệ.'],
            ]),
        };

        if (! in_array($previousStatus, $allowedFrom, true)) {
            throw ValidationException::withMessages([
                'post' => [$invalidMessage],
            ]);
        }

        $post->update(['status' => $targetStatus]);

        $isRootPostWithTopic = $post->depth === 0
            && $post->root_id === null
            && $post->repost_of_id === null
            && $post->topic_tag_id !== null
            && $post->audience_owner_id === null;

        if ($isRootPostWithTopic) {
            if ($targetStatus === CommunityPostStatus::Published) {
                CommunityTopicTag::query()->whereKey($post->topic_tag_id)->increment('posts_count');
            } elseif ($previousStatus === CommunityPostStatus::Published) {
                $this->writeService->decrementFloorZero(
                    'community_topic_tags',
                    (int) $post->topic_tag_id,
                    'posts_count',
                );
            }
        }

        if (in_array($action, ['hide', 'remove'], true)) {
            CommunityReport::query()
                ->where('post_id', $post->id)
                ->where('status', CommunityReportStatus::Pending->value)
                ->update([
                    'status' => CommunityReportStatus::Resolved->value,
                    'resolved_by' => $admin->id,
                    'resolved_at' => now(),
                    'resolution_note' => $note,
                ]);
        }

        $this->writeAudit(
            $admin,
            $auditAction,
            'community_post',
            (int) $post->id,
            array_filter([
                'previous_status' => $previousStatus->value,
                'new_status' => $targetStatus->value,
                'note' => $note,
                'report_id' => $reportId,
            ], static fn (mixed $value): bool => $value !== null),
        );
    }

    /**
     * Persist an admin moderation action for later auditing.
     *
     * @param  array<string, mixed>  $metadata
     */
    private function writeAudit(
        User $admin,
        AdminAuditAction $action,
        string $subjectType,
        int $subjectId,
        array $metadata = [],
    ): void {
        AdminAuditLog::query()->create([
            'admin_id' => $admin->id,
            'action' => $action,
            'subject_type' => $subjectType,
            'subject_id' => $subjectId,
            'metadata' => $metadata,
        ]);
    }

    private function normalizeNote(?string $value): ?string
    {
        if ($value === null) {
            return null;
        }

        $trimmed = CommunityTextHelper::trimUnicode($value);

        return $trimmed !== '' ? $trimmed : null;
    }
}
