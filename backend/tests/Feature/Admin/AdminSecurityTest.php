<?php

namespace Tests\Feature\Admin;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class AdminSecurityTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Role::findOrCreate('student', 'web');
        Role::findOrCreate('moderator', 'web');
        Role::findOrCreate('admin', 'web');
    }

    public function test_unauthenticated_user_cannot_access_admin_endpoints(): void
    {
        $response = $this->getJson('/api/v1/admin/dashboard');
        $response->assertStatus(401);
    }

    public function test_student_cannot_access_admin_endpoints(): void
    {
        $student = User::factory()->create();
        $student->assignRole('student');

        $response = $this->actingAs($student)->getJson('/api/v1/admin/dashboard');
        $response->assertStatus(403);
    }

    public function test_moderator_cannot_access_admin_endpoints(): void
    {
        $moderator = User::factory()->create();
        $moderator->assignRole('moderator');

        $response = $this->actingAs($moderator)->getJson('/api/v1/admin/dashboard');
        $response->assertStatus(403);
    }
}
