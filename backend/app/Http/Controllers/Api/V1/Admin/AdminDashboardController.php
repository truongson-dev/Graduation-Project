<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Enums\CommunityPostStatus;
use App\Http\Controllers\Controller;
use App\Models\CommunityPost;
use App\Models\CommunityTopicTag;
use App\Models\Lesson;
use App\Models\PresentationSession;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminDashboardController extends Controller
{
    /**
     * Return aggregated dashboard statistics and recent activity for admins.
     *
     * @response array{
     *     data: array{
     *         days: int,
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
     *         community: array{
     *             total_posts: int,
     *             total_replies: int,
     *             posts_today: int,
     *             total_likes: int,
     *             active_authors: int,
     *             top_topics: list<array{slug: string, name: string, posts_count: int, color_token: string}>
     *         },
     *         recent_sessions: list<array{
     *             id: string,
     *             student_name: string,
     *             title: string,
     *             overall_score: string,
     *             status: string,
     *             created_at: string
     *         }>,
     *         activity: list<array{date: string, sessions: int, active_users: int, posts: int}>
     *     }
     * }
     */
    public function __invoke(Request $request): JsonResponse
    {
        $requestedDays = (int) $request->integer('days', 7);
        $days = in_array($requestedDays, [7, 14, 30], true) ? $requestedDays : 7;

        $startOfToday = now()->startOfDay();
        $activityStart = now()->subDays($days - 1)->startOfDay();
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
            ->first();

        $communityStats = CommunityPost::query()
            ->where('status', CommunityPostStatus::Published->value)
            ->where('is_hidden_by_author', false)
            ->selectRaw('SUM(CASE WHEN depth = 0 AND repost_of_id IS NULL THEN 1 ELSE 0 END) as total_posts')
            ->selectRaw('SUM(CASE WHEN depth > 0 THEN 1 ELSE 0 END) as total_replies')
            ->selectRaw('SUM(CASE WHEN created_at >= ? THEN 1 ELSE 0 END) as posts_today', [$startOfToday])
            ->selectRaw('COALESCE(SUM(likes_count), 0) as total_likes')
            ->first();

        $activeCommunityAuthors = CommunityPost::query()
            ->where('status', CommunityPostStatus::Published->value)
            ->where('is_hidden_by_author', false)
            ->whereBetween('created_at', [$activityStart, $activityEnd])
            ->distinct('user_id')
            ->count('user_id');

        $topTopics = CommunityTopicTag::query()
            ->where('is_active', true)
            ->orderByDesc('posts_count')
            ->orderBy('id')
            ->take(4)
            ->get(['slug', 'name', 'posts_count', 'color_token'])
            ->map(fn (CommunityTopicTag $tag): array => [
                'slug' => (string) $tag->slug,
                'name' => (string) $tag->name,
                'posts_count' => (int) $tag->posts_count,
                'color_token' => (string) ($tag->color_token ?? 'blue'),
            ])
            ->values()
            ->all();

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

        $postsByDate = CommunityPost::query()
            ->selectRaw('DATE(created_at) as activity_date, COUNT(*) as total')
            ->where('status', CommunityPostStatus::Published->value)
            ->where('is_hidden_by_author', false)
            ->whereBetween('created_at', [$activityStart, $activityEnd])
            ->groupByRaw('DATE(created_at)')
            ->pluck('total', 'activity_date');

        return response()->json(['data' => [
            'days' => $days,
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
            'community' => [
                'total_posts' => (int) ($communityStats->total_posts ?? 0),
                'total_replies' => (int) ($communityStats->total_replies ?? 0),
                'posts_today' => (int) ($communityStats->posts_today ?? 0),
                'total_likes' => (int) ($communityStats->total_likes ?? 0),
                'active_authors' => (int) $activeCommunityAuthors,
                'top_topics' => $topTopics,
            ],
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
            'activity' => collect(range($days - 1, 0))->map(function (int $daysAgo) use ($sessionsByDate, $usersByDate, $postsByDate): array {
                $date = now()->subDays($daysAgo)->toDateString();

                return [
                    'date' => $date,
                    'sessions' => (int) ($sessionsByDate->get($date) ?? 0),
                    'active_users' => (int) ($usersByDate->get($date) ?? 0),
                    'posts' => (int) ($postsByDate->get($date) ?? 0),
                ];
            })->values()->all(),
        ]]);
    }
}
