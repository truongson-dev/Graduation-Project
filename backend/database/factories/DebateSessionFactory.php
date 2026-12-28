<?php

namespace Database\Factories;

use App\Models\DebateSession;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<DebateSession>
 */
class DebateSessionFactory extends Factory
{
    protected $model = DebateSession::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'topic_id' => null,
            'topic_text' => fake()->sentence(10),
            'topic_source' => 'bank',
            'language' => 'vi',
            'learner_side' => 'pro',
            'input_mode' => 'text',
            'status' => 'preparing',
            'current_turn_index' => 0,
        ];
    }
}
