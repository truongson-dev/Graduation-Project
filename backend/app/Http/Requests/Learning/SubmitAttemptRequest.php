<?php

namespace App\Http\Requests\Learning;

use App\Enums\LessonType;
use App\Models\Lesson;
use Illuminate\Foundation\Http\FormRequest;

class SubmitAttemptRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $lessonId = $this->route('id');
        $lesson = $lessonId
            ? Lesson::whereHas('section.learningPath', fn ($query) => $query->published())->find($lessonId)
            : null;

        if ($lesson) {
            return match ($lesson->type) {
                LessonType::Quiz => [
                    'answers' => ['required', 'array'],
                    'answers.*' => ['nullable', 'integer', 'min:0'],
                ],
                LessonType::Writing => [
                    'content' => ['required', 'string', 'min:20', 'max:10000'],
                ],
                LessonType::Theory,
                LessonType::Video,
                LessonType::Postcard,
                LessonType::Document => [
                    'completed' => ['nullable', 'boolean'],
                ],
            };
        }

        return [
            'answers' => ['nullable', 'array'],
            'content' => ['nullable', 'string'],
            'completed' => ['nullable', 'boolean'],
        ];
    }

    /**
     * Get custom messages for validator errors.
     *
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'answers.required' => 'Vui lòng chọn câu trả lời cho các câu hỏi.',
            'content.required' => 'Nội dung bài viết không được để trống.',
            'content.min' => 'Bài viết quá ngắn. Vui lòng viết ít nhất 20 ký tự.',
            'content.max' => 'Bài viết không được vượt quá 10,000 ký tự.',
        ];
    }
}
