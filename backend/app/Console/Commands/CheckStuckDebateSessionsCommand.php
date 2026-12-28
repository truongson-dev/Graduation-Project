<?php

namespace App\Console\Commands;

use App\Models\DebateSession;
use App\Models\DebateTurn;
use Illuminate\Console\Command;

class CheckStuckDebateSessionsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'debate:check-stuck
        {--ai-minutes= : Số phút tối đa một lượt AI được phép ở trạng thái generating}
        {--judge-minutes= : Số phút tối đa một phiên được phép ở trạng thái judging}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Giải phóng các lượt AI và phiên chấm điểm tranh biện bị kẹt quá thời gian';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $aiOption = $this->option('ai-minutes');
        $aiMinutes = $aiOption !== null && $aiOption !== ''
            ? max(1, (int) $aiOption)
            : max(1, (int) config('debate.ai_turn_stuck_minutes', 5));
        $judgeOption = $this->option('judge-minutes');
        $judgeMinutes = $judgeOption !== null && $judgeOption !== ''
            ? max(1, (int) $judgeOption)
            : max(1, (int) config('debate.judge_stuck_minutes', 20));

        $aiThreshold = now()->subMinutes($aiMinutes);
        $stuckTurns = DebateTurn::query()
            ->where('status', 'generating')
            ->where(function ($query) use ($aiThreshold): void {
                $query->where('started_at', '<', $aiThreshold)
                    ->orWhere(function ($subQuery) use ($aiThreshold): void {
                        $subQuery->whereNull('started_at')
                            ->where('updated_at', '<', $aiThreshold);
                    });
            })
            ->update([
                'status' => 'failed',
                'error_message' => 'AI phản hồi quá thời gian cho phép. Vui lòng bấm thử lại.',
            ]);

        $judgeThreshold = now()->subMinutes($judgeMinutes);
        $stuckSessions = DebateSession::query()
            ->where('status', 'judging')
            ->where(function ($query) use ($judgeThreshold): void {
                $query->where('judging_started_at', '<', $judgeThreshold)
                    ->orWhere(function ($subQuery) use ($judgeThreshold): void {
                        $subQuery->whereNull('judging_started_at')
                            ->where('updated_at', '<', $judgeThreshold);
                    });
            })
            ->update([
                'status' => 'failed',
                'error_message' => 'Chấm điểm phiên tranh biện quá thời gian. Vui lòng bấm chấm lại.',
            ]);

        if ($stuckTurns === 0 && $stuckSessions === 0) {
            $this->info('Không có lượt AI hoặc phiên tranh biện nào bị kẹt.');

            return self::SUCCESS;
        }

        $this->warn("Đã giải phóng {$stuckTurns} lượt AI và {$stuckSessions} phiên tranh biện bị kẹt.");

        return self::SUCCESS;
    }
}
