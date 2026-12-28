<?php

use App\Enums\AdminAuditAction;
use App\Jobs\EvaluateDebateSessionJob;
use App\Models\AdminAuditLog;
use App\Models\AiUsageLog;
use App\Models\DebateSession;
use App\Models\DebateTurn;
use App\Models\User;
use Illuminate\Support\Facades\Queue;
use Spatie\Permission\Models\Role;

beforeEach(function () {
    Role::findOrCreate('admin', 'web');
    Role::findOrCreate('student', 'web');

    $this->admin = User::factory()->create();
    $this->admin->assignRole('admin');

    $this->student = User::factory()->create([
        'name' => 'Trần Minh Anh',
        'email' => 'minhanh@example.com',
    ]);
    $this->student->assignRole('student');

    $this->otherStudent = User::factory()->create([
        'name' => 'Lê Quốc Bảo',
        'email' => 'quocbao@example.com',
    ]);
});

it('lists and filters debate sessions across all students', function () {
    $completed = DebateSession::factory()->create([
        'user_id' => $this->student->id,
        'status' => 'completed',
        'language' => 'vi',
        'learner_side' => 'pro',
        'topic_text' => 'Học sinh nên được học lập trình từ tiểu học.',
        'topic_source' => 'bank',
        'overall_score' => 85,
        'score_band' => 'strong',
        'xp_awarded' => 30,
    ]);

    $failed = DebateSession::factory()->create([
        'user_id' => $this->otherStudent->id,
        'status' => 'failed',
        'language' => 'en',
        'learner_side' => 'con',
        'topic_text' => 'Students should learn programming early in school.',
        'topic_source' => 'custom',
        'overall_score' => null,
        'score_band' => null,
        'error_message' => 'Judge failed',
    ]);

    $inProgress = DebateSession::factory()->create([
        'user_id' => $this->student->id,
        'status' => 'in_progress',
        'language' => 'vi',
        'learner_side' => 'pro',
    ]);

    $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/debate/sessions')
        ->assertOk()
        ->assertJsonPath('meta.total', 3);

    $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/debate/sessions?status=completed')
        ->assertOk()
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.id', $completed->id)
        ->assertJsonPath('data.0.user.name', 'Trần Minh Anh')
        ->assertJsonPath('data.0.overall_score', 85)
        ->assertJsonPath('data.0.score_band', 'strong');

    $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/debate/sessions?language=en&side=con')
        ->assertOk()
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.id', $failed->id);

    $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/debate/sessions?search=Minh+Anh')
        ->assertOk()
        ->assertJsonPath('meta.total', 2);

    $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/debate/sessions?min_score=80')
        ->assertOk()
        ->assertJsonPath('meta.total', 1)
        ->assertJsonPath('data.0.id', $completed->id);

    $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/debate/sessions?per_page=1')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('meta.total', 3)
        ->assertJsonPath('meta.last_page', 3);

    expect($inProgress->id)->not->toBe($completed->id);
});

it('shows a debate session with turns, report, and learner details', function () {
    $session = DebateSession::factory()->create([
        'user_id' => $this->student->id,
        'status' => 'completed',
        'language' => 'vi',
        'learner_side' => 'pro',
        'overall_score' => 81,
        'score_band' => 'strong',
        'xp_awarded' => 30,
        'report_json' => ['summary' => 'Báo cáo tổng quan', 'xp' => ['awarded' => 30]],
    ]);

    DebateTurn::factory()->create([
        'debate_session_id' => $session->id,
        'turn_index' => 1,
        'phase' => 'opening',
        'side' => 'pro',
        'speaker' => 'learner',
        'status' => 'completed',
        'content' => 'Lập luận mở bài của người học.',
        'model' => null,
        'latency_ms' => null,
    ]);

    DebateTurn::factory()->create([
        'debate_session_id' => $session->id,
        'turn_index' => 2,
        'phase' => 'opening',
        'side' => 'con',
        'speaker' => 'ai',
        'status' => 'completed',
        'content' => 'Phản hồi mở bài của AI.',
        'model' => 'gemini-3.1-flash-lite',
        'latency_ms' => 1200,
    ]);

    $this->actingAs($this->admin)
        ->getJson("/api/v1/admin/debate/sessions/{$session->id}")
        ->assertOk()
        ->assertJsonPath('data.id', $session->id)
        ->assertJsonPath('data.user.name', 'Trần Minh Anh')
        ->assertJsonPath('data.report.summary', 'Báo cáo tổng quan')
        ->assertJsonCount(2, 'data.turns')
        ->assertJsonPath('data.turns.1.model', 'gemini-3.1-flash-lite')
        ->assertJsonPath('data.turns.1.latency_ms', 1200);
});

