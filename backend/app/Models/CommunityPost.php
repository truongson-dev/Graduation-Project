<?php

namespace App\Models;

use App\Enums\CommunityPostStatus;
use App\Enums\ReplyControl;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Query\Builder as QueryBuilder;
use Illuminate\Support\Facades\DB;
use Spatie\Image\Enums\Fit;
use Spatie\MediaLibrary\HasMedia;
use Spatie\MediaLibrary\InteractsWithMedia;
use Spatie\MediaLibrary\MediaCollections\Models\Media;

/**
 * @property int $id
 * @property int $user_id
 * @property int|null $audience_owner_id
 * @property int|null $root_id
 * @property int|null $parent_id
 * @property int|null $thread_group_id
 * @property int $depth
 * @property int|null $quote_post_id
 * @property int|null $repost_of_id
 * @property int|null $topic_tag_id
 * @property string|null $body
 * @property string|null $body_search
 * @property ReplyControl $reply_control
 * @property CommunityPostStatus $status
 * @property bool $is_hidden_by_author
 * @property int $likes_count
 * @property int $replies_count
 * @property int $reposts_count
 * @property int $quotes_count
 * @property int $substantive_replies_count
 * @property int $poll_votes_count
 * @property string $hot_score
 * @property int|null $active_repost_of_id
 * @property CarbonInterface|null $created_at
 * @property CarbonInterface|null $updated_at
 * @property CarbonInterface|null $deleted_at
 * @property-read User|null $author
 * @property-read CommunityPost|null $root
 * @property-read CommunityPost|null $quotePost
 * @property-read CommunityPost|null $repostOf
 * @property-read CommunityTopicTag|null $topicTag
 * @property-read CommunityPoll|null $poll
 */
