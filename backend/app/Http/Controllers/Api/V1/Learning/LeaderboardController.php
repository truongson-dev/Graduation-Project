<?php

namespace App\Http\Controllers\Api\V1\Learning;

use App\Http\Controllers\Controller;
use App\Services\Learning\GamificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class LeaderboardController extends Controller
{
    public function __construct(
        protected GamificationService $gamificationService,
    ) {}

    /**
     * Get tournament leaderboard rankings for week, month, or all time.
     */
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'period' => ['nullable', 'string', Rule::in(['week', 'month', 'all'])],
        ]);

        $user = $request->user();
        $period = (string) ($validated['period'] ?? 'week');
        $leaderboard = $this->gamificationService->getLeaderboard($user, $period);

        return response()->json([
            'data' => $leaderboard,
        ]);
    }
}
