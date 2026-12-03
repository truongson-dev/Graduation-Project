<?php

namespace App\Console\Commands;

use App\Models\PresentationSession;
use Illuminate\Console\Command;

class CheckStuckPresentationsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'presentation:check-stuck {--minutes=10 : Số phút chờ trước khi coi là kẹt}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Quét và đánh dấu thất bại cho các phiên thuyết trình bị kẹt hàng đợi quá thời gian';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $minutes = max(10, (int) $this->option('minutes'));
        $threshold = now()->subMinutes($minutes);

        $affected = PresentationSession::query()
            ->where('status', 'processing')
            ->where(function ($query) use ($threshold): void {
                $query->where('started_processing_at', '<', $threshold)
                    ->orWhere(function ($q) use ($threshold): void {
                        $q->whereNull('started_processing_at')
                            ->where('created_at', '<', $threshold);
                    });
            })
            ->update([
                'status' => 'failed',
                'error_message' => 'Quá thời gian xử lý AI (hơn '.$minutes.' phút). Vui lòng bấm chấm lại.',
            ]);

        if ($affected === 0) {
            $this->info('Không có phiên thuyết trình nào bị kẹt.');

            return self::SUCCESS;
        }

        $this->warn("Đã giải phóng {$affected} phiên thuyết trình bị kẹt chuyển sang trạng thái failed.");

        return self::SUCCESS;
    }
}
