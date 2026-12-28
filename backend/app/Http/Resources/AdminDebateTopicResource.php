<?php

namespace App\Http\Resources;

use App\Models\DebateTopic;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin DebateTopic */
class AdminDebateTopicResource extends JsonResource
{
    /**
     * Transform the admin-managed debate topic into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var DebateTopic $topic */
        $topic = $this->resource;

        return [
            'id' => $topic->id,
            'title' => $topic->title,
            'description' => $topic->description,
            'language' => $topic->language,
            'category' => $topic->category,
            'difficulty' => $topic->difficulty,
            'is_active' => (bool) $topic->is_active,
            'created_by' => $topic->created_by,
            'creator' => $topic->creator ? [
                'id' => $topic->creator->id,
                'name' => $topic->creator->name,
                'email' => $topic->creator->email,
            ] : null,
            'created_at' => $topic->created_at?->toIso8601String(),
            'updated_at' => $topic->updated_at?->toIso8601String(),
            'deleted_at' => $topic->deleted_at?->toIso8601String(),
        ];
    }
}
