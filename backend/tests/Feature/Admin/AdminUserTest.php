<?php

namespace Tests\Feature\Admin;

use App\Models\AuthRefreshToken;
use App\Models\User;
use App\Models\UserDailyStreak;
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

        $response->assertStatus(200)
            ->assertJsonMissingPath('data.password');
        $this->assertDatabaseMissing('auth_refresh_tokens', ['user_id' => $student->id]);
        $this->assertTrue(Hash::check('NewSecurePass123!', $student->fresh()->password));
    }

    public function test_admin_reset_password_generates_strong_password_when_omitted(): void
    {
        $student = User::factory()->create();
        $student->assignRole('student');
        AuthRefreshToken::factory()->create(['user_id' => $student->id]);

        $response = $this->actingAs($this->admin)->postJson("/api/v1/admin/users/{$student->id}/reset-password");

        $response->assertStatus(200);
        $generated = $response->json('data.password');
        $this->assertIsString($generated);
        $this->assertSame(16, strlen($generated));
        $this->assertDatabaseMissing('auth_refresh_tokens', ['user_id' => $student->id]);
        $this->assertTrue(Hash::check($generated, $student->fresh()->password));
    }

    public function test_admin_user_endpoints_enforce_password_defaults_and_normalize_email(): void
    {
        $this->actingAs($this->admin)->postJson('/api/v1/admin/users', [
            'name' => 'Weak Pass User',
            'email' => 'weak@skillbridge.vn',
            'password' => 'weakpassword',
            'role' => 'student',
        ])->assertStatus(422)->assertJsonValidationErrors(['password']);

        $created = $this->actingAs($this->admin)->postJson('/api/v1/admin/users', [
            'name' => 'Normalized Email User',
            'email' => '  Mixed.Case@SkillBridge.VN  ',
            'password' => 'StrongPass@123',
            'role' => 'student',
        ])->assertStatus(201);

        $userId = $created->json('data.id');
        $this->assertDatabaseHas('users', ['id' => $userId, 'email' => 'mixed.case@skillbridge.vn']);

        $this->actingAs($this->admin)->putJson("/api/v1/admin/users/{$userId}", [
            'email' => '  Updated.Email@SkillBridge.VN ',
        ])->assertStatus(200);

        $this->assertDatabaseHas('users', ['id' => $userId, 'email' => 'updated.email@skillbridge.vn']);

        $this->actingAs($this->admin)->postJson("/api/v1/admin/users/{$userId}/reset-password", [
            'password' => 'weakpassword',
        ])->assertStatus(422)->assertJsonValidationErrors(['password']);
    }

    public function test_user_mass_assignment_ignores_status_and_google_id(): void
    {
        $user = new User;
        $this->assertNotContains('status', $user->getFillable());
        $this->assertNotContains('google_id', $user->getFillable());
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

    public function test_get_user_analytics_does_not_crash_when_user_has_daily_streak_row_without_gamification_row(): void
    {
        $student = User::factory()->create();
        $student->assignRole('student');

        UserDailyStreak::create([
            'user_id' => $student->id,
            'date' => now()->toDateString(),
            'xp_earned' => 15,
            'lessons_completed' => 1,
        ]);

        $this->actingAs($this->admin)->getJson("/api/v1/admin/users/{$student->id}")
            ->assertOk()
            ->assertJsonPath('data.analytics.current_streak', 0);
    }

    public function test_admin_users_index_clamps_per_page_and_escapes_like_wildcards(): void
    {
        User::factory()->create(['name' => '100% Real User', 'email' => 'percent@example.com']);
        User::factory()->create(['name' => 'Normal User', 'email' => 'normal@example.com']);

        $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/users?per_page=0')
            ->assertOk()
            ->assertJsonPath('meta.per_page', 1);

        $searchResponse = $this->actingAs($this->admin)
            ->getJson('/api/v1/admin/users?search='.urlencode('100%'))
            ->assertOk();

        $this->assertCount(1, $searchResponse->json('data'));
        $this->assertSame('100% Real User', $searchResponse->json('data.0.name'));
    }
}
