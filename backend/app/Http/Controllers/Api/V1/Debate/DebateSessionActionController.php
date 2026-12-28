<?php

namespace App\Http\Controllers\Api\V1\Debate;

use App\Http\Controllers\Controller;
use App\Http\Resources\DebateSessionResource;
use App\Models\User;
use App\Services\Debate\DebateEvaluationService;
use App\Services\Debate\DebateSessionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DebateSessionActionController extends Controller
{
    /**
     * Start a preparing session or skip the prep countdown idempotently.
     */
    public function start(Request $request, string $id, DebateSessionService $service): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $session = $service->start($user, $id);

        return response()->json([
            'data' => DebateSessionResource::make($session)->resolve($request),
            'message' => 'Đã bắt đầu phiên tranh biện.',
        ]);
    }

    /**
     * Cancel an open session.
     */
    public function cancel(Request $request, string $id, DebateSessionService $service): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $session = $service->cancel($user, $id);

        return response()->json([
            'data' => DebateSessionResource::make($session)->resolve($request),
            'message' => 'Đã hủy phiên tranh biện.',
        ]);
    }

    /**
     * Retry AI evaluation for a failed session.
     */
    public function retry(Request $request, string $id, DebateEvaluationService $service): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $session = $service->retry($user, $id);

        return response()->json([
            'data' => DebateSessionResource::make($session)->resolve($request),
            'message' => 'Đã gửi lại phiên tranh biện để chấm điểm AI.',
        ], 202);
    }
}
