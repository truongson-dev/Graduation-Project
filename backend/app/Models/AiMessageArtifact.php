<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string|null $conversation_id
 * @property string|null $assistant_message_id
 * @property string $type
 * @property array<string, mixed> $payload
 * @property int $position
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class AiMessageArtifact extends Model
{
    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'conversation_id',
        'assistant_message_id',
        'type',
        'payload',
        'position',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'payload' => 'array',
            'position' => 'integer',
        ];
    }
}
