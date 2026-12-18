<?php

namespace App\Http\Requests\Admin;

use App\Enums\LessonType;
use App\Services\Admin\AdminCurriculumService;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\Validation\Validator;

class UpdateLessonRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasAnyRole(['admin', 'moderator']) === true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'section_id' => ['sometimes', 'required', 'integer', 'exists:sections,id'],
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'type' => ['sometimes', 'required', Rule::enum(LessonType::class)],
            'sort_order' => ['sometimes', 'required', 'integer', 'min:0'],
            'pass_threshold' => ['sometimes', 'required', 'integer', 'min:0', 'max:100'],
            'xp_reward' => ['sometimes', 'required', 'integer', 'min:0'],
            'content_json' => ['sometimes', 'required', 'array'],
            'content_json.questions' => ['required_if:type,quiz', 'array', 'list', 'min:1'],
            'content_json.questions.*.text' => ['required_if:type,quiz', 'string'],
            'content_json.questions.*.options' => ['required_if:type,quiz', 'array', 'list', 'min:2'],
            'content_json.questions.*.correct' => ['required_if:type,quiz', 'integer', 'min:0'],
            'content_json.markdown' => ['required_if:type,theory', 'string'],
            'content_json.prompt' => ['required_if:type,writing', 'string'],
            'content_json.url' => ['required_if:type,video,postcard,document', 'string', 'max:2048'],
            'content_json.review_game' => ['nullable', 'array'],
            'content_json.review_game.*.type' => ['required_with:content_json.review_game', 'in:choice,true_false,fill_blank,arrange,match'],
            'content_json.review_game.*.question' => ['required_with:content_json.review_game', 'string'],
            'content_json.exercise_enabled' => ['nullable', 'boolean'],
            'content_json.exercise_pass_threshold' => ['nullable', 'integer', 'min:0', 'max:100'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $lesson = $this->route('lesson');
            $type = $this->input('type', $lesson?->type);
            $content = $this->input('content_json');

            if ($content !== null && $type) {
                try {
                    app(AdminCurriculumService::class)->validateContent($type, $content);
                } catch (ValidationException $e) {
                    foreach ($e->errors() as $key => $messages) {
                        foreach ($messages as $message) {
                            $validator->errors()->add($key, $message);
                        }
                    }
                }
            }
        });
    }
}
