<?php

namespace Tests\Feature\Admin;

use App\Models\Course;
use App\Models\Lesson;
use App\Models\PresentationSession;
use App\Models\Section;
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
            'instructor_notes' => null,
        ]);

        $response = $this->actingAs($admin)->getJson('/api/v1/admin/dashboard');

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'data' => [
                'users',
                'exercises' => ['active', 'total'],
                'presentations',
                'ai',
                'pending_feedback',
                'recent_sessions',
                'activity',
            ],
        ]);
        $this->assertEquals(1, $response->json('data.pending_feedback'));
        $this->assertCount(1, $response->json('data.recent_sessions'));
        $this->assertEquals('Nguyễn Văn A', $response->json('data.recent_sessions.0.student_name'));
        $this->assertEquals('90/100', $response->json('data.recent_sessions.0.overall_score'));
    }

    public function test_admin_dashboard_pending_feedback_ignores_reviewed_or_uncompleted_sessions(): void
    {
        Role::findOrCreate('admin', 'web');
        $admin = User::factory()->create();
        $admin->assignRole('admin');

        $student = User::factory()->create();

        // Completed with instructor notes (not pending)
        PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $student->id,
            'title' => 'Đã đánh giá',
            'status' => 'completed',
            'overall_score' => 85,
            'instructor_notes' => 'Tốt lắm!',
        ]);

        // In progress without notes (not pending feedback because not completed)
        PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $student->id,
            'title' => 'Đang làm',
            'status' => 'processing',
            'instructor_notes' => null,
        ]);

        $response = $this->actingAs($admin)->getJson('/api/v1/admin/dashboard');

        $response->assertStatus(200);
        $this->assertEquals(0, $response->json('data.pending_feedback'));
    }
}
