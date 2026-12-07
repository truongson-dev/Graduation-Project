<?php

namespace Tests\Feature\Admin;

use App\Enums\CommunityPostStatus;
use App\Models\CommunityPost;
use App\Models\CommunityTopicTag;
use App\Models\PresentationSession;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AdminDashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_dashboard_returns_real_aggregates_and_recent_sessions(): void
    {
        Role::findOrCreate('admin', 'web');
        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $student = User::factory()->create(['name' => 'Nguyễn Văn A']);
        PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $student->id,
            'title' => 'Pitch hoàn thành',
            'status' => 'completed',
            'overall_score' => 90,
        ]);

        $response = $this->actingAs($admin)->getJson('/api/v1/admin/dashboard');

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'data' => [
                'users',
                'exercises' => ['active', 'total'],
                'presentations',
                'ai',
                'recent_sessions',
                'activity',
            ],
        ]);
        $this->assertCount(1, $response->json('data.recent_sessions'));
        $this->assertEquals('Nguyễn Văn A', $response->json('data.recent_sessions.0.student_name'));
        $this->assertEquals('90/100', $response->json('data.recent_sessions.0.overall_score'));
    }

    public function test_admin_dashboard_formats_zero_score_as_zero_out_of_100_and_aggregates_7_day_activity(): void
    {
        Role::findOrCreate('admin', 'web');
        $admin = User::factory()->create();
        $admin->assignRole('admin');

        PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $admin->id,
            'title' => 'Điểm không',
            'status' => 'completed',
            'overall_score' => 0,
        ]);

        $response = $this->actingAs($admin)->getJson('/api/v1/admin/dashboard');

        $response->assertOk()
            ->assertJsonPath('data.recent_sessions.0.overall_score', '0/100')
            ->assertJsonCount(7, 'data.activity');

        $todayActivity = collect($response->json('data.activity'))->last();
        $this->assertSame(now()->toDateString(), $todayActivity['date']);
        $this->assertSame(1, $todayActivity['sessions']);
        $this->assertSame(1, $todayActivity['active_users']);
        $this->assertSame(0, $todayActivity['posts']);
    }

    public function test_admin_dashboard_includes_community_statistics_and_supports_days_window(): void
    {
        Role::findOrCreate('admin', 'web');
        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $author = User::factory()->create();
        $tag = CommunityTopicTag::create([
            'slug' => 'thuyet-trinh',
            'name' => 'Thuyết trình',
            'posts_count' => 3,
            'is_active' => true,
        ]);

        $rootPost = CommunityPost::create([
            'user_id' => $author->id,
            'topic_tag_id' => $tag->id,
            'depth' => 0,
            'body' => 'Chia sẻ kinh nghiệm thuyết trình',
            'status' => CommunityPostStatus::Published,
            'likes_count' => 7,
        ]);

        CommunityPost::create([
            'user_id' => $admin->id,
            'root_id' => $rootPost->id,
            'parent_id' => $rootPost->id,
            'depth' => 1,
            'body' => 'Rất hữu ích!',
            'status' => CommunityPostStatus::Published,
            'likes_count' => 2,
        ]);

        $response = $this->actingAs($admin)->getJson('/api/v1/admin/dashboard?days=14');

        $response->assertOk()
            ->assertJsonPath('data.days', 14)
            ->assertJsonCount(14, 'data.activity')
            ->assertJsonPath('data.community.total_posts', 1)
            ->assertJsonPath('data.community.total_replies', 1)
            ->assertJsonPath('data.community.posts_today', 2)
            ->assertJsonPath('data.community.total_likes', 9)
            ->assertJsonPath('data.community.active_authors', 2)
            ->assertJsonPath('data.community.top_topics.0.name', 'Thuyết trình');

        $todayActivity = collect($response->json('data.activity'))->last();
        $this->assertSame(2, $todayActivity['posts']);
    }
}
