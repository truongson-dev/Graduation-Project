<?php

use App\Models\User;
use App\Notifications\StudentActivityNotification;

it('lists only the signed-in user notifications and persists read state', function () {
    $recipient = User::factory()->create();
    $other = User::factory()->create();

    $recipient->notify(new StudentActivityNotification('presentation', 'Kết quả', 'Đã chấm điểm', '/practice/review/123'));
    $recipient->notify(new StudentActivityNotification('reply', 'Phản hồi mới', 'Có người phản hồi', '/community'));
    $other->notify(new StudentActivityNotification('like', 'Lượt thích mới', 'Bài viết được thích', '/community'));

    $notification = $recipient->notifications()->firstOrFail();
    $otherNotification = $other->notifications()->firstOrFail();

    $this->getJson('/api/v1/notifications')->assertUnauthorized();

    $this->actingAs($recipient)->getJson('/api/v1/notifications')
        ->assertOk()
        ->assertJsonCount(2, 'data.items')
        ->assertJsonPath('data.unread_count', 2)
        ->assertJsonMissing(['id' => $otherNotification->id]);

    $this->patchJson("/api/v1/notifications/{$otherNotification->id}/read")->assertNotFound();
    expect($otherNotification->fresh()->read_at)->toBeNull();

    $this->patchJson("/api/v1/notifications/{$notification->id}/read")
        ->assertOk()->assertJsonPath('data.unread_count', 1);
    expect($notification->fresh()->read_at)->not->toBeNull();

    $this->patchJson("/api/v1/notifications/{$notification->id}/read")
        ->assertOk()->assertJsonPath('data.unread_count', 1);

    $this->patchJson('/api/v1/notifications/read-all')
        ->assertOk()->assertJsonPath('data.unread_count', 0);
    expect($recipient->unreadNotifications()->count())->toBe(0);
    expect($other->unreadNotifications()->count())->toBe(1);
});

it('notifies the recipient of a reply, like and follow from another user', function () {
    $author = User::factory()->create();
    $viewer = User::factory()->create(['name' => 'Học viên']);

    $postId = $this->actingAs($author)->postJson('/api/v1/community/posts', [
        'items' => [['body' => 'Bài viết về kỹ năng mềm.']],
    ])->assertCreated()->json('data.id');

    $this->actingAs($viewer)->postJson("/api/v1/community/posts/{$postId}/reactions", ['type' => 'like'])->assertOk();
    $this->postJson("/api/v1/community/posts/{$postId}/replies", ['body' => 'Cảm ơn bạn đã chia sẻ.'])->assertCreated();
    $this->postJson("/api/v1/community/users/{$author->id}/follow")->assertOk();

    expect($author->unreadNotifications()->get()->pluck('data.kind')->sort()->values()->all())
        ->toBe(['follow', 'like', 'reply']);
    expect($viewer->notifications()->count())->toBe(0);

    $this->postJson("/api/v1/community/posts/{$postId}/reactions", ['type' => 'like'])->assertOk();
    expect($author->unreadNotifications()->count())->toBe(3);

    $this->actingAs($author)->postJson("/api/v1/community/posts/{$postId}/reactions", ['type' => 'like'])->assertOk();
    expect($author->unreadNotifications()->count())->toBe(3);
});
