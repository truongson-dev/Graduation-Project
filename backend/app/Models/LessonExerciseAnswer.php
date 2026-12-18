<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $attempt_id
 * @property int $question_index
 * @property mixed $answer_json
 * @property bool $is_correct
 * @property bool $life_consumed
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read LessonExerciseAttempt|null $attempt
 */
class LessonExerciseAnswer extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory;

    protected $fillable = [
        'attempt_id',
        'question_index',
        'answer_json',
        'is_correct',
        'life_consumed',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'question_index' => 'integer',
            'answer_json' => 'array',
            'is_correct' => 'boolean',
            'life_consumed' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<LessonExerciseAttempt, $this>
     */
    public function attempt(): BelongsTo
    {
        return $this->belongsTo(LessonExerciseAttempt::class, 'attempt_id');
    }
}
