<?php

namespace App\Console\Commands;

use App\Models\AiUsageLog;
use Illuminate\Console\Command;

class PruneAiUsageCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'ai:prune-usage {--days= : Số ngày log sử dụng AI cần giữ}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Xoá các bản ghi theo dõi sử dụng AI cũ hơn số ngày cấu hình';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $option = $this->option('days');
        $days = is_numeric($option)
            ? (int) $option
            : (int) config('ai.usage.retention_days', 90);
        $days = max(1, $days);

        $deleted = AiUsageLog::query()
            ->where('created_at', '<', now()->subDays($days))
            ->delete();

        $this->info("Đã xoá {$deleted} bản ghi sử dụng AI cũ hơn {$days} ngày.");

        return self::SUCCESS;
    }
}
