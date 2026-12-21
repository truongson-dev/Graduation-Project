<?php

namespace App\Models;

use Carbon\CarbonInterface;
use Database\Factories\AiUsageLogFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property string|null $request_id
 * @property string $feature
 * @property string $component
 * @property string|null $provider
 * @property string|null $model
 * @property string $status
 * @property int|null $user_id
 * @property int $input_tokens
 * @property int $output_tokens
 * @property int $cache_read_input_tokens
 * @property int $cache_write_input_tokens
 * @property int $reasoning_tokens
 * @property string|null $estimated_cost_usd
 * @property int|null $latency_ms
 * @property array<string, mixed>|null $metadata
 * @property CarbonInterface|null $created_at
 * @property-read User|null $user
 */
#[Fillable([
    'request_id',
    'feature',
    'component',
    'provider',
    'model',
    'status',
    'user_id',
    'input_tokens',
    'output_tokens',
    'cache_read_input_tokens',
    'cache_write_input_tokens',
    'reasoning_tokens',
    'estimated_cost_usd',
    'latency_ms',
    'metadata',
    'created_at',
])]
class AiUsageLog extends Model
{
    /** @use HasFactory<AiUsageLogFactory> */
    use HasFactory;

    /**
     * Logs are append-only; only created_at is tracked.
     */
    public const UPDATED_AT = null;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'user_id' => 'integer',
            'input_tokens' => 'integer',
            'output_tokens' => 'integer',
            'cache_read_input_tokens' => 'integer',
            'cache_write_input_tokens' => 'integer',
            'reasoning_tokens' => 'integer',
            'estimated_cost_usd' => 'decimal:8',
            'latency_ms' => 'integer',
            'metadata' => 'array',
            'created_at' => 'datetime',
        ];
    }

    /**
     * Get the user who triggered the AI call.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
