<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Lesson;
use App\Models\PresentationSession;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class AdminDashboardController extends Controller
{
    /**
     * Return aggregated dashboard statistics and recent activity for admins.
     *
     * @response array{
     *     data: array{
     *         users: array{total: int, active_today: int},
     *         exercises: array{active: int, total: int},
     *         presentations: array{total: int, completed: int},
     *         ai: array{
     *             average_score: float,
     *             average_words_per_minute: float,
     *             average_fillers: float,
     *             average_eye_contact: float,
     *             average_posture: float
     *         },
     *         pending_feedback: int,
     *         recent_sessions: list<array{
     *             id: string,
     *             student_name: string,
     *             title: string,
     *             overall_score: string,
     *             status: string,
     *             created_at: string
     *         }>,
     *         activity: list<array{date: string, sessions: int, active_users: int}>
     *     }
     * }
     */
    public function __invoke(): JsonResponse
    {
        $startOfToday = now()->startOfDay();
        $activityStart = now()->subDays(6)->startOfDay();
        $activityEnd = now()->endOfDay();

        $userStats = User::query()
            ->selectRaw('COUNT(*) as total_users')
            ->selectRaw('SUM(CASE WHEN updated_at >= ? THEN 1 ELSE 0 END) as active_today', [$startOfToday])
            ->first();

        $lessonCount = Lesson::query()->count();

        $sessionStats = PresentationSession::query()
            ->selectRaw('COUNT(*) as total_sessions')
            ->selectRaw("SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed_sessions")
            ->selectRaw("AVG(CASE WHEN status = 'completed' THEN overall_score ELSE NULL END) as avg_score")
            ->selectRaw("AVG(CASE WHEN status = 'completed' THEN words_per_minute ELSE NULL END) as avg_wpm")
            ->selectRaw("AVG(CASE WHEN status = 'completed' THEN fillers_count ELSE NULL END) as avg_fillers")
            ->selectRaw("AVG(CASE WHEN status = 'completed' THEN eye_contact_percent ELSE NULL END) as avg_eye_contact")
            ->selectRaw("AVG(CASE WHEN status = 'completed' THEN posture_score ELSE NULL END) as avg_posture")
            ->selectRaw("SUM(CASE WHEN status = 'completed' AND instructor_notes IS NULL THEN 1 ELSE 0 END) as pending_feedback")
            ->first();

        $sessionsByDate = PresentationSession::query()
            ->selectRaw('DATE(created_at) as activity_date, COUNT(*) as total')
            ->whereBetween('created_at', [$activityStart, $activityEnd])
            ->groupByRaw('DATE(created_at)')
            ->pluck('total', 'activity_date');

        $usersByDate = User::query()
            ->selectRaw('DATE(updated_at) as activity_date, COUNT(*) as total')
            ->whereBetween('updated_at', [$activityStart, $activityEnd])
            ->groupByRaw('DATE(updated_at)')
            ->pluck('total', 'activity_date');

        return response()->json(['data' => [
            'users' => [
                'total' => (int) ($userStats->total_users ?? 0),
                'active_today' => (int) ($userStats->active_today ?? 0),
            ],
            'exercises' => [
                'active' => $lessonCount,
                'total' => $lessonCount,
            ],
            'presentations' => [
                'total' => (int) ($sessionStats->total_sessions ?? 0),
                'completed' => (int) ($sessionStats->completed_sessions ?? 0),
            ],
            'ai' => [
                'average_score' => round((float) ($sessionStats->avg_score ?? 0), 1),
                'average_words_per_minute' => round((float) ($sessionStats->avg_wpm ?? 0), 1),
                'average_fillers' => round((float) ($sessionStats->avg_fillers ?? 0), 1),
                'average_eye_contact' => round((float) ($sessionStats->avg_eye_contact ?? 0), 1),
                'average_posture' => round((float) ($sessionStats->avg_posture ?? 0), 1),
            ],
            'pending_feedback' => (int) ($sessionStats->pending_feedback ?? 0),
            'recent_sessions' => PresentationSession::query()
                ->select(['id', 'user_id', 'title', 'overall_score', 'status', 'created_at'])
                ->with('user:id,name')
                ->latest()
                ->take(5)
                ->get()
                ->map(fn (PresentationSession $s): array => [
                    'id' => $s->id,
                    'student_name' => $s->user->name ?? 'Vô danh',
                    'title' => $s->title ?? 'Không tiêu đề',
                    'overall_score' => $s->overall_score !== null ? $s->overall_score.'/100' : '—',
                    'status' => $s->status,
                    'created_at' => $s->created_at?->diffForHumans() ?? '—',
                ]),
            'activity' => collect(range(6, 0))->map(function (int $daysAgo) use ($sessionsByDate, $usersByDate): array {
                $date = now()->subDays($daysAgo)->toDateString();

                return [
                    'date' => $date,
                    'sessions' => (int) ($sessionsByDate->get($date) ?? 0),
                    'active_users' => (int) ($usersByDate->get($date) ?? 0),
                ];
            })->values()->all(),
        ]]);
    }
}
