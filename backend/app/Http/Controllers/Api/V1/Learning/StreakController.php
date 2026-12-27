<?php

namespace App\Http\Controllers\Api\V1\Learning;

use App\Http\Controllers\Controller;
use App\Services\Learning\GamificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StreakController extends Controller
{
    public function __construct(
        protected GamificationService $gamificationService,
    ) {}

    /**
     * Get user streak data and an optional monthly calendar.
     *
     * @response array{
     *     data: array{
     *         current_streak: int,
     *         longest_streak: int,
     *         this_week: list<array{day: string, date: string, completed: bool, xp: int}>,
     *         completed_today: bool,
     *         calendar?: array{
     *             month: string,
     *             completed_days: int,
     *             days: list<array{date: string, completed: bool, xp: int}>
     *         }
     *     }
     * }
     */
    public function show(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'month' => ['sometimes', 'required', 'date_format:Y-m'],
        ]);

        $user = $request->user();
        $streak = $this->gamificationService->getStreakData($user);

        if (isset($validated['month'])) {
            $streak['calendar'] = $this->gamificationService->getMonthlyStreakData($user, $validated['month']);
        }

        return response()->json([
            'data' => $streak,
        ]);
    }
}
