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

    public function test_presentation_session_has_instructor_feedback_fields_and_relation(): void
    {
        $admin = User::factory()->create();
        $student = User::factory()->create();

        $session = PresentationSession::create([
            'id' => (string) Str::uuid(),
            'user_id' => $student->id,
            'status' => 'completed',
            'title' => 'Pitch luyện tập',
            'instructor_notes' => 'Cần cải thiện tốc độ nói ở phần mở đầu.',
            'instructor_feedback_at' => now(),
            'reviewed_by_id' => $admin->id,
        ]);

        $this->assertEquals('Cần cải thiện tốc độ nói ở phần mở đầu.', $session->instructor_notes);
        $this->assertNotNull($session->instructor_feedback_at);
        $this->assertTrue($session->reviewedBy->is($admin));
    }
}
