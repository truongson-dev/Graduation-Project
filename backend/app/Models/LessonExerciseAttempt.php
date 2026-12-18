<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property int $lesson_id
 * @property string $status
 * @property int $total_questions
 * @property int $correct_count
 * @property int $wrong_count
 * @property int $score
 * @property bool $passed
 * @property int|null $user_lesson_attempt_id
 * @property Carbon|null $finished_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User|null $user
 * @property-read Lesson|null $lesson
 * @property-read Collection<int, LessonExerciseAnswer> $answers
 */
class LessonExerciseAttempt extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory;

    public const STATUS_IN_PROGRESS = 'in_progress';

    public const STATUS_COMPLETED = 'completed';

    public const STATUS_OUT_OF_LIVES = 'out_of_lives';

    protected $fillable = [
        'user_id',
        'lesson_id',
        'status',
        'total_questions',
        'correct_count',
        'wrong_count',
        'score',
        'passed',
        'user_lesson_attempt_id',
        'finished_at',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'total_questions' => 'integer',
            'correct_count' => 'integer',
            'wrong_count' => 'integer',
            'score' => 'integer',
            'passed' => 'boolean',
            'finished_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Lesson, $this>
     */
    public function lesson(): BelongsTo
    {
        return $this->belongsTo(Lesson::class);
    }

    /**
     * @return HasMany<LessonExerciseAnswer, $this>
     */
    public function answers(): HasMany
    {
        return $this->hasMany(LessonExerciseAnswer::class, 'attempt_id');
    }
}
