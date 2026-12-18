<?php

namespace App\Services\Admin;

use App\Enums\LessonType;
use App\Models\Course;
use App\Models\Lesson;
use App\Models\Section;
use App\Models\UserLessonAttempt;
use App\Models\UserLessonProgress;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AdminCurriculumService
{
    /**
     * Create a new course.
     *
     * @param  array<string, mixed>  $data
     */
    public function createCourse(array $data): Course
    {
        $title = (string) ($data['title'] ?? '');
        $slug = ! empty($data['slug']) ? Str::slug($data['slug']) : Str::slug($title);

        $sortOrder = $data['sort_order'] ?? ((int) Course::max('sort_order') + 1);

        return Course::create([
            'title' => $title,
            'slug' => $slug,
            'subtitle' => $data['subtitle'] ?? null,
            'description' => $data['description'] ?? null,
            'icon' => $data['icon'] ?? 'chat_bubble',
            'sort_order' => $sortOrder,
            'is_active' => $data['is_active'] ?? true,
            'status' => $data['status'] ?? 'published',
            'cover_image_url' => $data['cover_image_url'] ?? null,
            'audience' => $data['audience'] ?? null,
            'level' => $data['level'] ?? null,
            'duration' => $data['duration'] ?? null,
            'objectives' => $data['objectives'] ?? null,
        ]);
    }

    /**
     * Update an existing course.
     *
     * @param  array<string, mixed>  $data
     */
    public function updateCourse(Course $course, array $data): Course
    {
        if (isset($data['slug'])) {
            $data['slug'] = Str::slug($data['slug']);
        }

        $course->update($data);

        return $course->fresh(['sections.lessons']);
    }

    /**
     * Delete a course with cascade protection.
     */
    public function deleteCourse(Course $course): void
    {
        $sectionIds = $course->sections()->pluck('id');
        $lessonIds = Lesson::whereIn('section_id', $sectionIds)->pluck('id');

        $hasProgress = UserLessonProgress::whereIn('lesson_id', $lessonIds)->exists();
        $hasAttempts = UserLessonAttempt::whereIn('lesson_id', $lessonIds)->exists();

        if ($hasProgress || $hasAttempts) {
            abort(422, 'Không thể xóa vì đã có học viên làm bài.');
        }

        $course->delete();
    }

    /**
     * Create a new section under a course.
     *
     * @param  array<string, mixed>  $data
     */
    public function createSection(Course $course, array $data): Section
    {
        $sortOrder = $data['sort_order'] ?? ((int) $course->sections()->max('sort_order') + 1);

        return $course->sections()->create([
            'title' => $data['title'],
            'subtitle' => $data['subtitle'] ?? null,
            'icon' => $data['icon'] ?? 'school',
            'sort_order' => $sortOrder,
        ]);
    }

    /**
     * Update an existing section.
     *
     * @param  array<string, mixed>  $data
     */
    public function updateSection(Section $section, array $data): Section
    {
        $section->update($data);

        return $section->fresh(['lessons']);
    }

    /**
     * Delete a section with cascade protection.
     */
    public function deleteSection(Section $section): void
    {
        $lessonIds = $section->lessons()->pluck('id');

        $hasProgress = UserLessonProgress::whereIn('lesson_id', $lessonIds)->exists();
        $hasAttempts = UserLessonAttempt::whereIn('lesson_id', $lessonIds)->exists();

        if ($hasProgress || $hasAttempts) {
            abort(422, 'Không thể xóa vì đã có học viên làm bài.');
        }

        $section->delete();
    }

    /**
     * Validate content_json according to lesson type.
     *
     * @param  array<string, mixed>  $contentJson
     *
     * @throws ValidationException
     */
    public function validateContent(string|LessonType $type, array $contentJson): void
    {
        $typeStr = $type instanceof LessonType ? $type->value : (string) $type;

        if ($typeStr === LessonType::Quiz->value) {
            $questions = $contentJson['questions'] ?? null;
            if (! is_array($questions) || count($questions) === 0) {
                throw ValidationException::withMessages([
                    'content_json.questions' => ['Bài học trắc nghiệm phải có ít nhất một câu hỏi.'],
                ]);
            }

            foreach ($questions as $index => $q) {
                if (! isset($q['text']) || ! is_string($q['text']) || trim($q['text']) === '') {
                    throw ValidationException::withMessages([
                        "content_json.questions.{$index}.text" => ['Nội dung câu hỏi là bắt buộc.'],
                    ]);
                }

                if (! isset($q['options']) || ! is_array($q['options']) || count($q['options']) < 2) {
                    throw ValidationException::withMessages([
                        "content_json.questions.{$index}.options" => ['Mỗi câu hỏi phải có ít nhất 2 đáp án lựa chọn.'],
                    ]);
                }

                if (! isset($q['correct']) || ! is_int($q['correct']) || $q['correct'] < 0 || $q['correct'] >= count($q['options'])) {
                    throw ValidationException::withMessages([
                        "content_json.questions.{$index}.correct" => ['Vui lòng chỉ định chỉ số đáp án đúng hợp lệ (từ 0 đến '.(count($q['options']) - 1).').'],
                    ]);
                }
            }
        } elseif ($typeStr === LessonType::Theory->value) {
            if (! isset($contentJson['markdown']) || ! is_string($contentJson['markdown']) || trim($contentJson['markdown']) === '') {
                throw ValidationException::withMessages([
                    'content_json.markdown' => ['Nội dung lý thuyết dạng markdown là bắt buộc.'],
                ]);
            }
        } elseif ($typeStr === LessonType::Writing->value) {
            if (! isset($contentJson['prompt']) || ! is_string($contentJson['prompt']) || trim($contentJson['prompt']) === '') {
                throw ValidationException::withMessages([
                    'content_json.prompt' => ['Đề bài thực hành viết (prompt) là bắt buộc.'],
                ]);
            }
        } elseif (in_array($typeStr, [LessonType::Video->value, LessonType::Postcard->value, LessonType::Document->value], true)) {
            if (! isset($contentJson['url']) || ! is_string($contentJson['url']) || trim($contentJson['url']) === '') {
                throw ValidationException::withMessages([
                    'content_json.url' => ['Tài nguyên bài học cần có đường dẫn URL.'],
                ]);
            }
        }

        if (array_key_exists('review_game', $contentJson) && $contentJson['review_game'] !== null) {
            $this->validateExerciseQuestions($contentJson['review_game']);
        }
    }

    /**
     * Validate post-lesson exercise questions for any lesson type.
     *
     * @throws ValidationException
     */
    private function validateExerciseQuestions(mixed $questions): void
    {
        if (! is_array($questions)) {
            throw ValidationException::withMessages([
                'content_json.review_game' => ['Danh sách câu hỏi bài tập không hợp lệ.'],
            ]);
        }

        foreach (array_values($questions) as $index => $question) {
            $prefix = "content_json.review_game.{$index}";

            if (! is_array($question)) {
                throw ValidationException::withMessages([
                    $prefix => ['Câu hỏi bài tập không hợp lệ.'],
                ]);
            }

            $type = $question['type'] ?? 'choice';
            if (! in_array($type, ['choice', 'true_false', 'fill_blank', 'arrange', 'match'], true)) {
                throw ValidationException::withMessages([
                    "{$prefix}.type" => ['Loại câu hỏi bài tập không hợp lệ.'],
                ]);
            }

            if (! isset($question['question']) || ! is_string($question['question']) || trim($question['question']) === '') {
                throw ValidationException::withMessages([
                    "{$prefix}.question" => ['Nội dung câu hỏi bài tập là bắt buộc.'],
                ]);
            }

            if ($type === 'choice') {
                $options = $question['options'] ?? null;
                if (! is_array($options) || count($options) < 2) {
                    throw ValidationException::withMessages([
                        "{$prefix}.options" => ['Mỗi câu hỏi bài tập phải có ít nhất 2 đáp án lựa chọn.'],
                    ]);
                }
                if (! isset($question['correct']) || ! is_int($question['correct']) || $question['correct'] < 0 || $question['correct'] >= count($options)) {
                    throw ValidationException::withMessages([
                        "{$prefix}.correct" => ['Vui lòng chỉ định chỉ số đáp án đúng hợp lệ.'],
                    ]);
                }
            }

            if ($type === 'true_false' && (! array_key_exists('correct', $question) || ! is_bool($question['correct']))) {
                throw ValidationException::withMessages([
                    "{$prefix}.correct" => ['Đáp án đúng/sai của câu hỏi là bắt buộc.'],
                ]);
            }

            if ($type === 'fill_blank' && (! isset($question['answer']) || ! is_string($question['answer']) || trim($question['answer']) === '')) {
                throw ValidationException::withMessages([
                    "{$prefix}.answer" => ['Đáp án điền từ là bắt buộc.'],
                ]);
            }

            if ($type === 'arrange') {
                $items = $question['items'] ?? null;
                $order = $question['correct_order'] ?? null;
                if (! is_array($items) || count($items) < 2 || ! is_array($order) || count($order) !== count($items)) {
                    throw ValidationException::withMessages([
                        "{$prefix}.correct_order" => ['Câu hỏi sắp xếp cần ít nhất 2 mục và thứ tự đúng tương ứng.'],
                    ]);
                }
            }

            if ($type === 'match') {
                $pairs = $question['pairs'] ?? null;
                if (! is_array($pairs) || count($pairs) < 2) {
                    throw ValidationException::withMessages([
                        "{$prefix}.pairs" => ['Câu hỏi nối cặp cần ít nhất 2 cặp.'],
                    ]);
                }
                foreach ($pairs as $pairIndex => $pair) {
                    if (! is_array($pair) || ! is_string($pair['left'] ?? null) || ! is_string($pair['right'] ?? null) || trim($pair['left']) === '' || trim($pair['right']) === '') {
                        throw ValidationException::withMessages([
                            "{$prefix}.pairs.{$pairIndex}" => ['Mỗi cặp nối cần có nội dung hai vế.'],
                        ]);
                    }
                }
            }
        }
    }

    /**
     * Create a new lesson under a section.
     *
     * @param  array<string, mixed>  $data
     */
    public function createLesson(Section $section, array $data): Lesson
    {
        $type = $data['type'] instanceof LessonType ? $data['type'] : LessonType::from($data['type']);
        $contentJson = $data['content_json'] ?? [];

        $this->validateContent($type, $contentJson);

        $sortOrder = $data['sort_order'] ?? ((int) $section->lessons()->max('sort_order') + 1);

        return $section->lessons()->create([
            'title' => $data['title'],
            'type' => $type,
            'sort_order' => $sortOrder,
            'content_json' => $contentJson,
            'pass_threshold' => $data['pass_threshold'] ?? 70,
            'xp_reward' => $data['xp_reward'] ?? 15,
        ]);
    }

    /**
     * Update an existing lesson.
     *
     * @param  array<string, mixed>  $data
     */
    public function updateLesson(Lesson $lesson, array $data): Lesson
    {
        $type = isset($data['type'])
            ? ($data['type'] instanceof LessonType ? $data['type'] : LessonType::from($data['type']))
            : $lesson->type;

        $contentJson = array_key_exists('content_json', $data) ? $data['content_json'] : $lesson->content_json;

        if (array_key_exists('content_json', $data) || isset($data['type'])) {
            $this->validateContent($type, $contentJson ?? []);
        }

        $lesson->update($data);

        return $lesson->fresh(['section.course']);
    }

    /**
     * Delete a lesson with cascade protection.
     */
    public function deleteLesson(Lesson $lesson): void
    {
        if ($lesson->progress()->exists() || $lesson->attempts()->exists()) {
            abort(422, 'Không thể xóa vì đã có học viên làm bài.');
        }

        $lesson->delete();
    }

    /**
     * Reorder lessons within a transaction.
     *
     * @param  array<int, array{id: int, sort_order: int, section_id?: int}>  $orders
     */
    public function reorderLessons(array $orders): void
    {
        DB::transaction(function () use ($orders): void {
            foreach ($orders as $order) {
                $payload = ['sort_order' => $order['sort_order']];
                if (isset($order['section_id'])) {
                    $payload['section_id'] = $order['section_id'];
                }
                Lesson::where('id', $order['id'])->update($payload);
            }
        });
    }
}
