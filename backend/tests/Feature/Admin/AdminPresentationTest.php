<?php

namespace Tests\Feature\Admin;

use App\Jobs\EvaluatePresentationJob;
use App\Models\PresentationSession;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AdminPresentationTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;

    protected User $student;

    protected function setUp(): void
    {
        parent::setUp();
        Role::findOrCreate('admin', 'web');
        Role::findOrCreate('student', 'web');

        $this->admin = User::factory()->create();
        $this->admin->assignRole('admin');

        $this->student = User::factory()->create();
        $this->student->assignRole('student');
    }

    public function test_admin_can_list_and_filter_presentations(): void
    {
        PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Bài thuyết trình mẫu',
            'status' => 'completed',
            'overall_score' => 85,
        ]);

        $response = $this->actingAs($this->admin)->getJson('/api/v1/admin/presentations?search=mẫu&status=completed');
        $response->assertStatus(200);
        $this->assertCount(1, $response->json('data'));
    }

    public function test_admin_can_show_presentation_detail(): void
    {
        $session = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Chi tiết bài thuyết trình',
            'status' => 'completed',
            'overall_score' => 90,
            'slide_coverage_score' => 85,
            'eye_contact_percent' => 80,
            'posture_score' => 75,
            'words_per_minute' => 120,
            'transcript' => 'Xin chào mọi người',
        ]);

        $response = $this->actingAs($this->admin)->getJson("/api/v1/admin/presentations/{$session->id}");
        $response->assertStatus(200);
        $response->assertJsonPath('data.id', $session->id);
        $response->assertJsonPath('data.user.id', $this->student->id);
        $response->assertJsonPath('data.overall_score', 90);
        $response->assertJsonPath('data.audio_stream_url', "/api/v1/admin/presentations/{$session->id}/audio");
        $this->assertIsArray($response->json('data.radar_metrics'));
    }

    public function test_admin_can_save_instructor_feedback(): void
    {
        $session = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Bài thuyết trình',
            'status' => 'completed',
        ]);

        $response = $this->actingAs($this->admin)->patchJson("/api/v1/admin/presentations/{$session->id}/feedback", [
            'instructor_notes' => 'Ngắt nghỉ tốt, phát âm rõ ràng.',
        ]);

        $response->assertStatus(200);
        $this->assertEquals('Ngắt nghỉ tốt, phát âm rõ ràng.', $session->fresh()->instructor_notes);
        $this->assertTrue($session->fresh()->reviewedBy->is($this->admin));
    }

    public function test_admin_can_retry_ai_evaluation(): void
    {
        Queue::fake();

        $session = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Bài thuyết trình lỗi',
            'status' => 'failed',
        ]);

        $response = $this->actingAs($this->admin)->postJson("/api/v1/admin/presentations/{$session->id}/retry");
        $response->assertStatus(202);

        Queue::assertPushed(EvaluatePresentationJob::class);
    }

    public function test_admin_audio_streaming_returns_audio_file(): void
    {
        Storage::fake('local');
        $audioPath = 'presentations/sample.webm';
        Storage::disk('local')->put($audioPath, 'fake-audio-content');

        $session = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Thuyết trình có audio',
            'status' => 'completed',
            'audio_path' => $audioPath,
        ]);

        $response = $this->actingAs($this->admin)->get("/api/v1/admin/presentations/{$session->id}/audio");
        $response->assertStatus(200);
        $response->assertHeader('Accept-Ranges', 'bytes');
    }

    public function test_admin_audio_streaming_returns_404_json_when_missing(): void
    {
        Storage::fake('local');

        $session = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Thuyết trình mất audio',
            'status' => 'completed',
            'audio_path' => 'presentations/nonexistent.webm',
        ]);

        $response = $this->actingAs($this->admin)->getJson("/api/v1/admin/presentations/{$session->id}/audio");
        $response->assertStatus(404);
        $response->assertJson([
            'message' => 'Tệp ghi âm không tồn tại.',
        ]);
    }

    public function test_non_admin_cannot_access_admin_presentations(): void
    {
        $response = $this->actingAs($this->student)->getJson('/api/v1/admin/presentations');
        $response->assertStatus(403);
    }

    public function test_admin_can_filter_presentations_by_score_and_date(): void
    {
        $session1 = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Bài điểm cao',
            'status' => 'completed',
            'overall_score' => 95,
        ]);
        $session1->created_at = now()->subDays(5);
        $session1->save();

        $session2 = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Bài điểm thấp',
            'status' => 'completed',
            'overall_score' => 50,
        ]);
        $session2->created_at = now()->subDays(1);
        $session2->save();

        // Filter min_score = 80
        $response = $this->actingAs($this->admin)->getJson('/api/v1/admin/presentations?min_score=80');
        $response->assertStatus(200);
        $this->assertCount(1, $response->json('data'));
        $this->assertEquals('Bài điểm cao', $response->json('data.0.title'));

        // Filter date range
        $yesterday = now()->subDays(2)->toDateString();
        $tomorrow = now()->addDays(1)->toDateString();
        $dateResponse = $this->actingAs($this->admin)->getJson("/api/v1/admin/presentations?date_from={$yesterday}&date_to={$tomorrow}");
        $dateResponse->assertStatus(200);
        $this->assertCount(1, $dateResponse->json('data'));
        $this->assertEquals('Bài điểm thấp', $dateResponse->json('data.0.title'));
    }

    public function test_admin_feedback_validation_requires_instructor_notes(): void
    {
        $session = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Bài thuyết trình',
            'status' => 'completed',
        ]);

        $response = $this->actingAs($this->admin)->patchJson("/api/v1/admin/presentations/{$session->id}/feedback", [
            'instructor_notes' => '',
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors(['instructor_notes']);
    }

    public function test_admin_cannot_retry_completed_or_processing_presentations(): void
    {
        Queue::fake();

        $completed = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Completed',
            'status' => 'completed',
        ]);

        $processing = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Processing',
            'status' => 'processing',
        ]);

        $this->actingAs($this->admin)
            ->postJson("/api/v1/admin/presentations/{$completed->id}/retry")
            ->assertStatus(422);

        $this->actingAs($this->admin)
            ->postJson("/api/v1/admin/presentations/{$processing->id}/retry")
            ->assertStatus(422);

        Queue::assertNothingPushed();
    }

    public function test_admin_index_clamps_per_page_between_1_and_100(): void
    {
        PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Session 1',
            'status' => 'completed',
        ]);

        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/presentations?per_page=0')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 1);

        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/presentations?per_page=500')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 100);
    }

    public function test_admin_audio_streaming_includes_nosniff_and_rejects_directories(): void
    {
        Storage::fake('local');
        $audioPath = 'presentations/sample.webm';
        Storage::disk('local')->put($audioPath, 'fake-audio-content');

        $session = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Thuyết trình có audio',
            'status' => 'completed',
            'audio_path' => $audioPath,
        ]);

        $this->actingAs($this->admin)
            ->get("/api/v1/admin/presentations/{$session->id}/audio")
            ->assertOk()
            ->assertHeader('X-Content-Type-Options', 'nosniff');

        Storage::disk('local')->makeDirectory('presentations/folder');
        $dirSession = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Folder',
            'status' => 'completed',
            'audio_path' => 'presentations/folder',
        ]);

        $this->actingAs($this->admin)
            ->getJson("/api/v1/admin/presentations/{$dirSession->id}/audio")
            ->assertStatus(404);
    }

    public function test_admin_presentations_escapes_like_wildcards_in_search_and_student(): void
    {
        PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => '100% Success Pitch',
            'status' => 'completed',
        ]);
        PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Regular Pitch',
            'status' => 'completed',
        ]);

        $response = $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/presentations?search='.urlencode('100%'))
            ->assertOk();

        $this->assertCount(1, $response->json('data'));
        $this->assertSame('100% Success Pitch', $response->json('data.0.title'));
    }
}
