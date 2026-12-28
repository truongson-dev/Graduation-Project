<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\AdminDebateTopicIndexRequest;
use App\Http\Requests\Admin\StoreDebateTopicRequest;
use App\Http\Requests\Admin\UpdateDebateTopicRequest;
use App\Http\Resources\AdminDebateTopicResource;
use App\Models\DebateTopic;
use App\Models\User;
use App\Services\Debate\DebateTopicService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class AdminDebateTopicController extends Controller
{
    /**
     * List and filter debate topics for admin management.
     */
    public function index(AdminDebateTopicIndexRequest $request, DebateTopicService $service): AnonymousResourceCollection
    {
        return AdminDebateTopicResource::collection($service->paginateForAdmin($request->validated()));
    }

    /**
     * Create a new debate topic.
     */
    public function store(StoreDebateTopicRequest $request, DebateTopicService $service): JsonResponse
    {
        /** @var User $admin */
        $admin = $request->user();
        $topic = $service->createTopic($request->validated(), $admin);

        return response()->json([
            'data' => AdminDebateTopicResource::make($topic)->resolve($request),
            'message' => 'Tạo chủ đề tranh biện thành công.',
        ], 201);
    }

    /**
     * Update an existing debate topic.
     */
    public function update(UpdateDebateTopicRequest $request, DebateTopic $topic, DebateTopicService $service): JsonResponse
    {
        /** @var User $admin */
        $admin = $request->user();
        $topic = $service->updateTopic($topic, $request->validated(), $admin);

        return response()->json([
            'data' => AdminDebateTopicResource::make($topic)->resolve($request),
            'message' => 'Cập nhật chủ đề tranh biện thành công.',
        ]);
    }

    /**
     * Soft-delete (archive) a debate topic.
     */
    public function destroy(Request $request, DebateTopic $topic, DebateTopicService $service): JsonResponse
    {
        /** @var User $admin */
        $admin = $request->user();
        $service->archiveTopic($topic, $admin);

        return response()->json([
            'message' => 'Đã lưu trữ chủ đề tranh biện.',
        ]);
    }
}
