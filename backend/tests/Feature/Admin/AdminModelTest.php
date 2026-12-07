<?php

namespace Tests\Feature\Admin;

use App\Models\PresentationSession;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class AdminModelTest extends TestCase
{
    use RefreshDatabase;

    public function test_presentation_session_belongs_to_user(): void
    {
        $student = User::factory()->create();

        $session = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $student->id,
            'status' => 'completed',
            'title' => 'Pitch luyện tập',
        ]);

        $this->assertTrue($session->user->is($student));
    }
}
