<?php

namespace App\Http\Controllers\Api\V1\Learning;

use App\Enums\LessonProgressStatus;
use App\Enums\LessonType;
use App\Http\Controllers\Controller;
use App\Models\Lesson;
use App\Models\UserLessonProgress;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class LessonController extends Controller
{
    /**
     * Show lesson detail for learning. Correct answers are hidden for quiz lessons.
     */
    public function show(Request $request, int $id): JsonResponse
    {
        $lesson = Lesson::whereHas('section.course', fn ($query) => $query->published())
            ->with('section')
            ->findOrFail($id);
        $user = $request->user();

        $progress = UserLessonProgress::where('user_id', $user->id)
            ->where('lesson_id', $lesson->id)
            ->first();

        if (! $progress || $progress->status === LessonProgressStatus::Locked) {
            abort(403, 'Bài học này đang bị khóa. Bạn cần hoàn thành các bài học trước.');
        }

        $content = $lesson->content_json ?? [];

        if (isset($content['url']) && is_string($content['url'])) {
            $content['url'] = $this->resolvePublicMediaUrl($content['url']);
        }

        if ($progress->status !== LessonProgressStatus::Passed) {
            unset($content['sample_answer']);
        }

        // For quiz lessons, sanitize to hide correct answers
        if ($lesson->type === LessonType::Quiz && is_array($content['questions'] ?? null)) {
            $sanitizedQuestions = array_map(function (mixed $q): array {
                $qArray = is_array($q) ? $q : [];

                return [
                    'text' => $qArray['text'] ?? '',
                    'options' => $qArray['options'] ?? [],
                ];
            }, $content['questions']);

            $content['questions'] = $sanitizedQuestions;
        }

        return response()->json([
            'data' => [
                'id' => $lesson->id,
                'title' => $lesson->title,
                'type' => $lesson->type->value,
                'pass_threshold' => $lesson->pass_threshold,
                'xp_reward' => $lesson->xp_reward,
                'section' => [
                    'id' => $lesson->section?->id,
                    'title' => $lesson->section?->title,
                ],
                'status' => $progress->status->value,
                'best_score' => $progress->best_score,
                'content' => $content,
            ],
        ]);
    }

    /**
     * Resolve relative public-disk storage URLs against the backend storage base URL.
     */
    private function resolvePublicMediaUrl(string $url): string
    {
        $trimmed = trim($url);
        $publicBase = rtrim((string) config('filesystems.disks.public.url'), '/');

        if (str_starts_with($trimmed, '/storage/')) {
            return $publicBase.'/'.ltrim(substr($trimmed, strlen('/storage/')), '/');
        }

        if (str_starts_with($trimmed, '/videos/')) {
            return $publicBase.'/'.ltrim($trimmed, '/');
        }

        return $trimmed;
    }
}
