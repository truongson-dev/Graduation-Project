<?php

namespace App\Models;

use App\Enums\AdminAuditAction;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int|null $admin_id
 * @property AdminAuditAction $action
 * @property string $subject_type
 * @property int|null $subject_id
 * @property array<string, mixed>|null $metadata
 * @property CarbonInterface|null $created_at
 * @property CarbonInterface|null $updated_at
 * @property-read User|null $admin
 */
#[Fillable(['admin_id', 'action', 'subject_type', 'subject_id', 'metadata'])]
class AdminAuditLog extends Model
{
    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'action' => AdminAuditAction::class,
            'metadata' => 'array',
        ];
    }

    /**
     * Get the admin user who performed the action.
     *
     * @return BelongsTo<User, $this>
     */
    public function admin(): BelongsTo
    {
        return $this->belongsTo(User::class, 'admin_id');
    }
}
