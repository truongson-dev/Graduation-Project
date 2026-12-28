<?php

namespace App\Services\Learning;

use App\Models\Course;
use App\Models\DebateSession;
use App\Models\PresentationSession;
use App\Models\User;
use App\Models\UserDailyStreak;
use App\Support\StudentAchievementResolver;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class StudentDashboardService
{
    /**
     * Legacy placeholder course slugs hidden on student-facing screens unless no real course exists.
     *
     * @var list<string>
     */
    private const RETIRED_MOCK_COURSE_SLUGS = [
        'ky-nang-mem',
        'nghe-thuat-dat-cau-hoi',
        'thuyet-trinh-cuon-hut',
        'phong-van-chuyen-nghiep',
    ];

    public function __construct(
        protected ProgressService $progressService,
        protected GamificationService $gamificationService,
    ) {}

    /**
     * Build the comprehensive student learning and AI presentation dashboard payload.
     *
     * @return array<string, mixed>
     */
    public function build(User $user, int $days = 14): array
    {
        $days = in_array($days, [7, 14, 30], true) ? $days : 14;

        $timezone = (string) config('app.learning_timezone', 'Asia/Ho_Chi_Minh');
        $now = CarbonImmutable::now($timezone);
        $todayStr = $now->toDateString();

        $gamification = $this->gamificationService->getGamification($user);
        $streakData = $this->gamificationService->getStreakData($user);
        $seasonMeta = $this->gamificationService->getSeasonMeta();
        $tournamentRank = $this->gamificationService->getWeeklyTournamentRank($user, $gamification);

        $courseBundle = $this->buildCoursesProgress($user);
        $activitySeries = $this->buildActivitySeries($user, $now, $days, $timezone);
        $todayActivity = $activitySeries[count($activitySeries) - 1] ?? [
            'xp' => 0,
            'lessons_completed' => 0,
            'presentations_count' => 0,
            'debates_count' => 0,
        ];

        $xpThisWeek = (int) collect($streakData['this_week'] ?? [])->sum('xp');
        $presentationBundle = $this->buildPresentationAnalytics($user, $timezone);

        $achievements = StudentAchievementResolver::resolveForUser(
            user: $user,
            presentationCount: $presentationBundle['completed_sessions'],
            rawAverageScoreOutOf100: $presentationBundle['raw_average_score'],
            firstSessionAt: $presentationBundle['first_session_at'],
            firstTopSessionAt: $presentationBundle['first_top_session_at'],
        );

        return [
            'days' => $days,
            'overview' => [
                'total_xp' => (int) $gamification->total_xp,
                'xp_this_week' => $xpThisWeek,
                'xp_today' => (int) $todayActivity['xp'],
                'xp_multiplier' => (float) ($gamification->xp_multiplier ?? 1.0),
                'current_streak' => (int) $gamification->current_streak,
                'longest_streak' => (int) $gamification->longest_streak,
                'completed_today' => (bool) ($streakData['completed_today'] ?? false),
                'lives_count' => (int) $gamification->lives_count,
                'lives_max' => GamificationService::MAX_LIVES,
                'lives_refill_at' => $gamification->lives_refill_at?->toIso8601String(),
                'tournament_tier' => (string) $gamification->tournament_tier,
                'tournament_rank' => $tournamentRank,
                'days_remaining' => (int) $seasonMeta['days_remaining'],
                'lessons_completed_total' => $courseBundle['lessons_completed_total'],
                'lessons_total' => $courseBundle['lessons_total'],
                'overall_percentage' => $courseBundle['overall_percentage'],
                'next_lesson' => $courseBundle['next_lesson'],
            ],
            'activity_series' => $activitySeries,
            'this_week' => $streakData['this_week'] ?? [],
            'courses_progress' => $courseBundle['courses'],
            'presentation_analytics' => $presentationBundle['analytics'],
            'daily_goals' => [
                [
                    'id' => 'xp_today',
                    'title' => 'Kiếm 30 XP hôm nay',
                    'current' => min(30, (int) $todayActivity['xp']),
                    'target' => 30,
                    'unit' => 'XP',
                    'completed' => (int) $todayActivity['xp'] >= 30,
                ],
                [
                    'id' => 'lesson_today',
                    'title' => 'Hoàn thành 1 bài học hôm nay',
                    'current' => min(1, (int) $todayActivity['lessons_completed']),
                    'target' => 1,
                    'unit' => 'bài',
                    'completed' => (int) $todayActivity['lessons_completed'] >= 1,
                ],
                [
                    'id' => 'presentation_today',
                    'title' => 'Luyện 1 phiên thuyết trình AI',
                    'current' => min(1, (int) $todayActivity['presentations_count']),
                    'target' => 1,
                    'unit' => 'phiên',
                    'completed' => (int) $todayActivity['presentations_count'] >= 1,
                ],
            ],
            'achievements' => $achievements,
            'generated_at' => $now->toIso8601String(),
            'today' => $todayStr,
        ];
    }

    /**
     * @return array{
     *     courses: list<array<string, mixed>>,
     *     lessons_completed_total: int,
     *     lessons_total: int,
     *     overall_percentage: int,
     *     next_lesson: array<string, mixed>|null
     * }
     */
    private function buildCoursesProgress(User $user): array
    {
        $publishedCourses = Course::published()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();

        $visibleCourses = $publishedCourses
            ->reject(fn (Course $course): bool => in_array($course->slug, self::RETIRED_MOCK_COURSE_SLUGS, true))
            ->values();

        $targetCourses = $visibleCourses->isNotEmpty() ? $visibleCourses : $publishedCourses;
        $enrolledCourseIds = DB::table('course_enrollments')
            ->where('user_id', $user->id)
            ->pluck('course_id')
            ->mapWithKeys(fn ($courseId): array => [(int) $courseId => true]);

        $courses = [];
        $lessonsCompletedTotal = 0;
        $lessonsTotal = 0;
        $nextLessonPayload = null;

        foreach ($targetCourses as $course) {
            $progress = $this->progressService->getCourseProgress($user, $course);
            $summary = $progress['summary'];

            $lessonsCompletedTotal += (int) $summary['completed_lessons'];
            $lessonsTotal += (int) $summary['total_lessons'];

            $sections = collect($progress['sections'])->map(function (array $section): array {
                $lessons = collect($section['lessons'] ?? []);
                $scored = $lessons->pluck('best_score')->filter(fn ($score): bool => $score !== null);
                $avgScore = $scored->isNotEmpty() ? round((float) $scored->avg(), 1) : null;

                return [
                    'id' => (int) $section['id'],
                    'title' => (string) $section['title'],
                    'status' => (string) $section['status'],
                    'completed' => (int) $section['progress']['completed'],
                    'total' => (int) $section['progress']['total'],
                    'percentage' => $section['progress']['total'] > 0
                        ? (int) round(($section['progress']['completed'] / $section['progress']['total']) * 100)
                        : 0,
                    'average_best_score' => $avgScore,
                ];
            })->values()->all();

            $courseNextLesson = $summary['next_lesson'] ?? null;
            if ($nextLessonPayload === null && is_array($courseNextLesson)) {
                $matchedLesson = collect($progress['sections'])
                    ->flatMap(fn (array $section): Collection => collect($section['lessons'] ?? []))
                    ->firstWhere('id', $courseNextLesson['id']);

                $nextLessonPayload = [
                    'course_slug' => $progress['slug'],
                    'course_title' => $progress['title'],
                    'section_title' => $courseNextLesson['section'],
                    'lesson_id' => (int) $courseNextLesson['id'],
                    'lesson_title' => $courseNextLesson['title'],
                    'lesson_type' => $matchedLesson['type'] ?? 'theory',
                    'xp_reward' => (int) ($matchedLesson['xp_reward'] ?? 0),
                ];
            }

            $courses[] = [
                'id' => (int) $progress['id'],
                'slug' => (string) $progress['slug'],
                'title' => (string) $progress['title'],
                'is_enrolled' => $enrolledCourseIds->has($course->id),
                'completed_sections' => (int) $summary['completed_sections'],
                'total_sections' => (int) $summary['total_sections'],
                'completed_lessons' => (int) $summary['completed_lessons'],
                'total_lessons' => (int) $summary['total_lessons'],
                'percentage' => (int) $summary['percentage'],
                'next_lesson' => $courseNextLesson,
                'sections' => $sections,
            ];
        }

        $overallPercentage = $lessonsTotal > 0
            ? (int) round(($lessonsCompletedTotal / $lessonsTotal) * 100)
            : 0;

        return [
            'courses' => $courses,
            'lessons_completed_total' => $lessonsCompletedTotal,
            'lessons_total' => $lessonsTotal,
            'overall_percentage' => $overallPercentage,
            'next_lesson' => $nextLessonPayload,
        ];
    }

    /**
     * @return list<array{
     *     date: string,
     *     label: string,
     *     xp: int,
     *     lessons_completed: int,
     *     presentations_count: int,
     *     debates_count: int,
     *     completed: bool
     * }>
     */
    private function buildActivitySeries(
        User $user,
        CarbonImmutable $now,
        int $days,
        string $timezone,
    ): array {
        $startDate = $now->subDays($days - 1)->startOfDay();
        $endDate = $now->endOfDay();

        $streaksByDate = UserDailyStreak::query()
            ->where('user_id', $user->id)
            ->whereBetween('date', [$startDate->toDateString(), $now->toDateString()])
            ->get()
            ->keyBy('date');

        $presentationsByDate = PresentationSession::query()
            ->where('user_id', $user->id)
            ->whereBetween('created_at', [$startDate->utc(), $endDate->utc()])
            ->get(['id', 'created_at'])
            ->countBy(fn (PresentationSession $session): string => ($session->created_at ?? $now)
                ->setTimezone($timezone)
                ->toDateString());

        $debatesByDate = DebateSession::query()
            ->where('user_id', $user->id)
            ->where('status', 'completed')
            ->whereBetween('created_at', [$startDate->utc(), $endDate->utc()])
            ->whereHas('turns', function ($query): void {
                $query->where('speaker', 'learner')
                    ->where('status', 'completed')
                    ->whereNotNull('content')
                    ->where('content', '!=', '');
            })
            ->get(['id', 'created_at'])
            ->countBy(fn (DebateSession $session): string => ($session->created_at ?? $now)
                ->setTimezone($timezone)
                ->toDateString());

        $series = [];
        for ($i = $days - 1; $i >= 0; $i--) {
            $cursor = $now->subDays($i);
            $dateStr = $cursor->toDateString();
            $streakRow = $streaksByDate->get($dateStr);

            $xp = (int) ($streakRow?->xp_earned ?? 0);
            $lessons = (int) ($streakRow?->lessons_completed ?? 0);
            $presentations = (int) ($presentationsByDate->get($dateStr) ?? 0);
            $debates = (int) ($debatesByDate->get($dateStr) ?? 0);

            $series[] = [
                'date' => $dateStr,
                'label' => $cursor->format('d/m'),
                'xp' => $xp,
                'lessons_completed' => $lessons,
                'presentations_count' => $presentations,
                'debates_count' => $debates,
                'completed' => $lessons > 0 || $presentations > 0 || $debates > 0,
            ];
        }

        return $series;
    }

    /**
     * @return array{
     *     completed_sessions: int,
     *     raw_average_score: float,
     *     first_session_at: string|null,
     *     first_top_session_at: string|null,
     *     analytics: array<string, mixed>
     * }
     */
    private function buildPresentationAnalytics(User $user, string $timezone): array
    {
        $totalSessions = $user->presentationSessions()->count();

        $completedBaseQuery = $user->presentationSessions()->where('status', 'completed');

        $aggregates = (clone $completedBaseQuery)
            ->selectRaw('COUNT(*) as completed_count')
            ->selectRaw('AVG(overall_score) as avg_score')
            ->selectRaw('AVG(words_per_minute) as avg_wpm')
            ->selectRaw('AVG(fillers_count) as avg_fillers')
            ->selectRaw('AVG(eye_contact_percent) as avg_eye_contact')
            ->selectRaw('AVG(posture_score) as avg_posture')
            ->selectRaw('AVG(COALESCE(slide_coverage_score, 0)) as avg_slide_coverage')
            ->selectRaw('COALESCE(SUM(duration_seconds), 0) as total_duration_seconds')
            ->selectRaw('MIN(created_at) as first_session_at')
            ->selectRaw('MIN(CASE WHEN overall_score >= 80 THEN created_at END) as first_top_session_at')
            ->toBase()
            ->first();

        $completedCount = (int) ($aggregates->completed_count ?? 0);
        $rawAvgScore = (float) ($aggregates->avg_score ?? 0.0);
        $averageScore = $completedCount > 0 ? round($rawAvgScore, 1) : 0.0;
        $practiceMinutes = (int) round(((int) ($aggregates->total_duration_seconds ?? 0)) / 60);

        $latestCompletedList = (clone $completedBaseQuery)
            ->latest('created_at')
            ->take(10)
            ->get([
                'id',
                'title',
                'overall_score',
                'words_per_minute',
                'fillers_count',
                'eye_contact_percent',
                'posture_score',
                'slide_coverage_score',
                'improvements',
                'created_at',
            ]);

        $latestCompleted = $latestCompletedList->first();
        $previousCompleted = $latestCompletedList->get(1);

        $scoreDelta = ($latestCompleted && $previousCompleted && $latestCompleted->overall_score !== null && $previousCompleted->overall_score !== null)
            ? round((float) ($latestCompleted->overall_score - $previousCompleted->overall_score), 1)
            : null;

        $avgWpm = $completedCount > 0 ? round((float) ($aggregates->avg_wpm ?? 0), 1) : 0.0;
        $avgFillers = $completedCount > 0 ? round((float) ($aggregates->avg_fillers ?? 0), 1) : 0.0;

        $averageRadar = $completedCount > 0
            ? $this->toRadarScores(
                eyeContact: (float) ($aggregates->avg_eye_contact ?? 0),
                posture: (float) ($aggregates->avg_posture ?? 0),
                slideCoverage: (float) ($aggregates->avg_slide_coverage ?? 0),
                wpm: $avgWpm,
                fillers: $avgFillers,
            )
            : $this->emptyRadarScores();

        $latestRadar = $latestCompleted
            ? $this->toRadarScores(
                eyeContact: (float) $latestCompleted->eye_contact_percent,
                posture: (float) $latestCompleted->posture_score,
                slideCoverage: (float) ($latestCompleted->slide_coverage_score ?? 0),
                wpm: (float) ($latestCompleted->words_per_minute ?? 0),
                fillers: (float) ($latestCompleted->fillers_count ?? 0),
            )
            : $this->emptyRadarScores();

        $trend = $latestCompletedList
            ->reverse()
            ->values()
            ->map(function (PresentationSession $session) use ($timezone): array {
                $localTime = ($session->created_at ?? now())->setTimezone($timezone);

                return [
                    'id' => $session->id,
                    'title' => $session->title ?: 'Bài thuyết trình',
                    'date_label' => $localTime->format('d/m'),
                    'created_at' => $session->created_at?->toIso8601String(),
                    'overall_score' => (int) ($session->overall_score ?? 0),
                    'words_per_minute' => (int) ($session->words_per_minute ?? 0),
                    'fillers_count' => (int) ($session->fillers_count ?? 0),
                    'eye_contact_percent' => (int) $session->eye_contact_percent,
                    'posture_score' => (int) $session->posture_score,
                ];
            })->all();

        $recentSessions = $user->presentationSessions()
            ->latest('created_at')
            ->take(5)
            ->get(['id', 'title', 'status', 'overall_score', 'duration_seconds', 'words_per_minute', 'created_at'])
            ->map(fn (PresentationSession $session): array => [
                'id' => $session->id,
                'title' => $session->title ?: 'Bài thuyết trình chưa đặt tên',
                'status' => $session->status,
                'overall_score' => $session->overall_score,
                'duration_seconds' => (int) $session->duration_seconds,
                'words_per_minute' => $session->words_per_minute,
                'created_at' => $session->created_at?->toIso8601String(),
            ])->values()->all();

        $topImprovementTip = null;
        if ($latestCompleted && is_array($latestCompleted->improvements)) {
            $firstTip = collect($latestCompleted->improvements)
                ->first(fn ($item): bool => is_string($item) && trim($item) !== '');
            $topImprovementTip = is_string($firstTip) ? trim($firstTip) : null;
        }

        return [
            'completed_sessions' => $completedCount,
            'raw_average_score' => $rawAvgScore,
            'first_session_at' => is_string($aggregates->first_session_at ?? null)
                ? $aggregates->first_session_at
                : null,
            'first_top_session_at' => is_string($aggregates->first_top_session_at ?? null)
                ? $aggregates->first_top_session_at
                : null,
            'analytics' => [
                'total_sessions' => $totalSessions,
                'completed_sessions' => $completedCount,
                'practice_duration_minutes' => $practiceMinutes,
                'average_score' => $averageScore,
                'latest_score' => $latestCompleted?->overall_score,
                'score_delta' => $scoreDelta,
                'avg_wpm' => $avgWpm,
                'avg_fillers' => $avgFillers,
                'latest_wpm' => $latestCompleted?->words_per_minute,
                'latest_fillers' => $latestCompleted?->fillers_count,
                'radar' => [
                    'average' => $averageRadar,
                    'latest' => $latestRadar,
                ],
                'trend' => $trend,
                'recent_sessions' => $recentSessions,
                'top_improvement_tip' => $topImprovementTip,
            ],
        ];
    }

    /**
     * @return array{
     *     eye_contact: float,
     *     posture: float,
     *     slide_coverage: float,
     *     speech_pace_score: float,
     *     fluency_score: float
     * }
     */
    private function toRadarScores(
        float $eyeContact,
        float $posture,
        float $slideCoverage,
        float $wpm,
        float $fillers,
    ): array {
        if ($wpm <= 0) {
            $paceScore = 0.0;
        } elseif ($wpm >= 115 && $wpm <= 135) {
            $paceScore = 95.0;
        } else {
            $paceScore = max(30.0, min(90.0, round(100.0 - abs($wpm - 125.0) * 1.5, 1)));
        }

        $fluencyScore = max(20.0, min(100.0, round(100.0 - $fillers * 8.0, 1)));

        return [
            'eye_contact' => $this->clampPercentage($eyeContact),
            'posture' => $this->clampPercentage($posture),
            'slide_coverage' => $this->clampPercentage($slideCoverage),
            'speech_pace_score' => $paceScore,
            'fluency_score' => $fluencyScore,
        ];
    }

    /**
     * @return array{
     *     eye_contact: float,
     *     posture: float,
     *     slide_coverage: float,
     *     speech_pace_score: float,
     *     fluency_score: float
     * }
     */
    private function emptyRadarScores(): array
    {
        return [
            'eye_contact' => 0.0,
            'posture' => 0.0,
            'slide_coverage' => 0.0,
            'speech_pace_score' => 0.0,
            'fluency_score' => 0.0,
        ];
    }

    private function clampPercentage(float $value): float
    {
        return max(0.0, min(100.0, round($value, 1)));
    }
}
