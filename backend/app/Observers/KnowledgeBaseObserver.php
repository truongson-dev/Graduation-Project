<?php

namespace App\Observers;

use App\Jobs\IndexKnowledgeSourceJob;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Section;
use Illuminate\Database\Eloquent\Model;

class KnowledgeBaseObserver
{
    public function saved(Model $model): void
    {
        $this->dispatchIndexing($model);
    }

    public function deleted(Model $model): void
    {
        $this->dispatchIndexing($model);
    }

    private function dispatchIndexing(Model $model): void
    {
        if (! config('ai.rag.auto_index', true)) {
            return;
        }

        $sourceType = match (true) {
            $model instanceof Lesson => 'lesson',
            $model instanceof Section => 'section',
            $model instanceof Course => 'course',
            default => null,
        };

        if ($sourceType === null) {
            return;
        }

        IndexKnowledgeSourceJob::dispatch($sourceType, (int) $model->getKey())->afterCommit();
    }
}