it('returns debate session statistics including bands, languages, trend, topics, and AI cost', function () {
    $this->travelTo(now()->startOfDay()->addHours(10));

    $completeVi = DebateSession::factory()->create([
        'user_id' => $this->student->id,
        'status' => 'completed',
        'language' => 'vi',
        'topic_text' => 'Chủ đề A',
        'overall_score' => 85,
        'score_band' => 'strong',
        'xp_awarded' => 30,
        'completed_at' => now(),
    ]);

    DebateSession::factory()->create([
        'user_id' => $this->otherStudent->id,
        'status' => 'completed',
        'language' => 'en',
        'topic_text' => 'Topic B',
        'overall_score' => 55,
        'score_band' => 'developing',
        'xp_awarded' => 20,
        'completed_at' => now(),
    ]);

    DebateSession::factory()->create([
        'user_id' => $this->student->id,
        'status' => 'failed',
        'language' => 'vi',
        'topic_text' => 'Chủ đề A',
        'error_message' => 'Judge failed',
    ]);

    DebateSession::factory()->create([
        'user_id' => $this->student->id,
        'status' => 'judging',
        'language' => 'vi',
        'topic_text' => 'Chủ đề A',
    ]);

    AiUsageLog::query()->create([
        'feature' => 'debate_judge',
        'component' => 'debate_judge',
        'provider' => 'gemini',
        'model' => 'gemini-3.1-flash-lite',
        'status' => 'success',
        'user_id' => $this->student->id,
        'input_tokens' => 100,
        'output_tokens' => 50,
        'estimated_cost_usd' => 0.0012,
    ]);

    $response = $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/debate/sessions/stats?days=7')
        ->assertOk();

    $data = $response->json('data');

    expect($data['total'])->toBe(4)
        ->and($data['completed'])->toBe(2)
        ->and($data['failed'])->toBe(1)
        ->and($data['judging'])->toBe(1)
        ->and((float) $data['completion_rate'])->toBe(50.0)
        ->and((float) $data['average_score'])->toBe(70.0)
        ->and($data['xp_awarded_total'])->toBe(50)
        ->and($data['ai_usage']['calls'])->toBe(1)
        ->and((float) $data['ai_usage']['cost_usd'])->toBe(0.0012)
        ->and($data['trend'])->toHaveCount(7)
        ->and(collect($data['language_distribution'])->firstWhere('language', 'vi')['count'])->toBe(3)
        ->and(collect($data['language_distribution'])->firstWhere('language', 'en')['count'])->toBe(1)
        ->and(collect($data['score_band_distribution'])->firstWhere('key', 'strong')['count'])->toBe(1)
        ->and(collect($data['score_band_distribution'])->firstWhere('key', 'developing')['count'])->toBe(1)
        ->and($data['top_topics'][0]['topic_text'])->toBe('Chủ đề A')
        ->and($data['top_topics'][0]['count'])->toBe(3);

    expect($completeVi->fresh()->overall_score)->toBe(85);
});

