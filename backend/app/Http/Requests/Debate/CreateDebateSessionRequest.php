<?php

namespace App\Http\Requests\Debate;

use App\Support\CommunityTextHelper;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class CreateDebateSessionRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * Normalize Unicode whitespace before validation.
     */
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('topic_text'))) {
            $trimmed = CommunityTextHelper::trimUnicode($this->input('topic_text'));
            $this->merge(['topic_text' => $trimmed !== '' ? $trimmed : null]);
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'topic_id' => ['nullable', 'integer', 'min:1'],
            'topic_text' => ['nullable', 'string'],
            'language' => ['required', 'string', Rule::in(['vi', 'en'])],
            'side' => ['required', 'string', Rule::in(['pro', 'con'])],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $topicId = $this->input('topic_id');
                $topicText = $this->input('topic_text');
                $hasTopicId = $topicId !== null && $topicId !== '';
                $hasTopicText = is_string($topicText) && $topicText !== '';

                if ($hasTopicId === $hasTopicText) {
                    $validator->errors()->add(
                        'topic_id',
                        'Vui lòng chọn một chủ đề có sẵn hoặc nhập chủ đề tự nhập (không đồng thời cả hai).'
                    );
                }
            },
        ];
    }
}
