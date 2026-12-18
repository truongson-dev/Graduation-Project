<?php

namespace App\Models;

use App\Enums\LessonType;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $section_id
 * @property string $title
 * @property LessonType $type
 * @property int $sort_order
 * @property array<string, mixed>|null $content_json
 * @property int $pass_threshold
 * @property int $xp_reward
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read Section|null $section
 * @property-read Collection<int, UserLessonProgress> $progress
 * @property-read Collection<int, UserLessonAttempt> $attempts
 */
class Lesson extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory;

    protected $fillable = [
        'section_id',
        'title',
        'type',
        'sort_order',
        'content_json',
        'pass_threshold',
        'xp_reward',
    ];

    /**
     * @var array<string, mixed>
     */
    protected $attributes = [
        'sort_order' => 0,
        'pass_threshold' => 70,
        'xp_reward' => 15,
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'type' => LessonType::class,
            'content_json' => 'array',
            'pass_threshold' => 'integer',
            'xp_reward' => 'integer',
            'sort_order' => 'integer',
        ];
    }

    /**
     * Get the section that owns this lesson.
     *
     * @return BelongsTo<Section, $this>
     */
    public function section(): BelongsTo
    {
        return $this->belongsTo(Section::class);
    }

    /**
     * Get user progress records for this lesson.
     *
     * @return HasMany<UserLessonProgress, $this>
     */
    public function progress(): HasMany
    {
        return $this->hasMany(UserLessonProgress::class);
    }

    /**
     * Get attempts for this lesson.
     *
     * @return HasMany<UserLessonAttempt, $this>
     */
    public function attempts(): HasMany
    {
        return $this->hasMany(UserLessonAttempt::class);
    }

    /**
     * Get the normalized post-lesson exercise questions.
     *
     * @return list<array<string, mixed>>
     */
    public function exerciseQuestions(): array
    {
        $content = is_array($this->content_json) ? $this->content_json : [];
        $questions = $content['review_game'] ?? [];

        if (! is_array($questions)) {
            return [];
        }

        return array_values(array_filter($questions, 'is_array'));
    }

    /**
     * Determine whether the post-lesson exercise is enabled and has questions.
     */
    public function isExerciseEnabled(): bool
    {
        if ($this->exerciseQuestions() === []) {
            return false;
        }

        $content = is_array($this->content_json) ? $this->content_json : [];
        if (! array_key_exists('exercise_enabled', $content)) {
            return true;
        }

        return filter_var($content['exercise_enabled'], FILTER_VALIDATE_BOOLEAN);
    }

    /**
     * Resolve the pass threshold for the post-lesson exercise.
     */
    public function exercisePassThreshold(): int
    {
        $content = is_array($this->content_json) ? $this->content_json : [];
        $custom = $content['exercise_pass_threshold'] ?? null;

        if (is_numeric($custom)) {
            return max(0, min(100, (int) $custom));
        }

        $threshold = (int) $this->pass_threshold;

        return $threshold > 0 ? min(100, $threshold) : 70;
    }

    /**
     * Get exercise attempts for this lesson.
     *
     * @return HasMany<LessonExerciseAttempt, $this>
     */
    public function exerciseAttempts(): HasMany
    {
        return $this->hasMany(LessonExerciseAttempt::class);
    }
}