#[Fillable([
    'user_id',
    'audience_owner_id',
    'root_id',
    'parent_id',
    'thread_group_id',
    'depth',
    'quote_post_id',
    'repost_of_id',
    'topic_tag_id',
    'body',
    'content',
    'body_search',
    'reply_control',
    'status',
    'is_hidden_by_author',
    'likes_count',
    'replies_count',
    'reposts_count',
    'quotes_count',
    'substantive_replies_count',
    'poll_votes_count',
    'hot_score',
])]
class CommunityPost extends Model implements HasMedia
{
    use InteractsWithMedia, SoftDeletes;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'depth' => 'integer',
            'audience_owner_id' => 'integer',
            'reply_control' => ReplyControl::class,
            'status' => CommunityPostStatus::class,
            'is_hidden_by_author' => 'boolean',
            'likes_count' => 'integer',
            'replies_count' => 'integer',
            'reposts_count' => 'integer',
            'quotes_count' => 'integer',
            'substantive_replies_count' => 'integer',
            'poll_votes_count' => 'integer',
            'hot_score' => 'decimal:4',
        ];
    }

    /**
     * Map content alias to body attribute.
     */
    public function setContentAttribute(mixed $value): void
    {
        $this->attributes['body'] = $value;
    }

    /**
     * Get the author of the post.
     *
     * @return BelongsTo<User, $this>
     */
    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Get the root post of this conversation tree.
     *
     * @return BelongsTo<self, $this>
     */
    public function root(): BelongsTo
    {
        return $this->belongsTo(self::class, 'root_id');
    }

    /**
     * Get the quoted post if this post quotes another post.
     *
     * @return BelongsTo<self, $this>
     */
    public function quotePost(): BelongsTo
    {
        return $this->belongsTo(self::class, 'quote_post_id')
            ->where('status', CommunityPostStatus::Published->value)
            ->where('is_hidden_by_author', false);
    }

    /**
     * Get the original post if this post is a pure repost.
     *
     * @return BelongsTo<self, $this>
     */
    public function repostOf(): BelongsTo
    {
        return $this->belongsTo(self::class, 'repost_of_id')
            ->where('status', CommunityPostStatus::Published->value)
            ->where('is_hidden_by_author', false);
    }

    /**
     * Get the topic tag associated with this post.
     *
     * @return BelongsTo<CommunityTopicTag, $this>
     */
    public function topicTag(): BelongsTo
    {
        return $this->belongsTo(CommunityTopicTag::class, 'topic_tag_id');
    }

    /**
     * Get the poll attached to this post.
     *
     * @return HasOne<CommunityPoll, $this>
     */
    public function poll(): HasOne
    {
        return $this->hasOne(CommunityPoll::class, 'post_id');
    }

    /**
     * Get the abuse reports submitted for this post.
     *
     * @return HasMany<CommunityReport, $this>
     */
    public function reports(): HasMany
    {
        return $this->hasMany(CommunityReport::class, 'post_id');
    }

    /**
     * Get direct child replies.
     *
     * @return HasMany<self, $this>
     */
    public function replies(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    public static function restrictAudience(Builder|QueryBuilder $query, ?int $viewerId, string $table = 'community_posts'): void
    {
        $column = $table.'.audience_owner_id';
        $query->where(function ($audience) use ($column, $viewerId): void {
            $audience->whereNull($column);
            if ($viewerId !== null) {
                $audience->orWhere($column, $viewerId)
                    ->orWhereIn($column, DB::table('community_follows')
                        ->select('following_id')
                        ->where('follower_id', $viewerId));
            }
        });
    }

    public function scopeVisibleTo(Builder $query, ?int $viewerId): Builder
    {
        self::restrictAudience($query, $viewerId);

        return $query;
    }

    public function canBeViewedBy(?User $viewer): bool
    {
        return $this->audience_owner_id === null
            || ($viewer !== null && ($viewer->id === $this->audience_owner_id
                || DB::table('community_follows')
                    ->where('follower_id', $viewer->id)
                    ->where('following_id', $this->audience_owner_id)
                    ->exists()));
    }

    /**
     * Register media collections for the post.
     */
    public function registerMediaCollections(): void
    {
        $this->addMediaCollection('images')
            ->acceptsMimeTypes(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

        $this->addMediaCollection('post_media')
            ->acceptsMimeTypes(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm']);

        $this->addMediaCollection('private_post_media')
            ->useDisk('local')
            ->acceptsMimeTypes(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm']);

        $this->addMediaCollection('attachments')
            ->acceptsMimeTypes(['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf']);
    }

    /**
     * @return list<array{id: int, type: string, url: string, mime_type: string|null}>
     */
    public function postMediaData(): array
    {
        if (! $this->relationLoaded('media') || $this->is_hidden_by_author) {
            return [];
        }

        return $this->media->whereIn('collection_name', ['post_media', 'private_post_media', 'images'])
            ->map(fn (Media $media): array => [
                'id' => $media->id,
                'type' => str_starts_with((string) $media->mime_type, 'video/') ? 'video' : 'image',
                'url' => $media->collection_name === 'private_post_media'
                    ? rtrim(config('app.url'), '/').route('api.v1.community.posts.media', ['post' => $this->id, 'media' => $media->id], false)
                    : $media->getUrl(),
                'mime_type' => $media->mime_type,
            ])->values()->all();
    }

    /**
     * Verify that every ancestor from direct parent up to root is published, non-deleted, and unhidden.
     */
    public function hasVisibleAncestors(): bool
    {
        if ($this->parent_id === null) {
            return $this->root_id === null;
        }

        $sql = <<<'SQL'
            WITH RECURSIVE chain AS (
                SELECT id, parent_id, status, deleted_at, is_hidden_by_author, 1 AS hop
                FROM community_posts
                WHERE id = ?
                UNION ALL
                SELECT p.id, p.parent_id, p.status, p.deleted_at, p.is_hidden_by_author, c.hop + 1
                FROM community_posts p
                INNER JOIN chain c ON p.id = c.parent_id
                WHERE c.hop < 260
            )
            SELECT id, parent_id, status, deleted_at, is_hidden_by_author
            FROM chain
            ORDER BY hop ASC
        SQL;

        $rows = DB::select($sql, [$this->parent_id]);
        if ($rows === []) {
            return false;
        }

        $published = CommunityPostStatus::Published->value;
        foreach ($rows as $row) {
            if (
                (string) $row->status !== $published
                || $row->deleted_at !== null
                || (bool) $row->is_hidden_by_author
            ) {
                return false;
            }
        }

        $topAncestor = end($rows);
        if (! is_object($topAncestor) || $topAncestor->parent_id !== null) {
            return false;
        }

        if ($this->root_id !== null && (int) $topAncestor->id !== (int) $this->root_id) {
            return false;
        }

        return true;
    }

    /**
     * Register media conversions for the post.
     */
    public function registerMediaConversions(?Media $media = null): void
    {
        $this->addMediaConversion('preview')
            ->performOnCollections('images', 'attachments')
            ->nonQueued()
            ->fit(Fit::Max, 1200, 1200);

        $this->addMediaConversion('thumb')
            ->performOnCollections('images', 'attachments')
            ->nonQueued()
            ->fit(Fit::Crop, 300, 300);
    }
}
