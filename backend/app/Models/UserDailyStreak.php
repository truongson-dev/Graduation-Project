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
 * @property string $date
 * @property int $xp_earned
 * @property int $lessons_completed
 * @property Carbon|null $created_at
 * @property Carbon|null $updated_at
 * @property-read User|null $user
 */
class UserDailyStreak extends Model
{
    /** @use HasFactory<Factory<self>> */
    use HasFactory;

    protected $table = 'user_daily_streaks';

    protected $fillable = [
        'user_id',
        'date',
        'xp_earned',
        'lessons_completed',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'date' => 'string',
            'xp_earned' => 'integer',
            'lessons_completed' => 'integer',
        ];
    }

    /**
     * Get the user who owns this streak record.
     *
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
