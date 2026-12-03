<?php

namespace App\Http\Resources;

use App\Models\User;
use App\Services\Admin\AdminUserService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class AdminUserDetailResource extends JsonResource
{
    /**
     * @var array{total_sessions: int, average_score: float, completed_lessons: int, current_streak: int}|null
     */
    protected ?array $analytics = null;

    /**
     * @param  array{total_sessions: int, average_score: float, completed_lessons: int, current_streak: int}  $analytics
     */
    public function withAnalytics(array $analytics): self
    {
        $this->analytics = $analytics;

        return $this;
    }

    /**
     * @return array{
     *     id: int,
     *     name: string,
     *     email: string,
     *     avatar_url: string|null,
     *     roles: list<string>,
     *     status: string,
     *     email_verified_at: string|null,
     *     created_at: string|null,
     *     updated_at: string|null,
     *     analytics: array{total_sessions: int, average_score: float, completed_lessons: int, current_streak: int}
     * }
     */
    public function toArray(Request $request): array
    {
        /** @var User $user */
        $user = $this->resource;
        $base = (new AdminUserResource($user))->toArray($request);

        $analytics = $this->analytics ?? app(AdminUserService::class)->getUserAnalytics($user);

        return array_merge($base, [
            'analytics' => $analytics,
        ]);
    }
}
