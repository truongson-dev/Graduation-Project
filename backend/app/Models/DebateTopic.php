<?php

namespace App\Models;

use Database\Factories\DebateTopicFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $title
 * @property string|null $description
 * @property string $language
 * @property string|null $category
 * @property string $difficulty
 * @property bool $is_active
 * @property int|null $created_by
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property Carbon|null $deleted_at
 * @property-read User|null $creator
 */
class DebateTopic extends Model
{
    /** @use HasFactory<DebateTopicFactory> */
    use HasFactory, SoftDeletes;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'title',
        'description',
        'language',
        'category',
        'difficulty',
        'is_active',
        'created_by',
    ];

    /**
     * Default attribute values so newly instantiated models match DB defaults.
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'difficulty' => 'medium',
        'is_active' => true,
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'created_by' => 'integer',
        ];
    }

    /**
     * Scope active topics available in the learner topic bank.
     *
     * @param  Builder<DebateTopic>  $query
     * @return Builder<DebateTopic>
     */
    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    /**
     * Get the admin user who created the topic.
     *
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
