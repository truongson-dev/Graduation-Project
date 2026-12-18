<?php

namespace App\Models;

use App\Enums\CommunityReportReason;
use App\Enums\CommunityReportStatus;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $reporter_id
 * @property int $post_id
 * @property CommunityReportReason $reason
 * @property string|null $details
 * @property CommunityReportStatus $status
 * @property int|null $resolved_by
 * @property CarbonInterface|null $resolved_at
 * @property string|null $resolution_note
 * @property CarbonInterface|null $created_at
 * @property CarbonInterface|null $updated_at
 * @property-read User|null $reporter
 * @property-read User|null $resolvedBy
 * @property-read CommunityPost|null $post
 */
#[Fillable([
    'reporter_id',
    'post_id',
    'reason',
    'details',
    'status',
    'resolved_by',
    'resolved_at',
    'resolution_note',
])]
class CommunityReport extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'reason' => CommunityReportReason::class,
            'status' => CommunityReportStatus::class,
            'resolved_at' => 'datetime',
        ];
    }

    /**
     * Get the user who submitted the report.
     *
     * @return BelongsTo<User, $this>
     */
    public function reporter(): BelongsTo
    {
        return $this->belongsTo(User::class, 'reporter_id');
    }

    /**
     * Get the admin user who resolved the report.
     *
     * @return BelongsTo<User, $this>
     */
    public function resolvedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'resolved_by');
    }

    /**
     * Get the reported post, including soft-deleted posts for audit context.
     *
     * @return BelongsTo<CommunityPost, $this>
     */
    public function post(): BelongsTo
    {
        return $this->belongsTo(CommunityPost::class, 'post_id')->withTrashed();
    }
}
