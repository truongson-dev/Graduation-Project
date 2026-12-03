<?php

namespace App\Http\Resources;

use App\Models\PresentationSession;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin PresentationSession */
class AdminPresentationResource extends JsonResource
{
    /**
     * Transform the resource into an array.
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
            'title' => $session->title,
            'status' => $session->status,
            'error_message' => $session->error_message,
            'slide_content' => $session->slide_content,
            'duration_seconds' => $session->duration_seconds,
            'audio_duration_seconds' => $session->duration_seconds,
            'audio_path' => $session->audio_path,
            'audio_url' => '/api/v1/admin/presentations/'.$session->id.'/audio',
            'audio_stream_url' => '/api/v1/admin/presentations/'.$session->id.'/audio',
            'overall_score' => $session->overall_score,
            'words_per_minute' => $session->words_per_minute,
            'fillers_count' => $session->fillers_count,
            'eye_contact_percent' => $session->eye_contact_percent,
            'posture_score' => $session->posture_score,
            'slide_coverage_score' => $session->slide_coverage_score,
            'is_reading_slides' => (bool) $session->is_reading_slides,
            'elaboration_quality' => $session->elaboration_quality,
            'voice_feedback' => $session->voice_feedback,
            'body_language_feedback' => $session->body_language_feedback,
            'transcript' => $session->transcript,
            'strengths' => $session->strengths ?? [],
            'improvements' => $session->improvements ?? [],
            'actionable_tips' => $session->actionable_tips ?? [],
            'instructor_notes' => $session->instructor_notes,
            'instructor_feedback_at' => $session->instructor_feedback_at?->toIso8601String(),
            'reviewed_by_id' => $session->reviewed_by_id,
            'language' => $session->language ?? 'vi',
            'started_processing_at' => $session->started_processing_at?->toIso8601String(),
            'created_at' => $session->created_at?->toIso8601String(),
            'updated_at' => $session->updated_at?->toIso8601String(),
            'user' => $session->user ? [
                'id' => $session->user->id,
                'name' => $session->user->name,
                'email' => $session->user->email,
                'avatar_url' => $session->user->avatar_url,
            ] : null,
            'reviewed_by' => $session->reviewedBy ? [
                'id' => $session->reviewedBy->id,
                'name' => $session->reviewedBy->name,
                'email' => $session->reviewedBy->email,
                'avatar_url' => $session->reviewedBy->avatar_url,
            ] : null,
            'reviewedBy' => $session->reviewedBy ? [
                'id' => $session->reviewedBy->id,
                'name' => $session->reviewedBy->name,
                'email' => $session->reviewedBy->email,
                'avatar_url' => $session->reviewedBy->avatar_url,
            ] : null,
            'radar_metrics' => [
                [
                    'label' => 'Bao quát Slide',
                    'value' => (int) ($session->slide_coverage_score ?? 0),
                    'shortLabel' => 'Bao quát',
                ],
                [
                    'label' => 'Diễn giải & Ví dụ',
                    'value' => (int) ($session->overall_score ?? 0),
                    'shortLabel' => 'Diễn giải',
                ],
                [
                    'label' => 'Nhịp điệu giọng',
                    'value' => (int) ($session->words_per_minute ?? 0),
                    'shortLabel' => 'Giọng nói',
                ],
                [
                    'label' => 'Tương tác Camera',
                    'value' => (int) ($session->eye_contact_percent ?? 0),
                    'shortLabel' => 'Ánh mắt',
                ],
                [
                    'label' => 'Ổn định tư thế',
                    'value' => (int) ($session->posture_score ?? 0),
                    'shortLabel' => 'Tư thế',
                ],
            ],
        ];
    }
}
