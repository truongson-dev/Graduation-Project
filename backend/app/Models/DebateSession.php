<?php

namespace App\Models;

use Database\Factories\DebateSessionFactory;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Carbon;

/**
 * @property string $id
 * @property int $user_id
 * @property int|null $topic_id
 * @property string $topic_text
 * @property string $topic_source
 * @property string $language
 * @property string $learner_side
 * @property string $input_mode
 * @property string $status
 * @property int $current_turn_index
 * @property Carbon|null $prep_ends_at
 * @property Carbon|null $started_at
 * @property Carbon|null $last_activity_at
 * @property Carbon|null $judging_started_at
 * @property Carbon|null $completed_at
 * @property int|null $overall_score
 * @property string|null $score_band
 * @property int|null $logic_structure_score
 * @property int|null $evidence_score
 * @property int|null $rebuttal_score
 * @property int|null $expression_score
 * @property list<string>|null $strengths
 * @property list<string>|null $improvements
 * @property list<string>|null $actionable_tips
 * @property array<string, mixed>|null $report_json
 * @property string|null $rubric_version
 * @property string|null $prompt_version
 * @property string|null $judge_model
 * @property int $xp_awarded
 * @property Carbon|null $xp_awarded_at
 * @property string|null $error_message
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User|null $user
 * @property-read DebateTopic|null $topic
 */
class DebateSession extends Model
{
    /** @use HasFactory<DebateSessionFactory> */
    use HasFactory, HasUuids;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'id',
        'user_id',
        'topic_id',
        'topic_text',
        'topic_source',
        'language',
        'learner_side',
        'input_mode',
        'status',
        'current_turn_index',
        'prep_ends_at',
        'started_at',
        'last_activity_at',
        'judging_started_at',
        'completed_at',
        'overall_score',
        'score_band',
        'logic_structure_score',
        'evidence_score',
        'rebuttal_score',
        'expression_score',
        'strengths',
        'improvements',
        'actionable_tips',
        'report_json',
        'rubric_version',
        'prompt_version',
        'judge_model',
        'xp_awarded',
        'xp_awarded_at',
        'error_message',
    ];

    /**
     * Default attribute values so newly instantiated models match DB defaults.
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'input_mode' => 'text',
        'status' => 'preparing',
        'current_turn_index' => 0,
        'xp_awarded' => 0,
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'current_turn_index' => 'integer',
            'prep_ends_at' => 'datetime',
            'started_at' => 'datetime',
            'last_activity_at' => 'datetime',
            'judging_started_at' => 'datetime',
            'completed_at' => 'datetime',
            'overall_score' => 'integer',
            'logic_structure_score' => 'integer',
            'evidence_score' => 'integer',
            'rebuttal_score' => 'integer',
            'expression_score' => 'integer',
            'strengths' => 'array',
            'improvements' => 'array',
            'actionable_tips' => 'array',
            'report_json' => 'array',
            'xp_awarded' => 'integer',
            'xp_awarded_at' => 'datetime',
        ];
    }

    /**
     * Get the learner that owns the debate session.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Get the bank topic snapshot source, if chosen from the topic bank.
     *
     * @return BelongsTo<DebateTopic, $this>
     */
    public function topic(): BelongsTo
    {
        return $this->belongsTo(DebateTopic::class, 'topic_id')->withTrashed();
    }

    /**
     * Get the six turns of the debate session.
     *
     * @return HasMany<DebateTurn, $this>
     */
    public function turns(): HasMany
    {
        return $this->hasMany(DebateTurn::class)->orderBy('turn_index');
    }
}
