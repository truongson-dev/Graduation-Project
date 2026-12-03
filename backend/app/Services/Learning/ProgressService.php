<?php

namespace App\Services\Learning;

use App\Enums\LessonProgressStatus;
use App\Models\LearningPath;
use App\Models\Lesson;
use App\Models\Section;
use App\Models\User;
use App\Models\UserGamification;
use App\Models\UserLessonProgress;
use Illuminate\Support\Facades\DB;

class ProgressService
{
    /**
     * Initialize gamification and unlock the first lesson for the user if not yet initialized.
     */
    public function initializeForUser(User $user, LearningPath $path): void
    {
        UserGamification::firstOrCreate(
            ['user_id' => $user->id],
            [
                'total_xp' => 0,
                'current_streak' => 0,
                'longest_streak' => 0,
                'lives_count' => 5,
                'tournament_tier' => 'Đồng',
            ]
        );

        $sections = $path->sections()
            ->reorder()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->with(['lessons' => fn ($query) => $query->reorder()->orderBy('sort_order')->orderBy('id')])
            ->get();

        foreach ($sections as $section) {
            $firstLesson = $section->lessons->first();
            if ($firstLesson) {
                UserLessonProgress::firstOrCreate(
                    [
                        'user_id' => $user->id,
                        'lesson_id' => $firstLesson->id,
                    ],
                    [
                        'status' => LessonProgressStatus::Unlocked,
                    ]
                );
                break;
            }
        }
    }

    /**
     * Calculate comprehensive learning path progress and sections state.
     *
     * @return array{
     *     id: int,
     *     title: string,
     *     slug: string,
     *     description: string|null,
     *     sections: list<array{
     *         id: int,
     *         title: string,
     *         subtitle: string|null,
     *         icon: string,
     *         sort_order: int,
     *         lessons_count: int,
     *         status: string,
     *         progress: array{completed: int, total: int}
     *     }>,
     *     summary: array{
     *         completed_sections: int,
     *         total_sections: int,
     *         completed_lessons: int,
     *         total_lessons: int,
     *         percentage: int,
     *         next_lesson: array{id: int, title: string, section: string}|null
     *     }
     * }
     *
     * @scramble-return array{
     *     id: int,
     *     title: string,
     *     slug: string,
     *     description: string|null,
     *     sections: list<array{
     *         id: int,
     *         title: string,
     *         subtitle: string|null,
     *         icon: string,
     *         sort_order: int,
     *         lessons_count: int,
     *         status: string,
     *         progress: array{completed: int, total: int}
     *     }>,
     *     summary: array{
     *         completed_sections: int,
     *         total_sections: int,
     *         completed_lessons: int,
     *         total_lessons: int,
     *         percentage: int,
     *         next_lesson: array{id: int, title: string, section: string}|null
     *     }
     * }
     */
    public function getPathProgress(User $user, LearningPath $path): array
    {
        $this->initializeForUser($user, $path);

        $sections = $path->sections()
            ->with(['lessons' => fn ($query) => $query->reorder()->orderBy('sort_order')->orderBy('id')])
            ->reorder()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();
        $userProgress = UserLessonProgress::where('user_id', $user->id)
            ->whereIn('lesson_id', $sections->flatMap->lessons->pluck('id'))
            ->get()
            ->keyBy('lesson_id');

        $sectionResults = [];
        $totalLessons = 0;
        $completedLessons = 0;
        $completedSections = 0;
        $foundCurrent = false;
        $nextLesson = null;

        foreach ($sections as $index => $section) {
            $secLessons = $section->lessons;
            $secTotal = $secLessons->count();
            $secPassed = 0;

            foreach ($secLessons as $lesson) {
                $totalLessons++;
                $progress = $userProgress->get($lesson->id);
                $isPassed = $progress && $progress->status === LessonProgressStatus::Passed;

                if ($isPassed) {
                    $secPassed++;
                    $completedLessons++;
                } elseif (! $nextLesson && $progress && $progress->status !== LessonProgressStatus::Locked) {
                    $nextLesson = [
                        'id' => $lesson->id,
                        'title' => $lesson->title,
                        'section' => $section->title,
                    ];
                }
            }

            // Derive section status
            if ($secTotal > 0 && $secPassed === $secTotal) {
                $status = 'complete';
                $completedSections++;
            } elseif (! $foundCurrent) {
                $status = 'current';
                $foundCurrent = true;
            } else {
                $status = 'locked';
            }

            $sectionResults[] = [
                'id' => $section->id,
                'title' => $section->title,
                'subtitle' => $section->subtitle,
                'icon' => $section->icon,
                'sort_order' => $section->sort_order,
                'lessons_count' => $secTotal,
                'status' => $status,
                'progress' => [
                    'completed' => $secPassed,
                    'total' => $secTotal,
                ],
            ];
        }

        $percentage = $totalLessons > 0 ? (int) round(($completedLessons / $totalLessons) * 100) : 0;

        return [
            'id' => $path->id,
            'title' => $path->title,
            'slug' => $path->slug,
            'description' => $path->description,
            'sections' => $sectionResults,
            'summary' => [
                'completed_sections' => $completedSections,
                'total_sections' => $sections->count(),
                'completed_lessons' => $completedLessons,
                'total_lessons' => $totalLessons,
                'percentage' => $percentage,
                'next_lesson' => $nextLesson,
            ],
        ];
    }

