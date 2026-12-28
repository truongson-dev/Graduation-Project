<?php

namespace App\Http\Resources;

use App\Models\DebateTurn;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin DebateTurn */
class DebateTurnResource extends JsonResource
{
    /**
     * Transform a debate turn into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var DebateTurn $turn */
        $turn = $this->resource;

        $remainingSeconds = null;

        if ($turn->deadline_at !== null && $turn->status === 'pending') {
            $remainingSeconds = max(0, $turn->deadline_at->getTimestamp() - now()->getTimestamp());
        }

        return [
            'id' => $turn->id,
            'turn_index' => (int) $turn->turn_index,
            'phase' => $turn->phase,
            'side' => $turn->side,
            'speaker' => $turn->speaker,
            'content' => $turn->content,
            'status' => $turn->status,
            'started_at' => $turn->started_at?->toIso8601String(),
            'deadline_at' => $turn->deadline_at?->toIso8601String(),
            'completed_at' => $turn->completed_at?->toIso8601String(),
            'duration_seconds' => $turn->duration_seconds,
            'was_overtime' => (bool) $turn->was_overtime,
            'moderation_flags' => $turn->moderation_flags,
            'model' => $turn->model,
            'latency_ms' => $turn->latency_ms,
            'error_message' => $turn->error_message,
            'remaining_seconds' => $remainingSeconds,
        ];
    }
}
