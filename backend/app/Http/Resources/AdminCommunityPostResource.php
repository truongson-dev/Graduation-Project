<?php

namespace App\Http\Resources;

use App\Http\Resources\Community\CommunityAuthorResource;
use App\Http\Resources\Community\CommunityTopicTagResource;
use App\Models\CommunityPost;
use DateTimeInterface;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin CommunityPost
 */
class AdminCommunityPostResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        /** @var CommunityPost $post */
        $post = $this->resource;
        $attributes = $post->getAttributes();

        return [
            'id' => $post->id,
            'root_id' => $post->root_id,
            'parent_id' => $post->parent_id,
            'repost_of_id' => $post->repost_of_id,
            'depth' => $post->depth,
            'body' => $post->body,
            'status' => $post->status->value,
            'is_hidden_by_author' => $post->is_hidden_by_author,
            'likes_count' => $post->likes_count,
            'replies_count' => $post->replies_count,
            'reposts_count' => $post->reposts_count,
            'pending_reports_count' => (int) ($attributes['pending_reports_count'] ?? 0),
            'created_at' => $post->created_at?->format(DateTimeInterface::ATOM),
            'author' => $post->relationLoaded('author') && $post->author !== null
                ? (new CommunityAuthorResource($post->author))->toArray($request)
                : null,
            'topic_tag' => $post->relationLoaded('topicTag') && $post->topicTag !== null
                ? (new CommunityTopicTagResource($post->topicTag))->toArray($request)
                : null,
        ];
    }
}
