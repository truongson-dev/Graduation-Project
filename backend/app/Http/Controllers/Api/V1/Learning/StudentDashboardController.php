<?php

namespace App\Http\Controllers\Api\V1\Learning;

use App\Http\Controllers\Controller;
use App\Services\Learning\StudentDashboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class StudentDashboardController extends Controller
{
    public function __construct(
        protected StudentDashboardService $dashboardService,
    ) {}

    /**
     * Return aggregated student dashboard overview, learning progress, activity history, and AI presentation analytics.
     *
     * @response array{
     *     data: array{
     *         days: int,
     *         overview: array{
     *             total_xp: int,
     *             xp_this_week: int,
     *             xp_today: int,
     *             xp_multiplier: float,
     *             current_streak: int,
     *             longest_streak: int,
     *             completed_today: bool,
     *             lives_count: int,
     *             lives_max: int,
     *             lives_refill_at: string|null,
     *             tournament_tier: string,
     *             tournament_rank: int,
     *             days_remaining: int,
     *             lessons_completed_total: int,
     *             lessons_total: int,
     *             overall_percentage: int,
     *             next_lesson: array{
     *                 course_slug: string,
     *                 course_title: string,
     *                 section_title: string,
     *                 lesson_id: int,
     *                 lesson_title: string,
     *                 lesson_type: string,
     *                 xp_reward: int
     *             }|null
     *         },
     *         activity_series: list<array{
     *             date: string,
     *             label: string,
     *             xp: int,
     *             lessons_completed: int,
     *             presentations_count: int,
     *             completed: bool
     *         }>,
     *         this_week: list<array{day: string, date: string, completed: bool, xp: int}>,
     *         courses_progress: list<array{
     *             id: int,
     *             slug: string,
     *             title: string,
     *             is_enrolled: bool,
     *             completed_sections: int,
     *             total_sections: int,
     *             completed_lessons: int,
     *             total_lessons: int,
     *             percentage: int,
     *             next_lesson: array{id: int, title: string, section: string}|null,
     *             sections: list<array{
     *                 id: int,
     *                 title: string,
     *                 status: string,
     *                 completed: int,
     *                 total: int,
     *                 percentage: int,
     *                 average_best_score: float|null
     *             }>
     *         }>,
     *         presentation_analytics: array{
     *             total_sessions: int,
     *             completed_sessions: int,
     *             practice_duration_minutes: int,
     *             average_score: float,
     *             latest_score: int|null,
     *             score_delta: float|null,
     *             avg_wpm: float,
     *             avg_fillers: float,
     *             latest_wpm: int|null,
     *             latest_fillers: int|null,
     *             radar: array{
     *                 average: array{
     *                     eye_contact: float,
     *                     posture: float,
     *                     slide_coverage: float,
     *                     speech_pace_score: float,
     *                     fluency_score: float
     *                 },
     *                 latest: array{
     *                     eye_contact: float,
     *                     posture: float,
     *                     slide_coverage: float,
     *                     speech_pace_score: float,
     *                     fluency_score: float
     *                 }
     *             },
     *             trend: list<array{
     *                 id: string,
     *                 title: string,
     *                 date_label: string,
     *                 created_at: string|null,
     *                 overall_score: int,
     *                 words_per_minute: int,
     *                 fillers_count: int,
     *                 eye_contact_percent: int,
     *                 posture_score: int
     *             }>,
     *             recent_sessions: list<array{
     *                 id: string,
     *                 title: string,
     *                 status: string,
     *                 overall_score: int|null,
     *                 duration_seconds: int,
     *                 words_per_minute: int|null,
     *                 created_at: string|null
     *             }>,
     *             top_improvement_tip: string|null
     *         },
     *         daily_goals: list<array{
     *             id: string,
     *             title: string,
     *             current: int,
     *             target: int,
     *             unit: string,
     *             completed: bool
     *         }>,
     *         achievements: list<array{id: string, name: string, icon: string, unlocked_at: string|null}>,
     *         generated_at: string,
     *         today: string
     *     }
     * }
     */
    public function __invoke(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'days' => ['nullable', 'integer', Rule::in([7, 14, 30])],
        ]);

        $days = (int) ($validated['days'] ?? 14);
        $user = $request->user();

        return response()->json([
            'data' => $this->dashboardService->build($user, $days),
        ]);
    }
}
