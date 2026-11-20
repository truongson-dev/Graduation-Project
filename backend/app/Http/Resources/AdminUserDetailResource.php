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
     * @var array<string, mixed>|null
     */
    protected ?array $analytics = null;

    public function withAnalytics(array $analytics): self
    {
        $this->analytics = $analytics;

        return $this;
    }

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
