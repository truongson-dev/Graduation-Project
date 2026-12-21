<?php

namespace Database\Factories;

use App\Models\AiUsageLog;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<AiUsageLog>
 */
class AiUsageLogFactory extends Factory
{
    /**
     * The name of the factory's corresponding model.
     *
     * @var class-string<AiUsageLog>
     */
    protected $model = AiUsageLog::class;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'request_id' => (string) Str::uuid(),
            'feature' => 'chat',
            'component' => 'chat_reply',
            'provider' => 'gemini',
            'model' => 'gemini-3.1-flash-lite',
            'status' => 'success',
            'user_id' => User::factory(),
            'input_tokens' => 1000,
            'output_tokens' => 250,
            'cache_read_input_tokens' => 0,
            'cache_write_input_tokens' => 0,
            'reasoning_tokens' => 0,
            'estimated_cost_usd' => 0.000625,
            'latency_ms' => 850,
            'metadata' => null,
        ];
    }
}
