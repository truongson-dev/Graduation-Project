<?php

namespace App\Console\Commands;

use App\Models\AuthRefreshToken;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class PruneExpiredAuthCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'auth:prune-expired';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Xóa refresh token hết hạn/đã thu hồi lâu ngày và dọn session/cache DB hết hạn';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $deletedTokens = AuthRefreshToken::query()
            ->where('expires_at', '<', now())
            ->orWhere(function ($query): void {
                $query->whereNotNull('revoked_at')
                    ->where('revoked_at', '<', now()->subDays(7));
            })
            ->delete();

        $rawLifetime = config('session.lifetime', 120);
        $lifetimeMinutes = is_numeric($rawLifetime) ? (int) $rawLifetime : 120;
        $lifetimeSeconds = $lifetimeMinutes * 60;

        $rawTable = config('session.table', 'sessions');
        $sessionTable = is_string($rawTable) && $rawTable !== '' ? $rawTable : 'sessions';

        $deletedSessions = DB::table($sessionTable)
            ->where('last_activity', '<', now()->timestamp - $lifetimeSeconds)
            ->delete();

        $this->info("Pruned {$deletedTokens} refresh tokens and {$deletedSessions} expired sessions.");

        return self::SUCCESS;
    }
}
