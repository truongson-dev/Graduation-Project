<?php

namespace App\Jobs;

use App\Services\Ai\Rag\KnowledgeIndexer;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;
use Illuminate\Support\Facades\Log;
use Throwable;

class IndexKnowledgeSourceJob implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public int $timeout = 120;

    /**
     * Create a new job instance.
     */
    public function __construct(
        public string $sourceType,
        public int $sourceId,
    ) {}

    /**
     * Execute the job.
     */
    public function handle(KnowledgeIndexer $indexer): void
    {
        match ($this->sourceType) {
            'lesson' => $indexer->indexLesson($this->sourceId),
            'section' => $indexer->indexSection($this->sourceId),
            'course' => $indexer->indexCourse($this->sourceId),
            default => null,
        };
    }

    /**
     * Handle a job failure.
     */
    public function failed(?Throwable $exception): void
    {
        Log::warning('Knowledge source indexing failed.', [
            'source_type' => $this->sourceType,
            'source_id' => $this->sourceId,
            'message' => $exception?->getMessage(),
        ]);
    }
}
