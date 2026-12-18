<?php

namespace Tests\Feature\Admin;

use App\Enums\AdminAuditAction;
use App\Jobs\EvaluatePresentationJob;
use App\Models\AdminAuditLog;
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

    public function test_admin_presentation_stats_returns_breakdown_averages_distributions_trend_and_top_students(): void
    {
        $otherStudent = User::factory()->create();
        $otherStudent->assignRole('student');

        $firstCompleted = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Completed one',
            'status' => 'completed',
            'overall_score' => 80,
            'words_per_minute' => 100,
            'fillers_count' => 2,
            'duration_seconds' => 60,
            'audio_path' => 'presentations/one.webm',
            'slide_content' => 'Slide content',
        ]);

        $secondCompleted = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Completed two',
            'status' => 'completed',
            'overall_score' => 90,
            'words_per_minute' => 140,
            'fillers_count' => 4,
            'duration_seconds' => 120,
            'slide_content' => '',
        ]);

        $failed = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $otherStudent->id,
            'title' => 'Failed session',
            'status' => 'failed',
            'duration_seconds' => 30,
        ]);
        $failed->created_at = now()->subDays(2);
        $failed->save();

        $processing = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $otherStudent->id,
            'title' => 'Processing session',
            'status' => 'processing',
        ]);

        $response = $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/presentations/stats?days=7')
            ->assertOk();

        $response->assertJsonPath('data.total', 4);
        $response->assertJsonPath('data.completed', 2);
        $response->assertJsonPath('data.processing', 1);
        $response->assertJsonPath('data.pending', 0);
        $response->assertJsonPath('data.failed', 1);
        $response->assertJsonPath('data.completion_rate', 50);
        $response->assertJsonPath('data.failure_rate', 25);
        $response->assertJsonPath('data.average_score', 85);
        $response->assertJsonPath('data.average_wpm', 120);
        $response->assertJsonPath('data.average_fillers', 3);
        $response->assertJsonPath('data.average_duration_seconds', 90);
        $response->assertJsonPath('data.with_audio', 1);
        $response->assertJsonPath('data.with_slide', 1);

        $statusDistribution = collect($response->json('data.status_distribution'))->keyBy('status');
        $this->assertCount(4, $statusDistribution);
        $this->assertSame(2, $statusDistribution['completed']['count']);
        $this->assertSame(1, $statusDistribution['processing']['count']);
        $this->assertSame(0, $statusDistribution['pending']['count']);
        $this->assertSame(1, $statusDistribution['failed']['count']);

        $scoreDistribution = collect($response->json('data.score_distribution'))->keyBy('label');
        $this->assertCount(5, $scoreDistribution);
        $this->assertSame(1, $scoreDistribution['80-89']['count']);
        $this->assertSame(1, $scoreDistribution['90-100']['count']);
        $this->assertSame(0, $scoreDistribution['0-59']['count']);

        $trend = collect($response->json('data.trend'));
        $this->assertCount(7, $trend);
        $todayEntry = $trend->firstWhere('date', now()->toDateString());
        $this->assertSame(3, $todayEntry['total']);
        $this->assertSame(2, $todayEntry['completed']);
        $this->assertSame(0, $todayEntry['failed']);
        $earlierEntry = $trend->firstWhere('date', now()->subDays(2)->toDateString());
        $this->assertSame(1, $earlierEntry['total']);
        $this->assertSame(1, $earlierEntry['failed']);

        $topStudents = $response->json('data.top_students');
        $this->assertCount(1, $topStudents);
        $this->assertSame($this->student->id, $topStudents[0]['user_id']);
        $this->assertSame($this->student->name, $topStudents[0]['name']);
        $this->assertSame($this->student->email, $topStudents[0]['email']);
        $this->assertSame(2, $topStudents[0]['sessions_count']);
        $this->assertSame(2, $topStudents[0]['completed_count']);
        $this->assertEquals(85, $topStudents[0]['average_score']);

        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/presentations/stats?date_from='.now()->subDay()->toDateString().'&status=failed')
            ->assertOk()
            ->assertJsonPath('data.total', 3)
            ->assertJsonPath('data.failed', 0)
            ->assertJsonPath('data.completed', 2);

        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/presentations/stats?min_score=85')
            ->assertOk()
            ->assertJsonPath('data.total', 1)
            ->assertJsonPath('data.completed', 1)
            ->assertJsonPath('data.average_score', 90);
    }

    public function test_admin_can_delete_presentation_session_with_audio_and_writes_audit_log(): void
    {
        Storage::fake('local');
        $audioPath = 'presentations/delete-me.webm';
        Storage::disk('local')->put($audioPath, 'fake-audio-content');

        $session = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Xóa phiên này',
            'status' => 'completed',
            'audio_path' => $audioPath,
        ]);

        $this->actingAs($this->admin)
            ->deleteJson("/api/v1/admin/presentations/{$session->id}", [
                'reason' => 'Dữ liệu thử nghiệm',
            ])
            ->assertOk()
            ->assertJson([
                'message' => 'Đã xóa phiên thuyết trình thành công.',
            ]);

        $this->assertDatabaseMissing('presentation_sessions', ['id' => $session->id]);
        Storage::disk('local')->assertMissing($audioPath);

        $auditLog = AdminAuditLog::query()
            ->where('action', AdminAuditAction::PresentationSessionDeleted)
            ->first();

        $this->assertNotNull($auditLog);
        $this->assertSame($this->admin->id, $auditLog->admin_id);
        $this->assertSame('presentation_session', $auditLog->subject_type);
        $this->assertNull($auditLog->subject_id);
        $this->assertSame($session->id, $auditLog->metadata['session_id']);
        $this->assertSame('Dữ liệu thử nghiệm', $auditLog->metadata['reason']);
    }

    public function test_admin_cannot_delete_processing_presentation_session(): void
    {
        $session = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Đang chấm',
            'status' => 'processing',
        ]);

        $this->actingAs($this->admin)
            ->deleteJson("/api/v1/admin/presentations/{$session->id}")
            ->assertStatus(422)
            ->assertJson([
                'message' => 'Không thể xóa phiên đang chấm AI. Vui lòng đợi xử lý hoàn tất.',
            ]);

        $this->assertDatabaseHas('presentation_sessions', ['id' => $session->id]);
        $this->assertDatabaseCount('admin_audit_logs', 0);
    }

    public function test_non_admin_cannot_access_new_presentation_admin_endpoints(): void
    {
        $session = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Protected session',
            'status' => 'failed',
        ]);

        $this->actingAs($this->student)
            ->getJson('/api/v1/admin/presentations/stats')
            ->assertStatus(403);

        $this->actingAs($this->student)
            ->get('/api/v1/admin/presentations/export')
            ->assertStatus(403);

        $this->actingAs($this->student)
            ->deleteJson("/api/v1/admin/presentations/{$session->id}")
            ->assertStatus(403);

        $this->actingAs($this->student)
            ->postJson('/api/v1/admin/presentations/bulk-retry', ['ids' => [$session->id]])
            ->assertStatus(403);
    }

    public function test_admin_bulk_retry_retries_only_failed_sessions_and_writes_audit_log(): void
    {
        Queue::fake();

        $failed = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Failed session',
            'status' => 'failed',
            'error_message' => 'Lỗi cũ',
        ]);

        $completed = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Completed session',
            'status' => 'completed',
        ]);

        $missingId = (string) Str::uuid();

        $response = $this->actingAs($this->admin)
            ->postJson('/api/v1/admin/presentations/bulk-retry', [
                'ids' => [$failed->id, $completed->id, $missingId],
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Đã gửi lại 1 phiên thuyết trình vào hàng đợi chấm điểm AI.')
            ->assertJsonPath('data.retried', [$failed->id])
            ->assertJsonPath('data.retried_count', 1)
            ->assertJsonPath('data.skipped_count', 2);

        $skipped = collect($response->json('data.skipped'))->keyBy('id');
        $this->assertSame('not_failed', $skipped[$completed->id]['reason']);
        $this->assertSame('not_found', $skipped[$missingId]['reason']);

        $failed->refresh();
        $this->assertSame('processing', $failed->status);
        $this->assertNull($failed->error_message);
        $this->assertNotNull($failed->started_processing_at);

        Queue::assertPushed(EvaluatePresentationJob::class, 1);

        $auditLog = AdminAuditLog::query()
            ->where('action', AdminAuditAction::PresentationSessionBulkRetried)
            ->first();

        $this->assertNotNull($auditLog);
        $this->assertSame($this->admin->id, $auditLog->admin_id);
        $this->assertSame('presentation_session', $auditLog->subject_type);
        $this->assertNull($auditLog->subject_id);
        $this->assertSame([$failed->id], $auditLog->metadata['retried']);
        $this->assertCount(2, $auditLog->metadata['skipped']);
    }

    public function test_admin_retry_writes_audit_log(): void
    {
        Queue::fake();

        $session = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Retry audit',
            'status' => 'failed',
        ]);

        $this->actingAs($this->admin)
            ->postJson("/api/v1/admin/presentations/{$session->id}/retry")
            ->assertStatus(202);

        $auditLog = AdminAuditLog::query()
            ->where('action', AdminAuditAction::PresentationSessionRetried)
            ->first();

        $this->assertNotNull($auditLog);
        $this->assertSame($this->admin->id, $auditLog->admin_id);
        $this->assertSame('presentation_session', $auditLog->subject_type);
        $this->assertNull($auditLog->subject_id);
        $this->assertSame($session->id, $auditLog->metadata['session_id']);
    }

    public function test_admin_export_streams_utf8_csv_with_filtered_rows(): void
    {
        PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => '=Tiêu đề xuất file',
            'status' => 'completed',
            'overall_score' => 88,
            'words_per_minute' => 130,
            'fillers_count' => 3,
            'duration_seconds' => 145,
            'eye_contact_percent' => 80,
            'posture_score' => 75,
            'slide_coverage_score' => 90,
            'elaboration_quality' => 'Tốt',
            'is_reading_slides' => false,
            'error_message' => null,
        ]);

        PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Failed export row',
            'status' => 'failed',
        ]);

        $response = $this->actingAs($this->admin)
            ->get('/api/v1/admin/presentations/export?status=completed')
            ->assertOk()
            ->assertHeader('Content-Type', 'text/csv; charset=UTF-8');

        $this->assertStringContainsString(
            'attachment; filename=phien-thuyet-trinh-',
            (string) $response->headers->get('Content-Disposition')
        );

        $content = $response->streamedContent();

        $this->assertStringStartsWith("\xEF\xBB\xBF", $content);
        $this->assertStringContainsString('Học viên', $content);
        $this->assertStringContainsString('Tiêu đề', $content);
        $this->assertStringContainsString($this->student->name, $content);
        $this->assertStringContainsString($this->student->email, $content);
        $this->assertStringContainsString("'=Tiêu đề xuất file", $content);
        $this->assertStringContainsString('Hoàn thành', $content);
        $this->assertStringNotContainsString('Failed export row', $content);
    }

    public function test_admin_presentation_resource_exposes_student_alias_and_normalized_voice_metric(): void
    {
        $session = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $this->student->id,
            'title' => 'Resource check',
            'status' => 'completed',
            'audio_path' => 'presentations/check.webm',
            'slide_content' => '  Nội dung slide  ',
            'words_per_minute' => 160,
        ]);

        $response = $this->actingAs($this->admin)
            ->getJson("/api/v1/admin/presentations/{$session->id}")
            ->assertOk()
            ->assertJsonPath('data.student.id', $this->student->id)
            ->assertJsonPath('data.audio_available', true)
            ->assertJsonPath('data.has_slide_content', true);

        $voiceMetric = collect($response->json('data.radar_metrics'))
            ->firstWhere('label', 'Nhịp điệu giọng');

        $this->assertSame(100, $voiceMetric['value']);
    }
}
