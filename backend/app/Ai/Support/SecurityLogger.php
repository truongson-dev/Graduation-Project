<?php

namespace App\Ai\Support;

use App\Models\User;
use Illuminate\Support\Facades\Log;

class SecurityLogger
{
    /**
     * Log an AI security event without storing raw prompt or response content.
     *
     * @param  array<string, mixed>  $context
     */
    public static function warning(string $event, ?User $user = null, array $context = []): void
    {
        Log::warning('ai.security.'.$event, array_merge([
            'event' => $event,
            'user_id' => $user?->getKey(),
            'ip' => request()?->ip(),
        ], $context));
    }
}
