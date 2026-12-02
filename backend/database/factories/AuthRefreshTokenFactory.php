<?php

namespace Database\Factories;

use App\Models\AuthRefreshToken;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<AuthRefreshToken>
 */
class AuthRefreshTokenFactory extends Factory
{
    protected $model = AuthRefreshToken::class;

    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'family_id' => (string) Str::uuid(),
            'device_name' => 'Chrome on Windows',
            'token_hash' => hash('sha256', Str::random(80)),
            'expires_at' => now()->addDays(14),
            'revoked_at' => null,
        ];
    }
}
