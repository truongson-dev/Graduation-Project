<?php

use App\Models\LearningPath;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

it('keeps learning_paths columns synchronized without legacy lessons json column and allows nullable user passwords', function () {
    $pathColumns = Schema::getColumnListing('learning_paths');

    expect($pathColumns)->toContain('subtitle', 'icon', 'status', 'description', 'is_active')
        ->and($pathColumns)->not->toContain('lessons');

    $path = LearningPath::create([
        'title' => 'Lộ trình kiểm thử',
        'slug' => 'lo-trinh-kiem-thu',
        'subtitle' => 'Phụ đề',
        'icon' => 'star',
        'status' => 'published',
        'is_active' => true,
        'sort_order' => 2,
    ]);

    expect($path->fresh()->status)->toBe('published');

    $userId = DB::table('users')->insertGetId([
        'name' => 'OAuth Null Pass',
        'email' => 'nullpass@example.com',
        'password' => null,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    expect($userId)->toBeInt();
});

it('creates composite indexes on core learning, auth, presentation, and community tables', function () {
    expect(Schema::hasIndex('user_daily_streaks', 'idx_streaks_date_user_xp'))->toBeTrue()
        ->and(Schema::hasIndex('user_lesson_progress', 'idx_progress_user_status'))->toBeTrue()
        ->and(Schema::hasIndex('user_lesson_attempts', 'uq_user_lesson_attempt_number', 'unique'))->toBeTrue()
        ->and(Schema::hasIndex('presentation_sessions', 'idx_presentations_created_at'))->toBeTrue()
        ->and(Schema::hasIndex('auth_refresh_tokens', 'idx_refresh_user_family_revoked'))->toBeTrue()
        ->and(Schema::hasIndex('community_posts', 'idx_community_parent_visible'))->toBeTrue()
        ->and(Schema::hasIndex('community_posts', 'idx_community_repost_user'))->toBeTrue()
        ->and(Schema::hasIndex('community_posts', 'idx_community_feed_latest'))->toBeTrue();
});
