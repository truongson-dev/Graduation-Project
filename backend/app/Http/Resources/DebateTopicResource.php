<?php

namespace App\Http\Resources;

use App\Models\DebateTopic;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin DebateTopic */
class DebateTopicResource extends JsonResource
{
    /**
     * Transform the learner-visible debate topic into an array.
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
        ];
    }
}
