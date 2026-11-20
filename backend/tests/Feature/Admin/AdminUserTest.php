<?php

namespace Tests\Feature\Admin;

use App\Models\AuthRefreshToken;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AdminUserTest extends TestCase
{
    use RefreshDatabase;

    protected User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        Role::findOrCreate('student', 'web');
        Role::findOrCreate('instructor', 'web');
        Role::findOrCreate('admin', 'web');

        $this->admin = User::factory()->create();
        $this->admin->assignRole('admin');
    }

    public function test_admin_can_create_user_with_role(): void
    {
        $response = $this->actingAs($this->admin)->postJson('/api/v1/admin/users', [
            'name' => 'Nguyễn Giảng Viên',
            'email' => 'instructor@skillbridge.vn',
            'password' => 'Password123!',
            'role' => 'instructor',
        ]);

        $response->assertStatus(201);
        $this->assertDatabaseHas('users', ['email' => 'instructor@skillbridge.vn']);
        $user = User::where('email', 'instructor@skillbridge.vn')->first();
        $this->assertTrue($user->hasRole('instructor'));
        $this->assertNotNull($user->email_verified_at);
    }

    public function test_admin_cannot_suspend_themselves(): void
    {
        $response = $this->actingAs($this->admin)->patchJson("/api/v1/admin/users/{$this->admin->id}/status", [
            'status' => 'suspended',
        ]);

        $response->assertStatus(422);
    }

    public function test_admin_cannot_revoke_their_own_admin_role(): void
    {
        $response = $this->actingAs($this->admin)->putJson("/api/v1/admin/users/{$this->admin->id}", [
            'role' => 'student',
        ]);

        $response->assertStatus(422);
        $this->assertTrue($this->admin->fresh()->hasRole('admin'));
    }

    public function test_admin_can_update_user(): void
    {
        $student = User::factory()->create(['name' => 'Old Name']);
        $student->assignRole('student');

        $response = $this->actingAs($this->admin)->putJson("/api/v1/admin/users/{$student->id}", [
            'name' => 'New Name',
            'role' => 'instructor',
        ]);

        $response->assertStatus(200);
        $this->assertEquals('New Name', $student->fresh()->name);
        $this->assertTrue($student->fresh()->hasRole('instructor'));
    }

    public function test_admin_can_view_user_detail_with_analytics(): void
    {
        $student = User::factory()->create();
        $student->assignRole('student');

        $response = $this->actingAs($this->admin)->getJson("/api/v1/admin/users/{$student->id}");

        $response->assertStatus(200)
            ->assertJsonStructure([
                'data' => [
                    'id',
                    'name',
                    'email',
                    'avatar_url',
                    'roles',
                    'status',
                    'email_verified_at',
                    'created_at',
                    'updated_at',
                    'analytics' => [
                        'total_sessions',
                        'average_score',
                        'completed_lessons',
                        'current_streak',
                    ],
                ],
            ]);
    }

    public function test_admin_can_reset_user_password_and_revokes_refresh_tokens(): void
    {
        $student = User::factory()->create();
        $student->assignRole('student');
        AuthRefreshToken::factory()->create(['user_id' => $student->id]);

        $response = $this->actingAs($this->admin)->postJson("/api/v1/admin/users/{$student->id}/reset-password", [
            'password' => 'NewSecurePass123!',
        ]);

        $response->assertStatus(200);
        $this->assertDatabaseMissing('auth_refresh_tokens', ['user_id' => $student->id]);
        $this->assertTrue(Hash::check('NewSecurePass123!', $student->fresh()->password));
    }

    public function test_admin_cannot_create_user_with_invalid_role(): void
    {
        $response = $this->actingAs($this->admin)->postJson('/api/v1/admin/users', [
            'name' => 'Invalid Role User',
            'email' => 'invalid@skillbridge.vn',
            'password' => 'Password123!',
            'role' => 'superadmin',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['role']);
    }
}
