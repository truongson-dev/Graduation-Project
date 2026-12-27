<?php

namespace App\Services\Ai;

use App\Models\PresentationSession;
use App\Models\User;
use App\Models\UserLessonProgress;

class LearnerContextBuilder
{
    /**
     * Build a compact, authoritative summary of the authenticated learner.
     *
     * Only data belonging to the given user is ever included.
     */
    public function build(User $user): string
    {
        $lines = ['- Tên người học: '.trim((string) ($user->name ?: 'Học viên'))];

        $gamification = $user->gamification()->first();
        if ($gamification !== null) {
            $lines[] = sprintf(
                '- Chuỗi ngày học hiện tại: %d ngày; tổng XP: %d; năng lượng còn lại: %d',
                (int) $gamification->current_streak,
                (int) $gamification->total_xp,
                (int) $gamification->lives_count,
            );
        }

        $lastProgress = UserLessonProgress::query()
            ->where('user_id', $user->getKey())
            ->whereNotNull('completed_at')
            ->with(['lesson.section.course'])
            ->orderByDesc('completed_at')
            ->first();

        if ($lastProgress?->lesson !== null) {
            $lesson = $lastProgress->lesson;
            $course = $lesson->section?->course;
            $lines[] = sprintf(
                '- Bài học hoàn thành gần nhất: %s (khóa %s)',
                $lesson->title,
                $course?->title ?? 'chưa rõ',
            );
        }

        $latestPresentation = PresentationSession::query()
            ->where('user_id', $user->getKey())
            ->where('status', 'completed')
            ->whereNotNull('overall_score')
            ->latest('created_at')
            ->first(['id', 'title', 'overall_score', 'words_per_minute', 'fillers_count', 'created_at']);

        if ($latestPresentation !== null) {
            $lines[] = sprintf(
                '- Phiên thuyết trình gần nhất: %s đạt %d/100 (tốc độ %d từ/phút, %d từ đệm)',
                $latestPresentation->title ?: 'Bài thuyết trình',
                (int) $latestPresentation->overall_score,
                (int) ($latestPresentation->words_per_minute ?? 0),
                (int) ($latestPresentation->fillers_count ?? 0),
            );
        }

        return implode("\n", $lines);
    }
}
