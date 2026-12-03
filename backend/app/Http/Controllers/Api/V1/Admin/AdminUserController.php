<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Auth\AuthTokenService;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ResetUserPasswordRequest;
use App\Http\Requests\Admin\StoreAdminUserRequest;
use App\Http\Requests\Admin\UpdateAdminUserRequest;
use App\Http\Requests\Admin\UpdateUserStatusRequest;
use App\Http\Resources\AdminUserDetailResource;
use App\Http\Resources\AdminUserResource;
use App\Models\User;
use App\Services\Admin\AdminUserService;
use App\Support\CommunityTextHelper;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class AdminUserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $search = $request->string('search')->trim()->value();
        $status = $request->string('status')->trim()->value();
        $perPage = max(1, min($request->integer('per_page', 20), 100));

        $users = User::query()
            ->with(['roles:id,name', 'media'])
            ->when($search !== '', function ($query) use ($search): void {
                $pattern = '%'.CommunityTextHelper::escapeLike($search).'%';
                $query->where(fn ($q) => $q->whereRaw("name LIKE ? ESCAPE '!'", [$pattern])
                    ->orWhereRaw("email LIKE ? ESCAPE '!'", [$pattern]));
            })
            ->when($status !== '', fn ($query) => $query->where('status', $status))
            ->latest()
            ->paginate($perPage);

        return AdminUserResource::collection($users)->response();
    }

    public function store(StoreAdminUserRequest $request, AdminUserService $service): JsonResponse
    {
        $user = $service->createUser($request->validated());

        return response()->json([
            'data' => AdminUserResource::make($user->load(['roles:id,name', 'media'])),
            'message' => 'Tạo người dùng thành công.',
        ], 201);
    }

    public function show(User $user, AdminUserService $service): AdminUserDetailResource
    {
        return AdminUserDetailResource::make($user->load(['roles:id,name', 'media']))
            ->withAnalytics($service->getUserAnalytics($user));
    }

    public function update(UpdateAdminUserRequest $request, User $user, AdminUserService $service): JsonResponse
    {
        $updatedUser = $service->updateUser($user, $request->validated(), $request->user());

        return response()->json([
            'data' => AdminUserResource::make($updatedUser->load(['roles:id,name', 'media'])),
            'message' => 'Cập nhật người dùng thành công.',
        ]);
    }

    public function updateStatus(UpdateUserStatusRequest $request, User $user, AuthTokenService $tokens): JsonResponse
    {
        if ($request->user()?->is($user) && $request->validated('status') === 'suspended') {
            return response()->json(['message' => 'Bạn không thể tự khóa tài khoản Admin đang đăng nhập.'], 422);
        }

        $status = $request->validated('status');
        $user->forceFill(['status' => $status])->save();

        if ($status === 'suspended') {
            $tokens->revokeAllForUser($user);
        }

        return response()->json([
            'data' => AdminUserResource::make($user->load(['roles:id,name', 'media'])),
            'message' => 'Đã cập nhật trạng thái tài khoản.',
        ]);
    }

    public function resetPassword(ResetUserPasswordRequest $request, User $user, AdminUserService $service): JsonResponse
    {
        $generatedPassword = $service->resetPassword($user, $request->validated('password'));

        $data = [
            'user' => AdminUserResource::make($user->load(['roles:id,name', 'media'])),
        ];

        if ($generatedPassword !== null) {
            $data['password'] = $generatedPassword;
        }

        return response()->json([
            'data' => $data,
            'message' => 'Đặt lại mật khẩu thành công.',
        ]);
    }

    public function destroy(Request $request, User $user, AuthTokenService $tokens): JsonResponse
    {
        if ($request->user()?->is($user)) {
            return response()->json(['message' => 'Bạn không thể tự xóa tài khoản Admin của chính mình.'], 422);
        }

        DB::transaction(function () use ($user, $tokens): void {
            /** @var list<string> $audioPaths */
            $audioPaths = $user->presentationSessions()
                ->pluck('audio_path')
                ->filter(fn (mixed $path): bool => is_string($path) && $path !== '')
                ->values()
                ->all();

            $tokens->revokeAllForUser($user);
            $user->syncRoles([]);
            $user->clearMediaCollection('avatar');
            $user->delete();

            if ($audioPaths !== []) {
                DB::afterCommit(static function () use ($audioPaths): void {
                    Storage::disk('local')->delete($audioPaths);
                });
            }
        });

        return response()->json(['message' => 'Đã xóa người dùng thành công.']);
    }
}
