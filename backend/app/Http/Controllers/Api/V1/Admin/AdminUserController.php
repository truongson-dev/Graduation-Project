<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ResetUserPasswordRequest;
use App\Http\Requests\Admin\StoreAdminUserRequest;
use App\Http\Requests\Admin\UpdateAdminUserRequest;
use App\Http\Requests\Admin\UpdateUserStatusRequest;
use App\Http\Resources\AdminUserDetailResource;
use App\Http\Resources\AdminUserResource;
use App\Models\User;
use App\Services\Admin\AdminUserService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminUserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $search = $request->string('search')->trim()->value();
        $status = $request->string('status')->trim()->value();

        $users = User::query()
            ->with('roles:id,name')
            ->when($search, fn ($query) => $query->where(fn ($q) => $q->where('name', 'like', "%{$search}%")->orWhere('email', 'like', "%{$search}%")))
            ->when($status, fn ($query) => $query->where('status', $status))
            ->latest()
            ->paginate(min($request->integer('per_page', 20), 100));

        return AdminUserResource::collection($users)->response();
    }

    public function store(StoreAdminUserRequest $request, AdminUserService $service): JsonResponse
    {
        $user = $service->createUser($request->validated());

        return response()->json([
            'data' => AdminUserResource::make($user->load('roles:id,name')),
            'message' => 'Tạo người dùng thành công.',
        ], 201);
    }

    public function show(User $user, AdminUserService $service): AdminUserDetailResource
    {
        return AdminUserDetailResource::make($user->load('roles:id,name'))
            ->withAnalytics($service->getUserAnalytics($user));
    }

    public function update(UpdateAdminUserRequest $request, User $user, AdminUserService $service): JsonResponse
    {
        $updatedUser = $service->updateUser($user, $request->validated(), $request->user());

        return response()->json([
            'data' => AdminUserResource::make($updatedUser->load('roles:id,name')),
            'message' => 'Cập nhật người dùng thành công.',
        ]);
    }

    public function updateStatus(UpdateUserStatusRequest $request, User $user): JsonResponse
    {
        if ($request->user()?->is($user) && $request->validated('status') === 'suspended') {
            return response()->json(['message' => 'Bạn không thể tự khóa tài khoản Admin đang đăng nhập.'], 422);
        }

        $user->forceFill(['status' => $request->validated('status')])->save();

        return response()->json([
            'data' => AdminUserResource::make($user->load('roles:id,name')),
            'message' => 'Đã cập nhật trạng thái tài khoản.',
        ]);
    }

    public function resetPassword(ResetUserPasswordRequest $request, User $user, AdminUserService $service): JsonResponse
    {
        $password = $service->resetPassword($user, $request->validated('password'));

        return response()->json([
            'data' => [
                'user' => AdminUserResource::make($user->load('roles:id,name')),
                'password' => $password,
            ],
            'message' => 'Đặt lại mật khẩu thành công.',
        ]);
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        if ($request->user()?->is($user)) {
            return response()->json(['message' => 'Bạn không thể tự xóa tài khoản Admin của chính mình.'], 422);
        }

        $user->delete();

        return response()->json(['message' => 'Đã xóa người dùng thành công.']);
    }
}
