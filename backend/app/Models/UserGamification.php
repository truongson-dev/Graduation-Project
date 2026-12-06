<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;

/**
 * @property int $id
 * @property int $user_id
 * @property int $total_xp
 * @property int $current_streak
 * @property int $longest_streak
 * @property int $lives_count
 * @property Carbon|null $lives_refill_at
 * @property string $tournament_tier
 * @property int|null $tournament_rank
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User|null $user
 */
class UserGamification extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory;

    protected $table = 'user_gamification';

    protected $fillable = [
        'user_id',
        'total_xp',
        'current_streak',
        'longest_streak',
        'lives_count',
        'lives_refill_at',
        'tournament_tier',
        'tournament_rank',
        'xp_multiplier',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'total_xp' => 'integer',
            'current_streak' => 'integer',
            'longest_streak' => 'integer',
            'lives_count' => 'integer',
            'lives_refill_at' => 'datetime',
            'tournament_rank' => 'integer',
            'xp_multiplier' => 'float',
        ];
    }

    /**
     * Get the user who owns this gamification profile.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
