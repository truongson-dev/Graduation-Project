<?php

namespace App\Models;

use Database\Factories\DebateTurnFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property string $debate_session_id
 * @property int $turn_index
 * @property string $phase
 * @property string $side
 * @property string $speaker
 * @property string|null $content
 * @property string $status
 * @property Carbon|null $started_at
 * @property Carbon|null $deadline_at
 * @property Carbon|null $completed_at
 * @property int|null $duration_seconds
 * @property bool $was_overtime
 * @property list<string>|null $moderation_flags
 * @property string|null $model
 * @property int|null $latency_ms
 * @property string|null $error_message
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read DebateSession|null $session
 */
class DebateTurn extends Model
{
    /** @use HasFactory<DebateTurnFactory> */
    use HasFactory;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'debate_session_id',
        'turn_index',
        'phase',
        'side',
        'speaker',
        'content',
        'status',
        'started_at',
        'deadline_at',
        'completed_at',
        'duration_seconds',
        'was_overtime',
        'moderation_flags',
        'model',
        'latency_ms',
        'error_message',
    ];

    /**
     * Default attribute values so newly instantiated models match DB defaults.
     *
     * @var array<string, mixed>
     */
    protected $attributes = [
        'status' => 'pending',
        'was_overtime' => false,
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'turn_index' => 'integer',
            'started_at' => 'datetime',
            'deadline_at' => 'datetime',
            'completed_at' => 'datetime',
            'duration_seconds' => 'integer',
            'was_overtime' => 'boolean',
            'moderation_flags' => 'array',
            'latency_ms' => 'integer',
        ];
    }

    /**
     * Get the debate session that owns the turn.
     *
     * @return BelongsTo<DebateSession, $this>
     */
    public function session(): BelongsTo
    {
        return $this->belongsTo(DebateSession::class, 'debate_session_id');
    }
}
