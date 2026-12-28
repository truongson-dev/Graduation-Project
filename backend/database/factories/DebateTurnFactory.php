<?php

namespace Database\Factories;

use App\Models\DebateSession;
use App\Models\DebateTurn;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<DebateTurn>
 */
class DebateTurnFactory extends Factory
{
    protected $model = DebateTurn::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'debate_session_id' => DebateSession::factory(),
            'turn_index' => 1,
            'phase' => 'opening',
            'side' => 'pro',
            'speaker' => 'learner',
            'content' => null,
            'status' => 'pending',
            'was_overtime' => false,
        ];
    }
}
