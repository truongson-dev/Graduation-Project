<?php

use App\Enums\AdminAuditAction;
use App\Models\AdminAuditLog;
use App\Models\DebateTopic;
use App\Models\User;
use Spatie\Permission\Models\Role;

beforeEach(function () {
    Role::findOrCreate('admin', 'web');
    Role::findOrCreate('student', 'web');

    $this->admin = User::factory()->create();
    $this->admin->assignRole('admin');

    $this->student = User::factory()->create();
    $this->student->assignRole('student');
});

it('lets an admin create, update, and archive debate topics with audit logs', function () {
    $createResponse = $this->actingAs($this->admin)
        ->postJson('/api/v1/admin/debate/topics', [
            'title' => 'Thành phố nên cấm xe máy xăng ở khu vực trung tâm.',
            'description' => 'Bối cảnh về ô nhiễm không khí và giao thông đô thị.',
            'language' => 'vi',
            'category' => 'environment',
            'difficulty' => 'easy',
            'is_active' => true,
        ])
        ->assertCreated()
        ->assertJsonPath('data.title', 'Thành phố nên cấm xe máy xăng ở khu vực trung tâm.')
        ->assertJsonPath('data.description', 'Bối cảnh về ô nhiễm không khí và giao thông đô thị.')
        ->assertJsonPath('data.language', 'vi')
        ->assertJsonPath('data.category', 'environment')
        ->assertJsonPath('data.difficulty', 'easy')
        ->assertJsonPath('data.is_active', true)
        ->assertJsonPath('data.created_by', $this->admin->id)
        ->assertJsonPath('data.creator.id', $this->admin->id);

    $topic = DebateTopic::query()->findOrFail($createResponse->json('data.id'));

    $createdAudit = AdminAuditLog::query()
        ->where('action', AdminAuditAction::DebateTopicCreated)
        ->first();

    expect($createdAudit)->not->toBeNull()
        ->and($createdAudit->admin_id)->toBe($this->admin->id)
        ->and($createdAudit->subject_type)->toBe('debate_topic')
        ->and($createdAudit->subject_id)->toBe($topic->id)
        ->and($createdAudit->metadata['title'])->toBe($topic->title)
        ->and($createdAudit->metadata['language'])->toBe('vi');

    $this->actingAs($this->admin)
        ->patchJson("/api/v1/admin/debate/topics/{$topic->id}", [
            'difficulty' => 'hard',
            'is_active' => false,
        ])
        ->assertOk()
        ->assertJsonPath('data.difficulty', 'hard')
        ->assertJsonPath('data.is_active', false)
        ->assertJsonPath('data.title', $topic->title);

    $topic->refresh();

    expect($topic->difficulty)->toBe('hard')
        ->and($topic->is_active)->toBeFalse();

    $updatedAudit = AdminAuditLog::query()
        ->where('action', AdminAuditAction::DebateTopicUpdated)
        ->first();

    expect($updatedAudit)->not->toBeNull()
        ->and($updatedAudit->subject_id)->toBe($topic->id)
        ->and($updatedAudit->metadata['changed_fields'])->toContain('difficulty', 'is_active');

    $this->actingAs($this->admin)
        ->deleteJson("/api/v1/admin/debate/topics/{$topic->id}")
        ->assertOk()
        ->assertJsonPath('message', 'Đã lưu trữ chủ đề tranh biện.');

    $this->assertSoftDeleted('debate_topics', ['id' => $topic->id]);

    $deletedAudit = AdminAuditLog::query()
        ->where('action', AdminAuditAction::DebateTopicDeleted)
        ->first();

    expect($deletedAudit)->not->toBeNull()
        ->and($deletedAudit->subject_id)->toBe($topic->id)
        ->and($deletedAudit->metadata['title'])->toBe($topic->title);

    $this->actingAs($this->student)
        ->getJson('/api/v1/debate/topics')
        ->assertOk()
        ->assertJsonCount(0, 'data');
});

