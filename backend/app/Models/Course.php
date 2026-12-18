<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $title
 * @property string|null $subtitle
 * @property string|null $description
 * @property string $slug
 * @property string $icon
 * @property int $sort_order
 * @property string $status
 * @property bool $is_active
 * @property string|null $cover_image_url
 * @property string|null $audience
 * @property string|null $level
 * @property string|null $duration
 * @property string|null $objectives
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Collection<int, Section> $sections
 */
class Course extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory;

    protected $table = 'courses';

    protected $fillable = [
        'title',
        'subtitle',
        'description',
        'slug',
        'icon',
        'sort_order',
        'status',
        'is_active',
        'cover_image_url',
        'audience',
        'level',
        'duration',
        'objectives',
    ];

    /**
     * Default attribute values so newly instantiated models match DB defaults under strict mode.
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'icon' => 'chat_bubble',
        'sort_order' => 0,
        'status' => 'published',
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
            'sort_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    /**
     * Scope a query to only include active, published courses.
     *
     * @param  Builder<self>  $query
     */
    #[Scope]
    protected function published(Builder $query): void
    {
        $query->where('is_active', true)
            ->where('status', 'published');
    }

    /**
     * Get the sections for this course.
     *
     * @return HasMany<Section, $this>
     */
    public function sections(): HasMany
    {
        return $this->hasMany(Section::class, 'course_id')->orderBy('sort_order');
    }
}
