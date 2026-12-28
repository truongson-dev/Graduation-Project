<?php

namespace App\Http\Resources;

use App\Models\DebateSession;
use App\Models\DebateTurn;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin DebateSession */
class DebateSessionResource extends JsonResource
{
    /**
     * Transform a debate session into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var DebateSession $session */
        $session = $this->resource;
        $turns = $session->relationLoaded('turns') ? $session->turns : collect();
        $turns = $turns->sortBy('turn_index')->values();
        $currentTurn = $turns->firstWhere('turn_index', $session->current_turn_index);
        /** @var string|null $currentActor */
        $currentActor = match (true) {
            $session->status === 'judging' => 'judging',
            $session->status === 'in_progress' && $currentTurn instanceof DebateTurn && is_string($currentTurn->speaker) => (string) $currentTurn->speaker,
            default => null,
        };
        $prepRemainingSeconds = $session->prep_ends_at !== null && $session->status === 'preparing'
            ? max(0, $session->prep_ends_at->getTimestamp() - now()->getTimestamp())
            : 0;

        return [
            'id' => $session->id,
            'user_id' => $session->user_id,
            'topic_id' => $session->topic_id,
            'topic_text' => $session->topic_text,
            'topic_source' => $session->topic_source,
            'language' => $session->language,
            'learner_side' => $session->learner_side,
            'input_mode' => $session->input_mode,
            'status' => $session->status,
            'current_turn_index' => (int) $session->current_turn_index,
            'current_actor' => $currentActor,
            'prep_ends_at' => $session->prep_ends_at?->toIso8601String(),
            'prep_remaining_seconds' => $prepRemainingSeconds,
            'started_at' => $session->started_at?->toIso8601String(),
            'last_activity_at' => $session->last_activity_at?->toIso8601String(),
            'judging_started_at' => $session->judging_started_at?->toIso8601String(),
            'completed_at' => $session->completed_at?->toIso8601String(),
            'overall_score' => $session->overall_score,
            'score_band' => $session->score_band,
            'scores' => [
                'logic_structure' => $session->logic_structure_score,
                'evidence' => $session->evidence_score,
                'rebuttal' => $session->rebuttal_score,
                'expression' => $session->expression_score,
            ],
            'strengths' => $session->strengths,
            'improvements' => $session->improvements,
            'actionable_tips' => $session->actionable_tips,
            'report' => $session->report_json,
            'rubric_version' => $session->rubric_version,
            'prompt_version' => $session->prompt_version,
            'judge_model' => $session->judge_model,
            'xp_awarded' => (int) $session->xp_awarded,
            'xp_awarded_at' => $session->xp_awarded_at?->toIso8601String(),
            'error_message' => $session->error_message,
            'created_at' => $session->created_at?->toIso8601String(),
            'updated_at' => $session->updated_at?->toIso8601String(),
            'turns' => $turns->map(
                static fn (DebateTurn $turn): array => (new DebateTurnResource($turn))->toArray($request)
            )->values()->all(),
        ];
    }
}
