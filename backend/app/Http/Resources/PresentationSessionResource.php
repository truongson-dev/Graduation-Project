<?php

namespace App\Http\Resources;

use App\Models\PresentationSession;
use DateTimeInterface;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin PresentationSession */
class PresentationSessionResource extends JsonResource
{
    /**
     * Transform the presentation session into a user-safe array without internal storage paths.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var PresentationSession $session */
        $session = $this->resource;

        return [
            'id' => $session->id,
            'user_id' => $session->user_id,
            'status' => $session->status,
            'error_message' => $session->error_message,
            'title' => $session->title,
            'slide_content' => $session->slide_content,
            'duration_seconds' => $session->duration_seconds,
            'has_audio' => filled($session->audio_path),
            'overall_score' => $session->overall_score,
            'words_per_minute' => $session->words_per_minute,
            'fillers_count' => $session->fillers_count,
            'eye_contact_percent' => $session->eye_contact_percent,
            'posture_score' => $session->posture_score,
            'slide_coverage_score' => $session->slide_coverage_score,
            'is_reading_slides' => $session->is_reading_slides,
            'elaboration_quality' => $session->elaboration_quality,
            'voice_feedback' => $session->voice_feedback,
            'body_language_feedback' => $session->body_language_feedback,
            'transcript' => $session->transcript,
            'strengths' => $session->strengths,
            'improvements' => $session->improvements,
            'actionable_tips' => $session->actionable_tips,
            'instructor_notes' => $session->instructor_notes,
            'instructor_feedback_at' => $this->toIso8601($session->instructor_feedback_at),
            'reviewed_by_id' => $session->reviewed_by_id,
            'language' => $session->language ?? 'vi',
            'started_processing_at' => $this->toIso8601($session->started_processing_at),
            'created_at' => $this->toIso8601($session->created_at),
            'updated_at' => $this->toIso8601($session->updated_at),
        ];
    }

    /**
     * Format a date attribute as an ISO 8601 string.
     */
    private function toIso8601(mixed $value): ?string
    {
        if ($value instanceof DateTimeInterface) {
            return $value->format(DateTimeInterface::ATOM);
        }

        return is_string($value) && $value !== '' ? $value : null;
    }
}
