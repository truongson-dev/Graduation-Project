<?php

namespace App\Models;

use Database\Factories\KnowledgeChunkFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $source_type
 * @property string $source_id
 * @property int|null $course_id
 * @property int|null $section_id
 * @property int|null $lesson_id
 * @property string $title
 * @property int $chunk_index
 * @property string $content
 * @property array<int, float>|null $embedding
 * @property string|null $embedding_model
 * @property int|null $dimensions
 * @property string $content_hash
 * @property int $token_count
 * @property bool $is_active
 * @property array<string, mixed>|null $metadata
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 */
class KnowledgeChunk extends Model
{
    /** @use HasFactory<KnowledgeChunkFactory> */
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'source_type',
        'source_id',
        'course_id',
        'section_id',
        'lesson_id',
        'title',
        'chunk_index',
        'content',
        'embedding',
        'embedding_model',
        'dimensions',
        'content_hash',
        'token_count',
        'is_active',
        'metadata',
    ];

    /**
     * The attributes that should be hidden from serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'embedding',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'course_id' => 'integer',
            'section_id' => 'integer',
            'lesson_id' => 'integer',
            'chunk_index' => 'integer',
            'embedding' => 'array',
            'dimensions' => 'integer',
            'token_count' => 'integer',
            'is_active' => 'boolean',
            'metadata' => 'array',
        ];
    }
}
