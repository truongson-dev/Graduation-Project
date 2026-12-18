<?php

namespace Tests\Feature\Profile;

use App\Enums\CommunityPostStatus;
use App\Models\CommunityPost;
use App\Models\CommunityProfile;
use App\Models\PresentationSession;
use App\Models\User;
use App\Models\UserGamification;
use App\Support\CommunityTextHelper;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProfileQueryTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_user_can_fetch_own_profile_with_stats(): void
    {
        $user = User::factory()->create(['name' => 'Tran Van A']);
        CommunityProfile::create([
            'user_id' => $user->id,
            'username' => 'tranvana',
            'headline' => 'Học viên đam mê giao tiếp',
            'bio' => 'Tự tin thuyết trình trước đám đông.',
        ]);

        PresentationSession::factory()->create([
            'user_id' => $user->id,
            'overall_score' => 85,
            'duration_seconds' => 120,
        ]);

        CommunityPost::create([
            'user_id' => $user->id,
            'content' => 'Bài viết đầu tiên của tôi',
        ]);

        $response = $this->actingAs($user, 'sanctum')->getJson('/api/v1/profile/me');

        $response->assertOk()
            ->assertJsonPath('user.id', $user->id)
            ->assertJsonPath('user.email', $user->email)
            ->assertJsonPath('community_profile.username', 'tranvana')
            ->assertJsonPath('stats.presentation_count', 1)
            ->assertJsonPath('stats.average_score', 8.5)
            ->assertJsonPath('stats.practice_duration_minutes', 2)
            ->assertJsonPath('is_own_profile', true)
            ->assertJsonPath('is_following', false)
            ->assertJsonCount(1, 'posts');
    }

    public function test_authenticated_user_can_fetch_another_users_public_profile(): void
    {
        $viewer = User::factory()->create();
        $target = User::factory()->create(['name' => 'Nguyen Van B']);
        CommunityProfile::create([
            'user_id' => $target->id,
            'username' => 'nguyenvanb',
        ]);

        $response = $this->actingAs($viewer, 'sanctum')->getJson('/api/v1/profile/nguyenvanb');

        $response->assertOk()
            ->assertJsonPath('user.id', $target->id)
            ->assertJsonPath('user.email', null)
            ->assertJsonPath('community_profile.username', 'nguyenvanb')
            ->assertJsonPath('is_own_profile', false)
            ->assertJsonPath('is_following', false);
    }

    public function test_cannot_fetch_profile_by_numeric_user_id(): void
    {
        $viewer = User::factory()->create();
        $target = User::factory()->create(['name' => 'Nguyen Van B']);
        CommunityProfile::create([
            'user_id' => $target->id,
            'username' => 'nguyenvanb',
        ]);

        $this->actingAs($viewer, 'sanctum')
            ->getJson("/api/v1/profile/{$target->id}")
            ->assertNotFound();
    }

    public function test_can_fetch_profile_by_default_username_when_community_profile_is_missing(): void
    {
        $viewer = User::factory()->create();
        $target = User::factory()->create(['name' => 'Le Minh C']);
        $defaultUsername = CommunityTextHelper::defaultUsernameFor($target);

        $this->actingAs($viewer, 'sanctum')
            ->getJson("/api/v1/profile/{$defaultUsername}")
            ->assertOk()
            ->assertJsonPath('user.id', $target->id);
    }

    public function test_shows_is_following_true_when_viewer_follows_target(): void
    {
        $viewer = User::factory()->create();
        $target = User::factory()->create();
        $username = CommunityTextHelper::defaultUsernameFor($target);

        $viewer->following()->attach($target->id);

        $response = $this->actingAs($viewer, 'sanctum')->getJson("/api/v1/profile/{$username}");

        $response->assertOk()
            ->assertJsonPath('user.id', $target->id)
            ->assertJsonPath('is_own_profile', false)
            ->assertJsonPath('is_following', true)
            ->assertJsonPath('stats.followers_count', 1);
    }

    public function test_unauthenticated_user_cannot_access_profile_endpoints(): void
    {
        $this->getJson('/api/v1/profile/me')->assertUnauthorized();
        $this->getJson('/api/v1/profile/tranvana')->assertUnauthorized();
    }

    public function test_fetching_non_existent_profile_returns_not_found(): void
    {
        $viewer = User::factory()->create();

        $this->actingAs($viewer, 'sanctum')
            ->getJson('/api/v1/profile/nonexistent_user_999')
            ->assertNotFound();
    }

    public function test_does_not_expose_hidden_unpublished_or_reply_posts_on_public_profile(): void
    {
        $owner = User::factory()->create();
        $viewer = User::factory()->create();

        $visiblePost = CommunityPost::query()->create([
            'user_id' => $owner->id,
            'body' => 'Bài công khai hợp lệ.',
            'status' => CommunityPostStatus::Published,
            'is_hidden_by_author' => false,
            'depth' => 0,
        ]);

        CommunityPost::query()->create([
            'user_id' => $owner->id,
            'body' => 'Bài ẩn không được phép lộ.',
            'status' => CommunityPostStatus::Published,
            'is_hidden_by_author' => true,
            'depth' => 0,
        ]);

        CommunityPost::query()->create([
            'user_id' => $owner->id,
            'body' => 'Bài đã lưu trữ.',
            'status' => CommunityPostStatus::Archived,
            'is_hidden_by_author' => false,
            'depth' => 0,
        ]);

        CommunityPost::query()->create([
            'user_id' => $owner->id,
            'root_id' => $visiblePost->id,
            'parent_id' => $visiblePost->id,
            'body' => 'Bình luận trả lời không phải bài viết gốc.',
            'status' => CommunityPostStatus::Published,
            'is_hidden_by_author' => false,
            'depth' => 1,
        ]);

        $this->actingAs($viewer, 'sanctum')
            ->getJson('/api/v1/profile/'.CommunityTextHelper::defaultUsernameFor($owner))
            ->assertOk()
            ->assertJsonCount(1, 'posts')
            ->assertJsonPath('posts.0.id', $visiblePost->id);
    }

    public function test_exposes_pure_reposts_with_original_post_details_on_public_profile(): void
    {
        $other = User::factory()->create(['name' => 'Tac Gia Goc']);
        CommunityProfile::create([
            'user_id' => $other->id,
            'username' => 'tacgiagoc',
            'headline' => 'Chuyên gia giao tiếp',
        ]);
        $owner = User::factory()->create();
        $viewer = User::factory()->create();

        $original = CommunityPost::query()->create([
            'user_id' => $other->id,
            'body' => 'Bài gốc từ người dùng khác.',
            'status' => CommunityPostStatus::Published,
            'is_hidden_by_author' => false,
            'depth' => 0,
            'likes_count' => 12,
            'replies_count' => 3,
        ]);

        $repost = CommunityPost::query()->create([
            'user_id' => $owner->id,
            'repost_of_id' => $original->id,
            'body' => null,
            'status' => CommunityPostStatus::Published,
            'is_hidden_by_author' => false,
            'depth' => 0,
        ]);

        $this->actingAs($viewer, 'sanctum')
            ->getJson('/api/v1/profile/'.CommunityTextHelper::defaultUsernameFor($owner))
            ->assertOk()
            ->assertJsonCount(1, 'posts')
            ->assertJsonPath('posts.0.id', $repost->id)
            ->assertJsonPath('posts.0.is_repost', true)
            ->assertJsonPath('posts.0.repost_of.id', $original->id)
            ->assertJsonPath('posts.0.repost_of.content', 'Bài gốc từ người dùng khác.')
            ->assertJsonPath('posts.0.repost_of.author.id', $other->id)
            ->assertJsonPath('posts.0.repost_of.author.name', 'Tac Gia Goc')
            ->assertJsonPath('posts.0.repost_of.author.username', 'tacgiagoc')
            ->assertJsonPath('posts.0.repost_of.author.headline', 'Chuyên gia giao tiếp')
            ->assertJsonPath('posts.0.repost_of.likes_count', 12)
            ->assertJsonPath('posts.0.repost_of.replies_count', 3)
            ->assertJsonPath('posts.0.repost_of.is_reply', false);
    }

    public function test_profile_excludes_reposts_when_original_or_ancestor_is_not_visible(): void
    {
        $author = User::factory()->create();
        $owner = User::factory()->create();
        $viewer = User::factory()->create();

        $visibleOriginal = CommunityPost::query()->create([
            'user_id' => $author->id,
            'body' => 'Bài gốc vẫn hiển thị.',
            'status' => CommunityPostStatus::Published,
            'is_hidden_by_author' => false,
            'depth' => 0,
        ]);

        $visibleRepost = CommunityPost::query()->create([
            'user_id' => $owner->id,
            'repost_of_id' => $visibleOriginal->id,
            'body' => null,
            'status' => CommunityPostStatus::Published,
            'is_hidden_by_author' => false,
            'depth' => 0,
        ]);

        $hiddenOriginal = CommunityPost::query()->create([
            'user_id' => $author->id,
            'body' => 'Bài gốc đã bị ẩn.',
            'status' => CommunityPostStatus::Published,
            'is_hidden_by_author' => true,
            'depth' => 0,
        ]);

        CommunityPost::query()->create([
            'user_id' => $owner->id,
            'repost_of_id' => $hiddenOriginal->id,
            'body' => null,
            'status' => CommunityPostStatus::Published,
            'is_hidden_by_author' => false,
            'depth' => 0,
        ]);

        $archivedOriginal = CommunityPost::query()->create([
            'user_id' => $author->id,
            'body' => 'Bài gốc đã lưu trữ.',
            'status' => CommunityPostStatus::Archived,
            'is_hidden_by_author' => false,
            'depth' => 0,
        ]);

        CommunityPost::query()->create([
            'user_id' => $owner->id,
            'repost_of_id' => $archivedOriginal->id,
            'body' => null,
            'status' => CommunityPostStatus::Published,
            'is_hidden_by_author' => false,
            'depth' => 0,
        ]);

        $hiddenRoot = CommunityPost::query()->create([
            'user_id' => $author->id,
            'body' => 'Bài gốc của luồng đã bị ẩn.',
            'status' => CommunityPostStatus::Published,
            'is_hidden_by_author' => true,
            'depth' => 0,
        ]);

        $commentInHiddenThread = CommunityPost::query()->create([
            'user_id' => $author->id,
            'root_id' => $hiddenRoot->id,
            'parent_id' => $hiddenRoot->id,
            'body' => 'Bình luận trong luồng đã bị ẩn.',
            'status' => CommunityPostStatus::Published,
            'is_hidden_by_author' => false,
            'depth' => 1,
        ]);

        CommunityPost::query()->create([
            'user_id' => $owner->id,
            'repost_of_id' => $commentInHiddenThread->id,
            'body' => null,
            'status' => CommunityPostStatus::Published,
            'is_hidden_by_author' => false,
            'depth' => 0,
        ]);

        $this->actingAs($viewer, 'sanctum')
            ->getJson('/api/v1/profile/'.CommunityTextHelper::defaultUsernameFor($owner))
            ->assertOk()
            ->assertJsonCount(1, 'posts')
            ->assertJsonPath('posts.0.id', $visibleRepost->id)
            ->assertJsonPath('posts.0.repost_of.id', $visibleOriginal->id);
    }

    public function test_profile_stats_only_aggregate_completed_presentation_sessions(): void
    {
        $user = User::factory()->create();

        PresentationSession::factory()->create([
            'user_id' => $user->id,
            'status' => 'completed',
            'overall_score' => 80,
            'duration_seconds' => 120,
        ]);

        PresentationSession::factory()->create([
            'user_id' => $user->id,
            'status' => 'processing',
            'overall_score' => 20,
            'duration_seconds' => 600,
        ]);

        PresentationSession::factory()->create([
            'user_id' => $user->id,
            'status' => 'failed',
            'overall_score' => null,
            'duration_seconds' => 300,
        ]);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/profile/me')
            ->assertOk()
            ->assertJsonPath('stats.presentation_count', 1)
            ->assertJsonPath('stats.average_score', 8)
            ->assertJsonPath('stats.practice_duration_minutes', 2);
    }

    public function test_profile_achievements_unlock_accurately_from_sql_aggregates(): void
    {
        $user = User::factory()->create();

        for ($i = 0; $i < 5; $i++) {
            PresentationSession::factory()->create([
                'user_id' => $user->id,
                'status' => 'completed',
                'overall_score' => 85,
                'duration_seconds' => 60,
            ]);
        }

        CommunityPost::query()->create([
            'user_id' => $user->id,
            'body' => 'Bài viết công khai.',
            'status' => CommunityPostStatus::Published,
            'is_hidden_by_author' => false,
            'depth' => 0,
        ]);

        $response = $this->actingAs($user, 'sanctum')
            ->getJson('/api/v1/profile/me')
            ->assertOk()
            ->assertJsonPath('stats.presentation_count', 5)
            ->assertJsonPath('stats.average_score', 8.5)
            ->assertJsonPath('stats.practice_duration_minutes', 5);

        $achievementIds = collect($response->json('achievements'))->pluck('id')->all();
        $this->assertSame(['starter', 'top_speaker', 'practice_master', 'community_voice'], $achievementIds);
    }

    public function test_returns_not_found_for_suspended_user_public_profile(): void
    {
        $viewer = User::factory()->create(['status' => 'active']);
        $suspended = User::factory()->create(['status' => 'suspended']);
        CommunityProfile::create([
            'user_id' => $suspended->id,
            'username' => 'suspendeduser',
        ]);

        $this->actingAs($viewer, 'sanctum')
            ->getJson('/api/v1/profile/suspendeduser')
            ->assertNotFound();
    }

    public function test_profile_includes_gamification_summary_with_defaults(): void
    {
        $viewer = User::factory()->create();
        $target = User::factory()->create();
        $targetUsername = CommunityTextHelper::defaultUsernameFor($target);

        UserGamification::create([
            'user_id' => $target->id,
            'total_xp' => 1240,
            'current_streak' => 6,
            'longest_streak' => 11,
            'tournament_tier' => 'Lam Ngọc',
        ]);

        $this->actingAs($viewer, 'sanctum')
            ->getJson("/api/v1/profile/{$targetUsername}")
            ->assertOk()
            ->assertJsonPath('gamification.total_xp', 1240)
            ->assertJsonPath('gamification.current_streak', 6)
            ->assertJsonPath('gamification.tournament_tier', 'Lam Ngọc');

        // Default values when user has no gamification row yet
        $this->actingAs($viewer, 'sanctum')
            ->getJson('/api/v1/profile/me')
            ->assertOk()
            ->assertJsonPath('gamification.total_xp', 0)
            ->assertJsonPath('gamification.current_streak', 0)
            ->assertJsonPath('gamification.tournament_tier', 'Đồng');
    }
}
