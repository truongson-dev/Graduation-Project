<?php

namespace App\Http\Controllers\Api\V1\Profile;

use App\Auth\AuthTokenService;
use App\Enums\CommunityPostStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Profile\UpdatePasswordRequest;
use App\Http\Requests\Profile\UpdateProfileRequest;
use App\Models\CommunityPost;
use App\Models\CommunityProfile;
use App\Models\User;
use App\Support\CommunityTextHelper;
use App\Support\StudentAchievementResolver;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class ProfileController extends Controller
{
    /**
     * Get the authenticated user's own profile.
     */
    public function me(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        return response()->json($this->buildProfilePayload($user, $user));
    }

    /**
     * Get another user's public profile or own profile by username.
     */
    public function show(Request $request, string $username): JsonResponse
    {
        $target = $this->resolveUserByUsername($username);
        /** @var User|null $viewer */
        $viewer = $request->user();

        return response()->json($this->buildProfilePayload($target, $viewer));
    }

    /**
     * Resolve an active user strictly by username (never by raw user ID).
     */
    private function resolveUserByUsername(string $username): User
    {
        $normalized = strtolower(trim($username));

        if ($normalized === '' || ctype_digit($normalized)) {
            abort(404);
        }

        $communityProfile = CommunityProfile::query()
            ->where('username', $normalized)
            ->first();

        if ($communityProfile !== null) {
            return User::query()
                ->where('status', 'active')
                ->findOrFail($communityProfile->user_id);
        }

        if (preg_match('/^([a-z0-9]+?)(\d+)$/', $normalized, $matches) === 1) {
            $candidate = User::query()
                ->where('status', 'active')
                ->whereDoesntHave('communityProfile')
                ->find((int) $matches[2]);

            if ($candidate !== null && CommunityTextHelper::defaultUsernameFor($candidate) === $normalized) {
                return $candidate;
            }
        }

        abort(404);
    }

    /**
     * Update the authenticated user's profile and community profile.
     */
    public function update(UpdateProfileRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $user = DB::transaction(function () use ($request, $user): User {
            $userUpdates = $request->safe()->only(['name']);
            $hasAvatarFile = $request->hasFile('avatar');
            $shouldClearAvatarMedia = ! $hasAvatarFile && $request->has('avatar_url');

            if ($shouldClearAvatarMedia) {
                $userUpdates['avatar_url'] = $request->validated('avatar_url');
            }

            if ($userUpdates !== []) {
                $user->update($userUpdates);
            }

            $communityProfile = $user->communityProfile()->firstOrCreate(
                ['user_id' => $user->id],
                ['username' => $request->validated('username') ?? $this->generateDefaultUsername($user)]
            );

            $communityUpdates = [];
            if ($request->has('username')) {
                $communityUpdates['username'] = $request->validated('username');
            }
            if ($request->has('headline')) {
                $communityUpdates['headline'] = $request->validated('headline');
            }
            if ($request->has('bio')) {
                $communityUpdates['bio'] = $request->validated('bio');
            }

            if ($communityUpdates !== []) {
                $communityProfile->update($communityUpdates);
            }

            if ($hasAvatarFile) {
                $media = $user->addMediaFromRequest('avatar')->toMediaCollection('avatar');
                $user->forceFill(['avatar_url' => $media->getUrl()])->save();
            } elseif ($shouldClearAvatarMedia) {
                $user->clearMediaCollection('avatar');
            }

            return $user->refresh()->load(['communityProfile', 'media']);
        });

        return response()->json($this->buildProfilePayload($user, $user));
    }

    /**
     * Update the authenticated user's password.
     *
     * @throws ValidationException
     */
    public function updatePassword(UpdatePasswordRequest $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! Hash::check($request->validated('current_password'), $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => ['Mật khẩu hiện tại không chính xác.'],
            ]);
        }

        $user->update([
            'password' => Hash::make($request->validated('new_password')),
        ]);

        app(AuthTokenService::class)->revokeAllForUser($user);

        return response()->json([
            'message' => 'Đổi mật khẩu thành công.',
        ]);
    }

    /**
     * Upload an avatar image for the authenticated user using Spatie MediaLibrary.
     *
     * @response array{
     *     message: string,
     *     avatar_url: string,
     *     thumb_url: string,
     *     user: array{id: int, name: string, email: string, avatar_url: string|null}
     * }
     */
    public function uploadAvatar(Request $request): JsonResponse
    {
        $request->validate([
            'avatar' => ['required', 'file', 'image', 'mimes:jpeg,png,jpg,webp,gif', 'dimensions:max_width=4096,max_height=4096', 'max:5120'],
        ], [
            'avatar.required' => 'Vui lòng chọn file ảnh đại diện.',
            'avatar.image' => 'File tải lên phải là hình ảnh hợp lệ.',
            'avatar.mimes' => 'Ảnh đại diện phải có định dạng: jpeg, png, jpg, webp, gif.',
            'avatar.dimensions' => 'Kích thước ảnh đại diện không được vượt quá 4096x4096 pixel.',
            'avatar.max' => 'Kích thước ảnh đại diện không được vượt quá 5MB.',
        ]);

        /** @var User $user */
        $user = $request->user();

        $media = $user->addMediaFromRequest('avatar')
            ->toMediaCollection('avatar');

        $user->forceFill(['avatar_url' => $media->getUrl()])->save();

        return response()->json([
            'message' => 'Cập nhật ảnh đại diện thành công.',
            'avatar_url' => $media->getUrl(),
            'thumb_url' => $media->hasGeneratedConversion('thumb') ? $media->getUrl('thumb') : $media->getUrl(),
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'avatar_url' => $user->avatar_url,
            ],
        ]);
    }

    /**
     * Remove the authenticated user's uploaded avatar.
     */
    public function deleteAvatar(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $user->clearMediaCollection('avatar');
        $user->forceFill(['avatar_url' => null])->save();

        return response()->json([
            'message' => 'Đã xóa ảnh đại diện.',
            'avatar_url' => null,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'avatar_url' => null,
            ],
        ]);
    }

    /**
     * Build aggregated profile payload.
     *
     * @return array{
     *     user: array{id: int, name: string, email: string|null, avatar_url: string|null, created_at: string|null},
     *     community_profile: array{username: string, headline: string|null, bio: string|null}|null,
     *     stats: array{presentation_count: int, average_score: float, practice_duration_minutes: int, followers_count: int, following_count: int},
     *     gamification: array{total_xp: int, current_streak: int, tournament_tier: string},
     *     achievements: list<array{id: string, name: string, icon: string, unlocked_at: string|null}>,
     *     posts: list<array{
     *         id: int,
     *         content: string,
     *         media: list<array{id: int, type: string, url: string, mime_type: string|null}>,
     *         topic: string|null,
     *         likes_count: int,
     *         replies_count: int,
     *         reposts_count: int,
     *         created_at: string|null,
     *         is_repost: bool,
     *         repost_of: array{
     *             id: int,
     *             content: string,
     *             media: list<array{id: int, type: string, url: string, mime_type: string|null}>,
     *             topic: string|null,
     *             likes_count: int,
     *             replies_count: int,
     *             reposts_count: int,
     *             created_at: string|null,
     *             is_reply: bool,
     *             author: array{id: int, name: string, username: string, headline: string|null, avatar_url: string|null}|null
     *         }|null
     *     }>,
     *     is_own_profile: bool,
     *     is_following: bool
     * }
     *
     * @scramble-return array{
     *     user: array{id: int, name: string, email: string|null, avatar_url: string|null, created_at: string|null},
     *     community_profile: array{username: string, headline: string|null, bio: string|null}|null,
     *     stats: array{presentation_count: int, average_score: float, practice_duration_minutes: int, followers_count: int, following_count: int},
     *     gamification: array{total_xp: int, current_streak: int, tournament_tier: string},
     *     achievements: list<array{id: string, name: string, icon: string, unlocked_at: string|null}>,
     *     posts: list<array{
     *         id: int,
     *         content: string,
     *         media: list<array{id: int, type: string, url: string, mime_type: string|null}>,
     *         topic: string|null,
     *         likes_count: int,
     *         replies_count: int,
     *         reposts_count: int,
     *         created_at: string|null,
     *         is_repost: bool,
     *         repost_of: array{
     *             id: int,
     *             content: string,
     *             media: list<array{id: int, type: string, url: string, mime_type: string|null}>,
     *             topic: string|null,
     *             likes_count: int,
     *             replies_count: int,
     *             reposts_count: int,
     *             created_at: string|null,
     *             is_reply: bool,
     *             author: array{id: int, name: string, username: string, headline: string|null, avatar_url: string|null}|null
     *         }|null
     *     }>,
     *     is_own_profile: bool,
     *     is_following: bool
     * }
     */
    private function buildProfilePayload(User $target, ?User $viewer): array
    {
        $isOwnProfile = $viewer !== null && $viewer->id === $target->id;
        $isFollowing = (! $isOwnProfile && $viewer !== null)
            ? $viewer->following()->where('following_id', $target->id)->exists()
            : false;

        $target->loadMissing(['communityProfile', 'media', 'gamification']);

        $communityProfile = $target->communityProfile;
        $communityProfileData = $communityProfile ? [
            'username' => $communityProfile->username,
            'headline' => $communityProfile->headline,
            'bio' => $communityProfile->bio,
        ] : null;

        $gamification = $target->gamification;
        $gamificationSummary = [
            'total_xp' => $gamification ? (int) $gamification->total_xp : 0,
            'current_streak' => $gamification ? (int) $gamification->current_streak : 0,
            'tournament_tier' => $gamification ? $gamification->tournament_tier : 'Đồng',
        ];

        $completedSessionsQuery = $target->presentationSessions()->where('status', 'completed');
        $sessionStats = (clone $completedSessionsQuery)
            ->selectRaw('COUNT(*) as total_count')
            ->selectRaw('AVG(overall_score) as avg_score')
            ->selectRaw('COALESCE(SUM(duration_seconds), 0) as total_duration_seconds')
            ->selectRaw('MIN(created_at) as first_session_at')
            ->selectRaw('MIN(CASE WHEN overall_score >= 80 THEN created_at END) as first_top_session_at')
            ->toBase()
            ->first();

        $presentationCount = (int) ($sessionStats->total_count ?? 0);
        $averageScore = ($sessionStats->avg_score ?? null) !== null
            ? round(((float) $sessionStats->avg_score) / 10, 1)
            : 0.0;
        $totalDurationSeconds = (int) ($sessionStats->total_duration_seconds ?? 0);
        $practiceDurationMinutes = (int) round($totalDurationSeconds / 60);

        $followersCount = $target->followers()->count();
        $followingCount = $target->following()->count();

        $stats = [
            'presentation_count' => $presentationCount,
            'average_score' => $averageScore,
            'practice_duration_minutes' => $practiceDurationMinutes,
            'followers_count' => $followersCount,
            'following_count' => $followingCount,
        ];

        $profilePosts = $target->communityPosts()
            ->visibleTo($viewer?->id)
            ->where('depth', 0)
            ->where('status', CommunityPostStatus::Published)
            ->where('is_hidden_by_author', false)
            ->where(function ($query): void {
                $query->whereNull('repost_of_id')
                    ->orWhereHas('repostOf');
            })
            ->with([
                'topicTag',
                'media',
                'repostOf.media',
                'repostOf.author.communityProfile',
                'repostOf.topicTag',
            ])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->take(40)
            ->get()
            ->filter(function (CommunityPost $post): bool {
                if ($post->repost_of_id === null) {
                    return true;
                }

                $repostTarget = $post->repostOf;

                return $repostTarget !== null
                    && $repostTarget->status === CommunityPostStatus::Published
                    && ! $repostTarget->is_hidden_by_author
                    && $repostTarget->hasVisibleAncestors();
            })
            ->take(20)
            ->values();

        $formatProfilePost = static function (CommunityPost $post): array {
            $repostTarget = $post->repostOf;
            $targetAuthor = $repostTarget?->author;

            return [
                'id' => $post->id,
                'content' => $post->body ?? '',
                'media' => $post->postMediaData(),
                'topic' => $post->topicTag?->name,
                'likes_count' => $post->likes_count ?? 0,
                'replies_count' => $post->replies_count ?? 0,
                'reposts_count' => $post->reposts_count ?? 0,
                'created_at' => $post->created_at?->toISOString() ?? $post->created_at,
                'is_repost' => $post->repost_of_id !== null,
                'repost_of' => $repostTarget !== null ? [
                    'id' => $repostTarget->id,
                    'content' => $repostTarget->body ?? '',
                    'media' => $repostTarget->postMediaData(),
                    'topic' => $repostTarget->topicTag?->name,
                    'likes_count' => $repostTarget->likes_count ?? 0,
                    'replies_count' => $repostTarget->replies_count ?? 0,
                    'reposts_count' => $repostTarget->reposts_count ?? 0,
                    'created_at' => $repostTarget->created_at?->toISOString() ?? $repostTarget->created_at,
                    'is_reply' => $repostTarget->depth > 0,
                    'author' => $targetAuthor !== null ? [
                        'id' => $targetAuthor->id,
                        'name' => $targetAuthor->name,
                        'username' => $targetAuthor->communityProfile?->username ?? CommunityTextHelper::defaultUsernameFor($targetAuthor),
                        'headline' => $targetAuthor->communityProfile?->headline ?? 'Học viên SoftSkill AI',
                        'avatar_url' => $targetAuthor->avatar_url,
                    ] : null,
                ] : null,
            ];
        };

        $posts = $profilePosts->map($formatProfilePost)->values()->all();

        $achievements = StudentAchievementResolver::resolveForUser(
            user: $target,
            presentationCount: $presentationCount,
            rawAverageScoreOutOf100: (float) ($sessionStats->avg_score ?? 0),
            firstSessionAt: $sessionStats->first_session_at ?? null,
            firstTopSessionAt: $sessionStats->first_top_session_at ?? null,
        );

        return [
            'user' => [
                'id' => $target->id,
                'name' => $target->name,
                'email' => $isOwnProfile ? $target->email : null,
                'avatar_url' => $target->avatar_url,
                'created_at' => $target->created_at?->toISOString() ?? $target->created_at,
            ],
            'community_profile' => $communityProfileData,
            'stats' => $stats,
            'gamification' => $gamificationSummary,
            'achievements' => $achievements,
            'posts' => $posts,
            'is_own_profile' => $isOwnProfile,
            'is_following' => $isFollowing,
        ];
    }

    /**
     * Generate a non-colliding fallback username for users without a community profile.
     */
    private function generateDefaultUsername(User $user): string
    {
        $base = 'user_'.$user->id;
        if (! CommunityProfile::where('username', $base)->exists()) {
            return $base;
        }

        do {
            $candidate = $base.'_'.Str::lower(Str::random(6));
        } while (CommunityProfile::where('username', $candidate)->exists());

        return $candidate;
    }
}
