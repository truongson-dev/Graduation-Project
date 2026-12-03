<?php

namespace App\Console\Commands;

use App\Services\Learning\GamificationService;
use Carbon\CarbonImmutable;
use Illuminate\Console\Command;

class SettleWeeklyTournamentCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'tournament:settle-weekly {--week= : Ngày trong tuần cần chốt (YYYY-MM-DD), mặc định là tuần trước}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Chốt bảng xếp hạng tuần và cập nhật thăng/hạ hạng giải đấu cho học viên';

    /**
     * Execute the console command.
     */
    public function handle(GamificationService $gamificationService): int
    {
        $weekOption = $this->option('week');
        $timezone = (string) config('app.learning_timezone', 'Asia/Ho_Chi_Minh');
        $weekDate = null;

        if (is_string($weekOption) && $weekOption !== '') {
            try {
                $weekDate = CarbonImmutable::parse($weekOption, $timezone);
            } catch (\Throwable) {
                $this->error("Định dạng ngày --week không hợp lệ: {$weekOption} (cần YYYY-MM-DD).");

                return self::FAILURE;
            }
        }

        $summary = $gamificationService->settleWeeklyTournament($weekDate);

        if ($summary['already_settled']) {
            $this->info("Tuần {$summary['week_start']} đã được chốt giải đấu trước đó.");

            return self::SUCCESS;
        }

        $this->info(
            "Đã chốt giải đấu tuần {$summary['week_start']}: {$summary['processed']} học viên, "
            ."{$summary['promoted']} thăng hạng, {$summary['relegated']} xuống hạng."
        );

        return self::SUCCESS;
    }
}
