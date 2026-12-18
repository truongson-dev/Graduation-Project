<?php

use App\Enums\AdminAuditAction;
use App\Enums\CommunityPostStatus;
use App\Enums\CommunityReportStatus;
use App\Models\AdminAuditLog;
use App\Models\CommunityPost;
use App\Models\CommunityReport;
use App\Models\CommunityTopicTag;
use App\Models\User;
use Database\Seeders\CommunityTopicTagSeeder;
use Spatie\Permission\Models\Role;

beforeEach(function () {
    $this->seed(CommunityTopicTagSeeder::class);
    Role::findOrCreate('admin', 'web');

    $this->admin = User::factory()->create();
    $this->admin->assignRole('admin');

    $this->author = User::factory()->create(['name' => 'Tác Giả Cộng Đồng']);
    $this->reporter = User::factory()->create(['name' => 'Người Báo Cáo']);
    $this->otherReporter = User::factory()->create(['name' => 'Người Báo Cáo Hai']);
    $this->viewer = User::factory()->create();

    $this->createPost = function (User $author, string $body = 'Nội dung bài viết kiểm duyệt cộng đồng.', ?int $topicTagId = null): int {
        $payload = [
            'items' => [['body' => $body]],
        ];

        if ($topicTagId !== null) {
            $payload['topic_tag_id'] = $topicTagId;
        }

        return (int) $this->actingAs($author)
            ->postJson('/api/v1/community/posts', $payload)
            ->assertCreated()
            ->json('data.id');
    };
});