it('exports filtered debate sessions as a UTF-8 CSV download', function () {
    DebateSession::factory()->create([
        'user_id' => $this->student->id,
        'status' => 'completed',
        'language' => 'vi',
        'learner_side' => 'pro',
        'topic_text' => 'Chủ đề xuất CSV',
        'overall_score' => 88,
        'score_band' => 'strong',
        'xp_awarded' => 30,
    ]);

    DebateSession::factory()->create([
        'user_id' => $this->otherStudent->id,
        'status' => 'failed',
        'language' => 'en',
        'topic_text' => 'Failed topic',
        'error_message' => 'Judge failed',
    ]);

    $response = $this->actingAs($this->admin)
        ->get('/api/v1/admin/debate/sessions/export?status=completed');

    $response->assertOk();

    expect($response->headers->get('content-type'))->toContain('text/csv');

    $csv = $response->streamedContent();

    expect($csv)
        ->toContain('Học viên')
        ->toContain('Chủ đề')
        ->toContain('Trần Minh Anh')
        ->toContain('Chủ đề xuất CSV')
        ->not->toContain('Failed topic');
});

it('bulk retries failed sessions, skips invalid ones, and writes an audit log', function () {
    Queue::fake();

    $failedA = DebateSession::factory()->create([
        'user_id' => $this->student->id,
        'status' => 'failed',
        'error_message' => 'Failed A',
    ]);
    $failedB = DebateSession::factory()->create([
        'user_id' => $this->otherStudent->id,
        'status' => 'failed',
        'error_message' => 'Failed B',
    ]);
    $completed = DebateSession::factory()->create([
        'user_id' => $this->student->id,
        'status' => 'completed',
    ]);
    $missingId = '00000000-0000-0000-0000-000000000000';

    $this->actingAs($this->admin)
        ->postJson('/api/v1/admin/debate/sessions/bulk-retry', [
            'ids' => [$failedA->id, $failedB->id, $completed->id, $missingId],
        ])
        ->assertOk()
        ->assertJsonPath('data.retried_count', 2)
        ->assertJsonPath('data.skipped_count', 2)
        ->assertJsonStructure(['data' => ['retried', 'skipped', 'retried_count', 'skipped_count']]);

    expect($failedA->fresh()->status)->toBe('judging')
        ->and($failedB->fresh()->status)->toBe('judging')
        ->and($failedA->fresh()->error_message)->toBeNull()
        ->and($completed->fresh()->status)->toBe('completed');

    Queue::assertPushed(EvaluateDebateSessionJob::class, 2);

    $audit = AdminAuditLog::query()->where('action', AdminAuditAction::DebateSessionRetried)->first();

    expect($audit)->not->toBeNull()
        ->and($audit->admin_id)->toBe($this->admin->id)
        ->and($audit->subject_type)->toBe('debate_session')
        ->and($audit->metadata['bulk'])->toBeTrue()
        ->and($audit->metadata['retried'])->toEqualCanonicalizing([$failedA->id, $failedB->id]);
});

it('forbids non-admin users and guests from admin debate session endpoints', function () {
    $session = DebateSession::factory()->create([
        'user_id' => $this->student->id,
        'status' => 'failed',
    ]);

    $this->actingAs($this->student)
        ->getJson('/api/v1/admin/debate/sessions')
        ->assertForbidden();

    $this->actingAs($this->student)
        ->getJson('/api/v1/admin/debate/sessions/stats')
        ->assertForbidden();

    $this->actingAs($this->student)
        ->get('/api/v1/admin/debate/sessions/export')
        ->assertForbidden();

    $this->actingAs($this->student)
        ->getJson("/api/v1/admin/debate/sessions/{$session->id}")
        ->assertForbidden();

    $this->actingAs($this->student)
        ->postJson('/api/v1/admin/debate/sessions/bulk-retry', ['ids' => [$session->id]])
        ->assertForbidden();

    $this->app['auth']->forgetGuards();

    $this->getJson('/api/v1/admin/debate/sessions')->assertUnauthorized();
    $this->getJson('/api/v1/admin/debate/sessions/stats')->assertUnauthorized();
});
