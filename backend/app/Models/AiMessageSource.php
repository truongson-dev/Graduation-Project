<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string|null $conversation_id
 * @property string|null $assistant_message_id
 * @property string $source_type
 * @property string|null $source_id
 * @property string $title
 * @property string|null $url
 * @property string|null $snippet
 * @property int $position
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class AiMessageSource extends Model
{
    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'conversation_id',
        'assistant_message_id',
        'source_type',
        'source_id',
        'title',
        'url',
        'snippet',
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
            'position' => 'integer',
        ];
    }
}
