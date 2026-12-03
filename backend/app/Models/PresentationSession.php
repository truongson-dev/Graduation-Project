<?php

namespace App\Models;

use Database\Factories\PresentationSessionFactory;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property int $user_id
 * @property string $status
 * @property string|null $error_message
 * @property string|null $title
 * @property string|null $slide_content
 * @property int $duration_seconds
 * @property string|null $audio_path
 * @property int|null $overall_score
 * @property int|null $words_per_minute
 * @property int|null $fillers_count
 * @property int $eye_contact_percent
 * @property int $posture_score
 * @property int|null $slide_coverage_score
 * @property bool|null $is_reading_slides
 * @property string|null $elaboration_quality
 * @property string|null $voice_feedback
 * @property string|null $body_language_feedback
 * @property string|null $transcript
 * @property list<string>|null $strengths
 * @property list<string>|null $improvements
 * @property list<string>|null $actionable_tips
 * @property string|null $instructor_notes
 * @property Carbon|null $instructor_feedback_at
 * @property string $language
 * @property Carbon|null $started_processing_at
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property int|null $reviewed_by_id
 * @property-read User|null $user
 * @property-read User|null $reviewedBy
 */
class PresentationSession extends Model
{
    /** @use HasFactory<PresentationSessionFactory> */
    use HasFactory, HasUuids;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'id',
        'user_id',
        'status',
        'error_message',
        'title',
        'slide_content',
        'duration_seconds',
        'audio_duration_seconds',
        'audio_path',
        'overall_score',
        'words_per_minute',
        'fillers_count',
        'eye_contact_percent',
        'posture_score',
        'slide_coverage_score',
        'is_reading_slides',
        'elaboration_quality',
        'voice_feedback',
        'body_language_feedback',
        'transcript',
        'strengths',
        'improvements',
        'actionable_tips',
        'instructor_notes',
        'instructor_feedback_at',
        'reviewed_by_id',
        'language',
        'started_processing_at',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'duration_seconds' => 'integer',
            'overall_score' => 'integer',
            'words_per_minute' => 'integer',
            'fillers_count' => 'integer',
            'eye_contact_percent' => 'integer',
            'posture_score' => 'integer',
            'slide_coverage_score' => 'integer',
            'is_reading_slides' => 'boolean',
            'strengths' => 'array',
            'improvements' => 'array',
            'actionable_tips' => 'array',
            'instructor_feedback_at' => 'datetime',
            'started_processing_at' => 'datetime',
        ];
    }

    /**
     * Set duration seconds when audio_duration_seconds is used.
     */
    public function setAudioDurationSecondsAttribute(mixed $value): void
    {
        $this->attributes['duration_seconds'] = $value;
    }

    /**
     * The user that owns the presentation session.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * The admin/instructor user who reviewed this presentation session.
     *
     * @return BelongsTo<User, $this>
     */
    public function reviewedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reviewed_by_id');
    }
}
