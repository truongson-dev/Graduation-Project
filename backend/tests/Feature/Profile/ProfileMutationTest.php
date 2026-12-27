<?php

namespace Tests\Feature\Profile;

use App\Models\CommunityProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ProfileMutationTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_update_profile_info(): void
    {
        $user = User::factory()->create(['name' => 'Old Name']);
        CommunityProfile::create(['user_id' => $user->id, 'username' => 'olduser']);

        $response = $this->actingAs($user, 'sanctum')->putJson('/api/v1/profile', [
            'name' => 'New Name',
            'headline' => 'Senior Soft Skill Learner',
            'bio' => 'Cập nhật tiểu sử mới.',
            'avatar_url' => 'https://example.com/avatar.png',
        ]);

        $response->assertOk()
            ->assertJsonPath('user.name', 'New Name')
            ->assertJsonPath('user.avatar_url', 'https://example.com/avatar.png')
            ->assertJsonPath('community_profile.headline', 'Senior Soft Skill Learner')
            ->assertJsonPath('community_profile.bio', 'Cập nhật tiểu sử mới.');

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => 'New Name',
            'avatar_url' => 'https://example.com/avatar.png',
        ]);
        $this->assertDatabaseHas('community_profiles', [
            'user_id' => $user->id,
            'headline' => 'Senior Soft Skill Learner',
            'bio' => 'Cập nhật tiểu sử mới.',
        ]);
    }

    public function test_user_can_update_only_bio_and_clear_it_without_changing_other_profile_fields(): void
    {
        $user = User::factory()->create(['name' => 'Original Name']);
        CommunityProfile::create([
            'user_id' => $user->id,
            'username' => 'original_user',
            'headline' => 'Original headline',
            'bio' => 'Old bio',
        ]);

        $this->actingAs($user, 'sanctum')->putJson('/api/v1/profile', [
            'bio' => 'Cập nhật giới thiệu.',
        ])->assertOk()
            ->assertJsonPath('user.name', 'Original Name')
            ->assertJsonPath('community_profile.username', 'original_user')
            ->assertJsonPath('community_profile.headline', 'Original headline')
            ->assertJsonPath('community_profile.bio', 'Cập nhật giới thiệu.');

        $this->assertDatabaseHas('community_profiles', [
            'user_id' => $user->id,
            'username' => 'original_user',
            'headline' => 'Original headline',
            'bio' => 'Cập nhật giới thiệu.',
        ]);

        $this->actingAs($user, 'sanctum')->putJson('/api/v1/profile', ['bio' => null])
            ->assertOk()
            ->assertJsonPath('user.name', 'Original Name')
            ->assertJsonPath('community_profile.bio', null);

        $this->assertDatabaseHas('community_profiles', [
            'user_id' => $user->id,
            'bio' => null,
        ]);
    }

    public function test_user_can_update_profile_without_existing_community_profile(): void
    {
        $user = User::factory()->create(['name' => 'First Time User']);

        $response = $this->actingAs($user, 'sanctum')->putJson('/api/v1/profile', [
            'name' => 'Updated User',
            'headline' => 'Brand New Learner',
            'bio' => 'Tự học kỹ năng mềm.',
        ]);

        $response->assertOk()
            ->assertJsonPath('user.name', 'Updated User')
            ->assertJsonPath('community_profile.headline', 'Brand New Learner')
            ->assertJsonPath('community_profile.bio', 'Tự học kỹ năng mềm.');

        $this->assertDatabaseHas('community_profiles', [
            'user_id' => $user->id,
            'headline' => 'Brand New Learner',
        ]);
    }

    public function test_user_can_update_community_username(): void
    {
        $user = User::factory()->create(['name' => 'Hoang Anh']);
        CommunityProfile::create(['user_id' => $user->id, 'username' => 'hoanganh_old']);

        $response = $this->actingAs($user, 'sanctum')->putJson('/api/v1/profile', [
            'name' => 'Hoang Anh Updated',
            'username' => 'hoanganh_new',
        ]);

        $response->assertOk()
            ->assertJsonPath('community_profile.username', 'hoanganh_new');

        $this->assertDatabaseHas('community_profiles', [
            'user_id' => $user->id,
            'username' => 'hoanganh_new',
        ]);
    }

    public function test_update_profile_rejects_reserved_username(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user, 'sanctum')->putJson('/api/v1/profile', [
            'name' => 'Test User',
            'username' => 'admin',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['username']);
    }

    public function test_update_profile_rejects_invalid_username_format(): void
    {
        $user = User::factory()->create();

        // Starts with underscore, or too short, or contains special chars
        $response = $this->actingAs($user, 'sanctum')->putJson('/api/v1/profile', [
            'name' => 'Test User',
            'username' => '_bad_name',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['username']);
    }

    public function test_update_profile_rejects_duplicate_username(): void
    {
        $otherUser = User::factory()->create();
        CommunityProfile::create(['user_id' => $otherUser->id, 'username' => 'taken_username']);

        $currentUser = User::factory()->create();

        $response = $this->actingAs($currentUser, 'sanctum')->putJson('/api/v1/profile', [
            'name' => 'Test User',
            'username' => 'taken_username',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['username']);
    }

    public function test_user_can_keep_own_username_when_updating_profile(): void
    {
        $user = User::factory()->create(['name' => 'Original Name']);
        CommunityProfile::create(['user_id' => $user->id, 'username' => 'my_unique_handle']);

        $response = $this->actingAs($user, 'sanctum')->putJson('/api/v1/profile', [
            'name' => 'Updated Name Only',
            'username' => 'my_unique_handle',
        ]);

        $response->assertOk()
            ->assertJsonPath('user.name', 'Updated Name Only')
            ->assertJsonPath('community_profile.username', 'my_unique_handle');
    }

    public function test_user_can_change_password_with_valid_current_password(): void
    {
        $user = User::factory()->create(['password' => Hash::make('old-password-123')]);

        $response = $this->actingAs($user, 'sanctum')->putJson('/api/v1/profile/password', [
            'current_password' => 'old-password-123',
            'new_password' => 'New-password-456',
            'new_password_confirmation' => 'New-password-456',
        ]);

        $response->assertOk()
            ->assertJsonPath('message', 'Đổi mật khẩu thành công.');
        $this->assertTrue(Hash::check('New-password-456', $user->fresh()->password));
    }

    public function test_change_password_fails_if_current_password_incorrect(): void
    {
        $user = User::factory()->create(['password' => Hash::make('correct-password')]);

        $response = $this->actingAs($user, 'sanctum')->putJson('/api/v1/profile/password', [
            'current_password' => 'wrong-password',
            'new_password' => 'New-password-456',
            'new_password_confirmation' => 'New-password-456',
        ]);

        $response->assertStatus(422)->assertJsonValidationErrors(['current_password']);
    }

    public function test_enforces_password_defaults_on_profile_password_update(): void
    {
        $user = User::factory()->create(['password' => 'Current@123']);

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/v1/profile/password', [
                'current_password' => 'Current@123',
                'new_password' => 'weakpassword',
                'new_password_confirmation' => 'weakpassword',
            ])
            ->assertUnprocessable();
    }

    public function test_throttles_profile_password_updates_to_five_per_minute(): void
    {
        $user = User::factory()->create(['password' => 'Current@123']);

        for ($i = 0; $i < 5; $i++) {
            $this->actingAs($user, 'sanctum')
                ->putJson('/api/v1/profile/password', [
                    'current_password' => 'WrongPass@123',
                    'new_password' => 'NewValidPass@123',
                    'new_password_confirmation' => 'NewValidPass@123',
                ])
                ->assertUnprocessable();
        }

        $this->actingAs($user, 'sanctum')
            ->putJson('/api/v1/profile/password', [
                'current_password' => 'Current@123',
                'new_password' => 'NewValidPass@123',
                'new_password_confirmation' => 'NewValidPass@123',
            ])
            ->assertTooManyRequests();
    }

    public function test_update_profile_validation_rejects_empty_name_or_excessive_length(): void
    {
        $user = User::factory()->create();

        $response = $this->actingAs($user, 'sanctum')->putJson('/api/v1/profile', [
            'name' => '',
            'headline' => str_repeat('a', 121),
            'bio' => str_repeat('b', 281),
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'headline', 'bio']);
    }

    public function test_unauthenticated_user_cannot_access_profile_mutation_endpoints(): void
    {
        $this->putJson('/api/v1/profile', ['name' => 'Test'])->assertUnauthorized();
        $this->putJson('/api/v1/profile/password', ['current_password' => '123'])->assertUnauthorized();
        $this->postJson('/api/v1/profile/avatar')->assertUnauthorized();
        $this->deleteJson('/api/v1/profile/avatar')->assertUnauthorized();
    }

    public function test_user_can_upload_avatar_image_via_media_library(): void
    {
        Storage::fake('public');

        $user = User::factory()->create();
        $file = UploadedFile::fake()->image('avatar.jpg', 300, 300);

        $response = $this->actingAs($user, 'sanctum')->post('/api/v1/profile/avatar', [
            'avatar' => $file,
        ], ['Accept' => 'application/json']);

        $response->assertOk()
            ->assertJsonPath('message', 'Cập nhật ảnh đại diện thành công.')
            ->assertJsonStructure([
                'message',
                'avatar_url',
                'thumb_url',
                'user' => ['id', 'name', 'email', 'avatar_url'],
            ]);

        $this->assertTrue($user->fresh()->hasMedia('avatar'));
        $this->assertNotNull($user->fresh()->avatar_url);
        $this->assertDatabaseHas('media', [
            'model_type' => User::class,
            'model_id' => $user->id,
            'collection_name' => 'avatar',
        ]);
    }

    public function test_user_can_delete_uploaded_avatar(): void
    {
        Storage::fake('public');

        $user = User::factory()->create();
        $file = UploadedFile::fake()->image('avatar.png', 200, 200);

        $this->actingAs($user, 'sanctum')->post('/api/v1/profile/avatar', [
            'avatar' => $file,
        ], ['Accept' => 'application/json'])->assertOk();

        $this->assertTrue($user->fresh()->hasMedia('avatar'));

        $response = $this->actingAs($user, 'sanctum')->deleteJson('/api/v1/profile/avatar');

        $response->assertOk()
            ->assertJsonPath('message', 'Đã xóa ảnh đại diện.')
            ->assertJsonPath('avatar_url', null);

        $this->assertFalse($user->fresh()->hasMedia('avatar'));
        $this->assertNull($user->fresh()->avatar_url);
    }

    public function test_user_cannot_upload_invalid_file_as_avatar(): void
    {
        Storage::fake('public');

        $user = User::factory()->create();
        $file = UploadedFile::fake()->create('document.pdf', 100, 'application/pdf');

        $response = $this->actingAs($user, 'sanctum')->post('/api/v1/profile/avatar', [
            'avatar' => $file,
        ], ['Accept' => 'application/json']);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['avatar']);
    }

    public function test_update_profile_rejects_avatar_url_longer_than_255_characters_or_non_http_schemes(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')->putJson('/api/v1/profile', [
            'name' => 'Tester',
            'avatar_url' => 'https://example.com/'.str_repeat('a', 260).'.png',
        ])->assertUnprocessable()->assertJsonValidationErrors('avatar_url');

        $this->actingAs($user, 'sanctum')->putJson('/api/v1/profile', [
            'name' => 'Tester',
            'avatar_url' => 'javascript:alert(1)',
        ])->assertUnprocessable()->assertJsonValidationErrors('avatar_url');
    }

    public function test_profile_rejects_avatar_exceeding_max_dimensions(): void
    {
        Storage::fake('public');

        $user = User::factory()->create();
        $oversizedImage = UploadedFile::fake()->image('huge.png', 4097, 4097);

        $this->actingAs($user, 'sanctum')->post('/api/v1/profile/avatar', [
            'avatar' => $oversizedImage,
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('avatar');

        $this->actingAs($user, 'sanctum')->put('/api/v1/profile', [
            'name' => 'Tester',
            'avatar' => $oversizedImage,
        ], ['Accept' => 'application/json'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('avatar');
    }

    public function test_update_profile_clears_uploaded_avatar_media_when_setting_avatar_url(): void
    {
        Storage::fake('public');

        $user = User::factory()->create();
        $file = UploadedFile::fake()->image('avatar.png', 200, 200);

        $this->actingAs($user, 'sanctum')->post('/api/v1/profile/avatar', [
            'avatar' => $file,
        ], ['Accept' => 'application/json'])->assertOk();

        $this->assertTrue($user->fresh()->hasMedia('avatar'));

        $response = $this->actingAs($user, 'sanctum')->putJson('/api/v1/profile', [
            'name' => 'Updated Name',
            'avatar_url' => 'https://example.com/external-avatar.png',
        ]);

        $response->assertOk()
            ->assertJsonPath('user.avatar_url', 'https://example.com/external-avatar.png');

        $freshUser = $user->fresh();
        $this->assertFalse($freshUser->hasMedia('avatar'));
        $this->assertSame('https://example.com/external-avatar.png', $freshUser->avatar_url);
    }

    public function test_update_profile_handles_default_username_collision_gracefully(): void
    {
        $otherUser = User::factory()->create();
        $user = User::factory()->create();
        CommunityProfile::create([
            'user_id' => $otherUser->id,
            'username' => 'user_'.$user->id,
        ]);

        $response = $this->actingAs($user, 'sanctum')->putJson('/api/v1/profile', [
            'name' => 'No Username Provided',
        ]);

        $response->assertOk()
            ->assertJsonPath('user.name', 'No Username Provided');

        $this->assertNotNull($user->fresh()->communityProfile?->username);
        $this->assertNotSame('user_'.$user->id, $user->fresh()->communityProfile?->username);
    }

    public function test_uploading_new_avatar_replaces_single_file_and_invalid_upload_preserves_existing(): void
    {
        Storage::fake('public');

        $user = User::factory()->create();
        $firstAvatar = UploadedFile::fake()->image('first.png', 200, 200);

        $this->actingAs($user, 'sanctum')->post('/api/v1/profile/avatar', [
            'avatar' => $firstAvatar,
        ], ['Accept' => 'application/json'])->assertOk();

        $firstMediaId = $user->fresh()->getFirstMedia('avatar')?->id;
        $this->assertNotNull($firstMediaId);

        $invalidAvatar = UploadedFile::fake()->create('not-an-image.pdf', 100, 'application/pdf');
        $this->actingAs($user, 'sanctum')->post('/api/v1/profile/avatar', [
            'avatar' => $invalidAvatar,
        ], ['Accept' => 'application/json'])->assertUnprocessable();

        $this->assertSame($firstMediaId, $user->fresh()->getFirstMedia('avatar')?->id);

        $secondAvatar = UploadedFile::fake()->image('second.png', 250, 250);
        $this->actingAs($user, 'sanctum')->put('/api/v1/profile', [
            'name' => 'Updated With New Avatar',
            'avatar' => $secondAvatar,
        ], ['Accept' => 'application/json'])->assertOk();

        $freshUser = $user->fresh();
        $this->assertSame(1, $freshUser->getMedia('avatar')->count());
        $this->assertNotSame($firstMediaId, $freshUser->getFirstMedia('avatar')?->id);
    }
}