it('validates admin topic payloads and rejects duplicate titles within the same language', function () {
    $this->actingAs($this->admin)
        ->postJson('/api/v1/admin/debate/topics', [])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['title', 'language']);

    $this->actingAs($this->admin)
        ->postJson('/api/v1/admin/debate/topics', [
            'title' => str_repeat('a', 301),
            'description' => str_repeat('b', 1001),
            'language' => 'fr',
            'difficulty' => 'extreme',
            'is_active' => 'maybe',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['title', 'description', 'language', 'difficulty', 'is_active']);

    $existing = $this->actingAs($this->admin)
        ->postJson('/api/v1/admin/debate/topics', [
            'title' => 'Học sinh nên ngủ đủ giấc mỗi đêm.',
            'language' => 'vi',
        ])
        ->assertCreated()
        ->assertJsonPath('data.difficulty', 'medium')
        ->assertJsonPath('data.is_active', true);

    $this->actingAs($this->admin)
        ->postJson('/api/v1/admin/debate/topics', [
            'title' => '  học sinh nên ngủ đủ giấc mỗi đêm  ',
            'language' => 'vi',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['title']);

    $this->actingAs($this->admin)
        ->postJson('/api/v1/admin/debate/topics', [
            'title' => 'Học sinh nên ngủ đủ giấc mỗi đêm.',
            'language' => 'en',
        ])
        ->assertCreated();

    $other = DebateTopic::factory()->create([
        'title' => 'Chủ đề khác trong kho.',
        'language' => 'vi',
    ]);

    $this->actingAs($this->admin)
        ->patchJson("/api/v1/admin/debate/topics/{$other->id}", [
            'title' => $existing->json('data.title'),
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['title']);
});

it('lets an admin filter topics including inactive and archived ones', function () {
    $activeVi = DebateTopic::factory()->create([
        'title' => 'Chủ đề giáo dục đang hoạt động.',
        'language' => 'vi',
        'category' => 'education',
        'is_active' => true,
    ]);

    $inactiveVi = DebateTopic::factory()->create([
        'title' => 'Chủ đề giáo dục đang tắt.',
        'language' => 'vi',
        'category' => 'education',
        'is_active' => false,
    ]);

    $activeEn = DebateTopic::factory()->create([
        'title' => 'Active English topic.',
        'language' => 'en',
        'is_active' => true,
    ]);

    $archived = DebateTopic::factory()->create([
        'title' => 'Chủ đề đã lưu trữ.',
        'language' => 'vi',
        'is_active' => true,
    ]);
    $archived->delete();

    $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/debate/topics?language=vi')
        ->assertOk()
        ->assertJsonPath('meta.total', 2);

    $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/debate/topics?is_active=0')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $inactiveVi->id);

    $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/debate/topics?trashed=only')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $archived->id);

    $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/debate/topics?trashed=with&language=en')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $activeEn->id);

    $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/debate/topics?q=giáo+dục')
        ->assertOk()
        ->assertJsonPath('meta.total', 2);

    $this->actingAs($this->admin)
        ->getJson('/api/v1/admin/debate/topics?category=education&difficulty=medium')
        ->assertOk();

    expect($activeVi->id)->not->toBe($inactiveVi->id);
});

it('forbids non-admin users from managing debate topics', function () {
    $topic = DebateTopic::factory()->create();

    $this->actingAs($this->student)
        ->getJson('/api/v1/admin/debate/topics')
        ->assertForbidden();

    $this->actingAs($this->student)
        ->postJson('/api/v1/admin/debate/topics', [
            'title' => 'Students should have a shorter school week.',
            'language' => 'en',
        ])
        ->assertForbidden();

    $this->actingAs($this->student)
        ->patchJson("/api/v1/admin/debate/topics/{$topic->id}", ['is_active' => false])
        ->assertForbidden();

    $this->actingAs($this->student)
        ->deleteJson("/api/v1/admin/debate/topics/{$topic->id}")
        ->assertForbidden();

    expect($topic->fresh()->is_active)->toBeTrue();
    $this->assertDatabaseCount('admin_audit_logs', 0);
});

it('requires authentication for admin debate topic endpoints', function () {
    $this->getJson('/api/v1/admin/debate/topics')->assertUnauthorized();
    $this->postJson('/api/v1/admin/debate/topics', [])->assertUnauthorized();
});