it('lets users report visible posts and rejects duplicate, self, malformed, and hidden reports', function () {
    $postId = ($this->createPost)($this->author);

    $this->actingAs($this->reporter)
        ->postJson("/api/v1/community/posts/{$postId}/report", [
            'reason' => 'spam',
            'details' => '  Nội dung quảng cáo lặp lại.  ',
        ])
        ->assertCreated()
        ->assertJsonPath('data.post_id', $postId)
        ->assertJsonPath('data.reason', 'spam')
        ->assertJsonPath('data.status', 'pending');

    $report = CommunityReport::query()->firstOrFail();
    expect($report->reporter_id)->toBe($this->reporter->id);
    expect($report->details)->toBe('Nội dung quảng cáo lặp lại.');

    // Duplicate report from the same user
    $this->actingAs($this->reporter)
        ->postJson("/api/v1/community/posts/{$postId}/report", ['reason' => 'harassment'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('post');

    // Self-reporting is rejected
    $this->actingAs($this->author)
        ->postJson("/api/v1/community/posts/{$postId}/report", ['reason' => 'spam'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('post');

    // Invalid reason fails validation before persistence
    $this->actingAs($this->otherReporter)
        ->postJson("/api/v1/community/posts/{$postId}/report", ['reason' => 'unknown'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('reason');

    // Hidden posts can no longer be reported
    $this->actingAs($this->admin)
        ->postJson("/api/v1/admin/community/posts/{$postId}/moderate", ['action' => 'hide'])
        ->assertOk();

    $this->actingAs($this->otherReporter)
        ->postJson("/api/v1/community/posts/{$postId}/report", ['reason' => 'other'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('post');

    expect(CommunityReport::query()->count())->toBe(1);
});

it('blocks non-admin users from community moderation endpoints', function () {
    $postId = ($this->createPost)($this->author);
    $reportId = (int) $this->actingAs($this->reporter)
        ->postJson("/api/v1/community/posts/{$postId}/report", ['reason' => 'spam'])
        ->assertCreated()
        ->json('data.id');

    $this->actingAs($this->viewer)
        ->getJson('/api/v1/admin/community/reports')
        ->assertForbidden();

    $this->actingAs($this->viewer)
        ->postJson("/api/v1/admin/community/reports/{$reportId}/resolve", ['decision' => 'dismiss'])
        ->assertForbidden();

    $this->actingAs($this->viewer)
        ->getJson('/api/v1/admin/community/posts?status=moderated')
        ->assertForbidden();

    $this->actingAs($this->viewer)
        ->postJson("/api/v1/admin/community/posts/{$postId}/moderate", ['action' => 'hide'])
        ->assertForbidden();
});

it('groups pending reports by post, filters by reason and search, and lets admins dismiss reports', function () {
    $spamPostId = ($this->createPost)($this->author, 'Bài spam quảng cáo khóa học miễn phí.');
    $hatePostId = ($this->createPost)($this->author, 'Bài khác chứa nội dung thù ghét.');

    $firstReportId = (int) $this->actingAs($this->reporter)
        ->postJson("/api/v1/community/posts/{$spamPostId}/report", ['reason' => 'spam'])
        ->assertCreated()
        ->json('data.id');
    $this->actingAs($this->otherReporter)
        ->postJson("/api/v1/community/posts/{$spamPostId}/report", ['reason' => 'spam'])
        ->assertCreated();
    $this->actingAs($this->reporter)
        ->postJson("/api/v1/community/posts/{$hatePostId}/report", ['reason' => 'hate'])
        ->assertCreated();

    $queue = $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/community/reports')
        ->assertOk()
        ->assertJsonPath('meta.total', 2);

    $groups = collect($queue->json('data'))->keyBy('post.id');
    expect($groups->get($spamPostId)['pending_reports_count'])->toBe(2);
    expect(array_column($groups->get($spamPostId)['reports'], 'status'))->toBe(['pending', 'pending']);
    expect($groups->get($spamPostId)['post']['author']['name'])->toBe('Tác Giả Cộng Đồng');
    expect($groups->get($hatePostId)['pending_reports_count'])->toBe(1);

    // Filter by reason
    $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/community/reports?reason=hate')
        ->assertOk()
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.post.id', $hatePostId);

    // Search matches post body
    $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/community/reports?search=quang+cao')
        ->assertOk()
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.post.id', $spamPostId);

    // Dismiss one report without hiding the post
    $this->actingAs($this->admin)
        ->postJson("/api/v1/admin/community/reports/{$firstReportId}/resolve", [
            'decision' => 'dismiss',
            'note' => 'Không vi phạm chính sách.',
        ])
        ->assertOk()
        ->assertJsonPath('data.status', 'dismissed')
        ->assertJsonPath('data.resolution_note', 'Không vi phạm chính sách.');

    $post = CommunityPost::query()->findOrFail($spamPostId);
    expect($post->status)->toBe(CommunityPostStatus::Published);

    $audit = AdminAuditLog::query()
        ->where('action', AdminAuditAction::CommunityReportDismissed->value)
        ->firstOrFail();
    expect($audit->admin_id)->toBe($this->admin->id);
    expect($audit->subject_type)->toBe('community_report');
    expect($audit->subject_id)->toBe($firstReportId);
    expect($audit->metadata['post_id'])->toBe($spamPostId);

    // Remaining pending report still visible in queue
    $queueAfterDismiss = $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/community/reports')
        ->assertOk()
        ->assertJsonPath('meta.total', 2);

    $groupsAfterDismiss = collect($queueAfterDismiss->json('data'))->keyBy('post.id');
    expect($groupsAfterDismiss->get($spamPostId)['pending_reports_count'])->toBe(1);
    expect($groupsAfterDismiss->get($spamPostId)['reports'])->toHaveCount(1);

    // Already resolved report cannot be resolved again
    $this->actingAs($this->admin)
        ->postJson("/api/v1/admin/community/reports/{$firstReportId}/resolve", ['decision' => 'dismiss'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('report');

    // Dismissed filter only shows posts with dismissed reports
    $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/community/reports?status=dismissed')
        ->assertOk()
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.post.id', $spamPostId);
});

it('hides and restores a reported root post while keeping topic counters and reports in sync', function () {
    $tag = CommunityTopicTag::query()->where('slug', 'giao-tiep')->firstOrFail();
    $postId = ($this->createPost)($this->author, 'Bài viết cần ẩn tạm thời trong chuyên mục.', $tag->id);
    expect($tag->fresh()->posts_count)->toBe(1);

    $reportId = (int) $this->actingAs($this->reporter)
        ->postJson("/api/v1/community/posts/{$postId}/report", ['reason' => 'harassment'])
        ->assertCreated()
        ->json('data.id');
    $this->actingAs($this->otherReporter)
        ->postJson("/api/v1/community/posts/{$postId}/report", ['reason' => 'harassment'])
        ->assertCreated();

    $this->actingAs($this->admin)
        ->postJson("/api/v1/admin/community/reports/{$reportId}/resolve", [
            'decision' => 'hide',
            'note' => 'Ẩn tạm để rà soát.',
        ])
        ->assertOk()
        ->assertJsonPath('data.status', 'resolved')
        ->assertJsonPath('data.post.status', 'archived');

    $post = CommunityPost::query()->findOrFail($postId);
    expect($post->status)->toBe(CommunityPostStatus::Archived);
    expect($tag->fresh()->posts_count)->toBe(0);
    expect(CommunityReport::query()->where('post_id', $postId)->where('status', CommunityReportStatus::Pending)->count())->toBe(0);
    expect(CommunityReport::query()->where('post_id', $postId)->where('status', CommunityReportStatus::Resolved)->count())->toBe(2);

    $this->actingAs($this->viewer)
        ->getJson('/api/v1/community/feed?tab=for_you')
        ->assertOk()
        ->assertJsonCount(0, 'data');
    $this->actingAs($this->viewer)
        ->getJson("/api/v1/community/posts/{$postId}")
        ->assertNotFound();
    $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/community/reports')
        ->assertOk()
        ->assertJsonPath('meta.total', 0);

    $hiddenAudit = AdminAuditLog::query()
        ->where('action', AdminAuditAction::CommunityPostHidden->value)
        ->firstOrFail();
    expect($hiddenAudit->subject_type)->toBe('community_post');
    expect($hiddenAudit->subject_id)->toBe($postId);
    expect($hiddenAudit->metadata['previous_status'])->toBe('published');
    expect($hiddenAudit->metadata['new_status'])->toBe('archived');
    expect($hiddenAudit->metadata['note'])->toBe('Ẩn tạm để rà soát.');

    // Moderated posts list includes the hidden post
    $moderated = $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/community/posts?status=moderated')
        ->assertOk()
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.id', $postId)
        ->assertJsonPath('data.0.status', 'archived')
        ->assertJsonPath('data.0.pending_reports_count', 0);
    expect($moderated->json('data.0.body'))->toBe('Bài viết cần ẩn tạm thời trong chuyên mục.');

    // Restore puts the post back into feeds and restores the topic counter
    $this->actingAs($this->admin)
        ->postJson("/api/v1/admin/community/posts/{$postId}/moderate", [
            'action' => 'restore',
            'note' => 'Đã kiểm tra, không vi phạm.',
        ])
        ->assertOk()
        ->assertJsonPath('data.status', 'published');

    expect($tag->fresh()->posts_count)->toBe(1);
    $this->actingAs($this->viewer)
        ->getJson('/api/v1/community/feed?tab=for_you')
        ->assertOk()
        ->assertJsonPath('data.0.id', $postId);
    $this->actingAs($this->viewer)
        ->getJson("/api/v1/community/posts/{$postId}")
        ->assertOk()
        ->assertJsonPath('data.post.status', 'published');

    expect(AdminAuditLog::query()->where('action', AdminAuditAction::CommunityPostRestored->value)->count())->toBe(1);

    // Restoring an already published post is rejected
    $this->actingAs($this->admin)
        ->postJson("/api/v1/admin/community/posts/{$postId}/moderate", ['action' => 'restore'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('post');
});

it('removes a reported post, resolves all pending reports, and allows restoring from the moderated list', function () {
    $postId = ($this->createPost)($this->author, 'Bài viết sẽ bị gỡ khỏi cộng đồng.');

    $reportId = (int) $this->actingAs($this->reporter)
        ->postJson("/api/v1/community/posts/{$postId}/report", ['reason' => 'misinformation'])
        ->assertCreated()
        ->json('data.id');
    $this->actingAs($this->otherReporter)
        ->postJson("/api/v1/community/posts/{$postId}/report", ['reason' => 'misinformation'])
        ->assertCreated();

    $this->actingAs($this->admin)
        ->postJson("/api/v1/admin/community/reports/{$reportId}/resolve", [
            'decision' => 'remove',
            'note' => 'Thông tin sai lệch nghiêm trọng.',
        ])
        ->assertOk()
        ->assertJsonPath('data.status', 'resolved')
        ->assertJsonPath('data.post.status', 'removed');

    expect(CommunityPost::query()->findOrFail($postId)->status)->toBe(CommunityPostStatus::Removed);
    expect(CommunityReport::query()->where('post_id', $postId)->where('status', CommunityReportStatus::Pending)->count())->toBe(0);
    expect(CommunityReport::query()->where('post_id', $postId)->where('status', CommunityReportStatus::Resolved)->count())->toBe(2);

    $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/community/reports')
        ->assertOk()
        ->assertJsonPath('meta.total', 0);

    $this->actingAs($this->viewer)
        ->getJson('/api/v1/community/feed?tab=for_you')
        ->assertOk()
        ->assertJsonCount(0, 'data');

    $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/community/posts?status=removed')
        ->assertOk()
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.id', $postId)
        ->assertJsonPath('data.0.status', 'removed');

    expect(AdminAuditLog::query()->where('action', AdminAuditAction::CommunityPostRemoved->value)->firstOrFail()->metadata['report_id'])
        ->toBe($reportId);

    $this->actingAs($this->admin)
        ->postJson("/api/v1/admin/community/posts/{$postId}/moderate", ['action' => 'restore'])
        ->assertOk()
        ->assertJsonPath('data.status', 'published');

    $this->actingAs($this->viewer)
        ->getJson('/api/v1/community/feed?tab=for_you')
        ->assertOk()
        ->assertJsonPath('data.0.id', $postId);
});

it('moderates reported replies and hides their sub-branches from thread detail', function () {
    $rootId = ($this->createPost)($this->author, 'Chủ đề gốc để kiểm tra ẩn phản hồi vi phạm.');
    $commenter = User::factory()->create();

    $replyId = (int) $this->actingAs($commenter)
        ->postJson("/api/v1/community/posts/{$rootId}/replies", [
            'body' => 'Phản hồi cấp một có nội dung cần kiểm duyệt.',
        ])
        ->assertCreated()
        ->json('data.id');

    $this->actingAs($this->author)
        ->postJson("/api/v1/community/posts/{$replyId}/replies", [
            'body' => 'Phản hồi cấp hai nằm dưới nhánh vi phạm.',
        ])
        ->assertCreated();

    $this->actingAs($this->viewer)
        ->getJson("/api/v1/community/posts/{$rootId}")
        ->assertOk()
        ->assertJsonCount(2, 'data.replies');

    $this->actingAs($this->reporter)
        ->postJson("/api/v1/community/posts/{$replyId}/report", ['reason' => 'harassment'])
        ->assertCreated();

    $this->actingAs($this->admin)
        ->postJson("/api/v1/admin/community/posts/{$replyId}/moderate", ['action' => 'hide'])
        ->assertOk()
        ->assertJsonPath('data.status', 'archived');

    $this->actingAs($this->viewer)
        ->getJson("/api/v1/community/posts/{$rootId}")
        ->assertOk()
        ->assertJsonCount(0, 'data.replies');

    $this->actingAs($this->admin)
        ->postJson("/api/v1/admin/community/posts/{$replyId}/moderate", ['action' => 'restore'])
        ->assertOk()
        ->assertJsonPath('data.status', 'published');

    $this->actingAs($this->viewer)
        ->getJson("/api/v1/community/posts/{$rootId}")
        ->assertOk()
        ->assertJsonCount(2, 'data.replies');
});

it('includes repost metadata in the admin community post management list', function () {
    $postId = ($this->createPost)($this->author, 'Bài viết gốc để kiểm tra loại đăng lại.');

    $this->actingAs($this->viewer)
        ->postJson("/api/v1/community/posts/{$postId}/repost")
        ->assertOk()
        ->assertJsonPath('data.active', true);

    $repostId = CommunityPost::query()
        ->where('user_id', $this->viewer->id)
        ->where('repost_of_id', $postId)
        ->value('id');

    expect($repostId)->not->toBeNull();

    $posts = collect(
        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/community/posts?status=all&per_page=100')
            ->assertOk()
            ->json('data')
    )->keyBy('id');

    expect($posts->get($repostId)['repost_of_id'])->toBe($postId);
    expect($posts->get($postId)['repost_of_id'])->toBeNull();
});

it('returns intuitive admin context for posts, replies, and reposts', function () {
    $rootId = ($this->createPost)($this->author, 'Bài viết gốc có bình luận để xem ngữ cảnh.');
    $commenter = User::factory()->create();

    $commentId = (int) $this->actingAs($commenter)
        ->postJson("/api/v1/community/posts/{$rootId}/replies", [
            'body' => 'Bình luận cấp một nằm dưới bài viết gốc.',
        ])
        ->assertCreated()
        ->json('data.id');

    $nestedReplyId = (int) $this->actingAs($this->author)
        ->postJson("/api/v1/community/posts/{$commentId}/replies", [
            'body' => 'Phản hồi lồng bên dưới bình luận cấp một.',
        ])
        ->assertCreated()
        ->json('data.id');

    $this->actingAs($this->viewer)
        ->postJson("/api/v1/community/posts/{$rootId}/repost")
        ->assertOk()
        ->assertJsonPath('data.active', true);

    $repostId = CommunityPost::query()
        ->where('user_id', $this->viewer->id)
        ->where('repost_of_id', $rootId)
        ->value('id');

    $this->actingAs($this->admin)
        ->getJson("/api/v1/admin/community/posts/{$nestedReplyId}/context")
        ->assertOk()
        ->assertJsonPath('data.kind', 'reply')
        ->assertJsonPath('data.target.id', $nestedReplyId)
        ->assertJsonPath('data.root_post.id', $rootId)
        ->assertJsonPath('data.ancestors.0.id', $commentId);

    $this->actingAs($this->admin)
        ->getJson("/api/v1/admin/community/posts/{$repostId}/context")
        ->assertOk()
        ->assertJsonPath('data.kind', 'repost')
        ->assertJsonPath('data.target.id', $repostId)
        ->assertJsonPath('data.repost_of.id', $rootId)
        ->assertJsonPath('data.root_post.id', $rootId);

    $this->actingAs($this->admin)
        ->getJson("/api/v1/admin/community/posts/{$rootId}/context")
        ->assertOk()
        ->assertJsonPath('data.kind', 'post')
        ->assertJsonPath('data.root_post.id', $rootId)
        ->assertJsonCount(2, 'data.replies')
        ->assertJsonCount(1, 'data.reposts')
        ->assertJsonPath('data.reposts.0.id', $repostId);
});
