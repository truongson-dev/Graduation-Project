<?php

namespace App\Http\Controllers\Api\V1\Debate;

use App\Http\Controllers\Controller;
use App\Http\Middleware\EnsureAiConfigured;
use App\Http\Requests\Debate\CreateDebateSessionRequest;
use App\Http\Requests\Debate\DebateSessionIndexRequest;
use App\Http\Resources\DebateSessionResource;
use App\Models\User;
use App\Services\Debate\DebateSessionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class DebateSessionController extends Controller
{
    /**
     * List the authenticated learner's debate sessions.
     */
    public function index(DebateSessionIndexRequest $request, DebateSessionService $service): AnonymousResourceCollection
    {
        /** @var User $user */
        $user = $request->user();

        return DebateSessionResource::collection($service->listForUser($user, $request->validated()));
    }

    /**
     * Create a new debate session from a bank or moderated custom topic.
     */
    public function store(CreateDebateSessionRequest $request, DebateSessionService $service): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $validated = $request->validated();

        if (is_string($validated['topic_text'] ?? null) && $validated['topic_text'] !== '') {
            $provider = config('ai.debate.provider');
            $provider = is_string($provider) && trim($provider) !== '' ? trim($provider) : null;

            if (! EnsureAiConfigured::isProviderConfigured($provider)) {
                return response()->json([
                    'message' => 'Trợ lý AI chưa được cấu hình. Vui lòng liên hệ quản trị viên.',
                ], 503);
            }
        }

        $session = $service->createSession($user, $validated);

        return response()->json([
            'data' => DebateSessionResource::make($session)->resolve($request),
            'message' => 'Đã tạo phiên tranh biện. Hãy sẵn sàng trong thời gian chuẩn bị.',
        ], 201);
    }

    /**
     * Show a debate session owned by the authenticated learner without changing state.
     */
    public function show(Request $request, string $id, DebateSessionService $service): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $session = $service->findForUser($user, $id);

        return response()->json([
            'data' => DebateSessionResource::make($session)->resolve($request),
        ]);
    }

    /**
     * Delete a finished debate session.
     */
    public function destroy(Request $request, string $id, DebateSessionService $service): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $service->delete($user, $id);

        return response()->json([
            'message' => 'Đã xóa phiên tranh biện.',
        ]);
    }
}
