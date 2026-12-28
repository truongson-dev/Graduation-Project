<?php

use App\Models\DebateTopic;
use App\Models\User;

it('lists only active non-deleted debate topics for learners', function () {
    $user = User::factory()->create();

    $activeVi = DebateTopic::factory()->create([
        'title' => 'Học sinh nên được phép sử dụng AI trong lớp học.',
        'language' => 'vi',
        'category' => 'education',
        'difficulty' => 'medium',
        'is_active' => true,
    ]);

    $activeEn = DebateTopic::factory()->create([
        'title' => 'Cities should ban petrol motorbikes from their central districts.',
        'language' => 'en',
        'category' => 'environment',
        'difficulty' => 'easy',
        'is_active' => true,
    ]);

    DebateTopic::factory()->create([
        'title' => 'Chủ đề đang tắt',
        'language' => 'vi',
        'is_active' => false,
    ]);

    $deleted = DebateTopic::factory()->create([
        'title' => 'Chủ đề đã lưu trữ',
        'language' => 'vi',
        'is_active' => true,
    ]);
    $deleted->delete();

    $response = $this->actingAs($user)->getJson('/api/v1/debate/topics')->assertOk();

    expect(collect($response->json('data'))->pluck('id')->all())
        ->toEqualCanonicalizing([$activeVi->id, $activeEn->id])
        ->and($response->json('meta.total'))->toBe(2)
        ->and($response->json('data.0'))->toHaveKeys(['id', 'title', 'description', 'language', 'category', 'difficulty']);
});

it('filters learner debate topics by language, category, difficulty, and search query', function () {
    $user = User::factory()->create();

    $education = DebateTopic::factory()->create([
        'title' => 'Học sinh nên học lập trình từ tiểu học.',
        'language' => 'vi',
        'category' => 'education',
        'difficulty' => 'medium',
    ]);

    $environment = DebateTopic::factory()->create([
        'title' => 'Thành phố nên cấm xe máy xăng ở trung tâm.',
        'language' => 'vi',
        'category' => 'environment',
        'difficulty' => 'easy',
    ]);

    $english = DebateTopic::factory()->create([
        'title' => 'Schools should require students to stop using single-use plastics.',
        'language' => 'en',
        'category' => 'environment',
        'difficulty' => 'easy',
    ]);

    $this->actingAs($user)
        ->getJson('/api/v1/debate/topics?language=vi&category=environment&difficulty=easy')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $environment->id);

    $this->actingAs($user)
        ->getJson('/api/v1/debate/topics?language=en')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $english->id);

    $this->actingAs($user)
        ->getJson('/api/v1/debate/topics?q=lập+trình')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.id', $education->id);

    $this->actingAs($user)
        ->getJson('/api/v1/debate/topics?per_page=1&page=1')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('meta.total', 3)
        ->assertJsonPath('meta.last_page', 3);
});

it('validates learner debate topic filters', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->getJson('/api/v1/debate/topics?language=fr&difficulty=extreme&per_page=500')
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['language', 'difficulty', 'per_page']);
});

it('requires authentication to browse debate topics', function () {
    $this->getJson('/api/v1/debate/topics')->assertUnauthorized();
});