    /**
     * Unlock the next lesson linearly after the given lesson is passed.
     */
    public function unlockNext(User $user, Lesson $completedLesson): ?Lesson
    {
        $completedLesson->loadMissing('section');

        // 1. Try to find the next lesson in the same section
        $nextLesson = Lesson::where('section_id', $completedLesson->section_id)
            ->where(function ($query) use ($completedLesson): void {
                $query->where('sort_order', '>', $completedLesson->sort_order)
                    ->orWhere(function ($tieQuery) use ($completedLesson): void {
                        $tieQuery->where('sort_order', $completedLesson->sort_order)
                            ->where('id', '>', $completedLesson->id);
                    });
            })
            ->orderBy('sort_order')
            ->orderBy('id')
            ->first();

        // 2. If no more lessons in current section, iterate over subsequent sections (skipping empty ones)
        if (! $nextLesson && $completedLesson->section) {
            $currentSection = $completedLesson->section;
            $nextSections = Section::where('learning_path_id', $currentSection->learning_path_id)
                ->where(function ($query) use ($currentSection): void {
                    $query->where('sort_order', '>', $currentSection->sort_order)
                        ->orWhere(function ($tieQuery) use ($currentSection): void {
                            $tieQuery->where('sort_order', $currentSection->sort_order)
                                ->where('id', '>', $currentSection->id);
                        });
                })
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get();

            foreach ($nextSections as $nextSection) {
                $nextLesson = Lesson::where('section_id', $nextSection->id)
                    ->orderBy('sort_order')
                    ->orderBy('id')
                    ->first();

                if ($nextLesson) {
                    break;
                }
            }
        }

        if ($nextLesson) {
            DB::transaction(function () use ($user, $nextLesson): void {
                $nextProgress = UserLessonProgress::firstOrCreate(
                    [
                        'user_id' => $user->id,
                        'lesson_id' => $nextLesson->id,
                    ],
                    [
                        'status' => LessonProgressStatus::Unlocked,
                    ]
                );

                $lockedProgress = UserLessonProgress::where('id', $nextProgress->id)
                    ->lockForUpdate()
                    ->first();

                if ($lockedProgress && $lockedProgress->status === LessonProgressStatus::Locked) {
                    $lockedProgress->update(['status' => LessonProgressStatus::Unlocked]);
                }
            });
        }

        return $nextLesson;
    }
}
