<?php

namespace Database\Factories;

use App\Models\DebateTopic;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<DebateTopic>
 */
class DebateTopicFactory extends Factory
{
    protected $model = DebateTopic::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'title' => fake()->sentence(8),
            'description' => fake()->sentence(12),
            'language' => 'vi',
            'category' => 'education',
            'difficulty' => 'medium',
            'is_active' => true,
            'created_by' => null,
        ];
    }
}
