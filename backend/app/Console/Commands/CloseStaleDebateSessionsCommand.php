<?php

namespace App\Console\Commands;

use App\Models\DebateSession;
use Illuminate\Console\Command;

class CloseStaleDebateSessionsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'debate:close-stale {--minutes= : Số phút không hoạt động trước khi hủy phiên}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Hủy các phiên tranh biện đang mở nhưng không hoạt động quá thời gian quy định';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $option = $this->option('minutes');
        $minutes = $option !== null && $option !== ''
            ? max(1, (int) $option)
            : max(1, (int) config('debate.inactivity_cancel_minutes', 30));
        $threshold = now()->subMinutes($minutes);

        $affected = DebateSession::query()
            ->whereIn('status', ['preparing', 'in_progress'])
            ->where(function ($query) use ($threshold): void {
                $query->where('last_activity_at', '<', $threshold)
                    ->orWhere(function ($subQuery) use ($threshold): void {
                        $subQuery->whereNull('last_activity_at')
                            ->where('created_at', '<', $threshold);
                    });
            })
            ->update([
                'status' => 'cancelled',
                'error_message' => "Phiên đã bị hủy do không hoạt động quá {$minutes} phút.",
            ]);

        if ($affected === 0) {
            $this->info('Không có phiên tranh biện nào bị quá hạn không hoạt động.');

            return self::SUCCESS;
        }

        $this->warn("Đã hủy {$affected} phiên tranh biện do không hoạt động quá {$minutes} phút.");

        return self::SUCCESS;
    }
}
