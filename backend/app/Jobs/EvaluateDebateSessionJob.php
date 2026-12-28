<?php

namespace App\Jobs;

use App\Models\DebateSession;
use App\Services\Debate\DebateEvaluationService;
use Illuminate\Contracts\Queue\ShouldBeUnique;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Throwable;

class EvaluateDebateSessionJob implements ShouldBeUnique, ShouldQueue
{
    use Queueable;

    /**
     * The number of times the job may be attempted.
     */
    public int $tries = 3;

    /**
     * The number of seconds after which the job's unique lock will be released.
     */
    public int $uniqueFor = 300;

    /**
     * The number of seconds to wait before retrying the job.
     *
     * @var list<int>|int
     */
    public array|int $backoff = [30, 60, 120];

    /**
     * The number of seconds the job can run before timing out.
     */
    public int $timeout = 180;

    public function __construct(
        public string $sessionId,
    ) {
        $this->onQueue('debates');
    }

    public function uniqueId(): string
    {
        return $this->sessionId;
    }

    public function handle(DebateEvaluationService $service): void
    {
        $service->evaluate($this->sessionId);
    }

    public function failed(?Throwable $exception): void
    {
        DebateSession::query()
            ->whereKey($this->sessionId)
            ->where('status', 'judging')
            ->update([
                'status' => 'failed',
                'error_message' => 'Không thể chấm điểm phiên tranh biện sau nhiều lần thử. Vui lòng thử lại sau.',
            ]);
    }
}
