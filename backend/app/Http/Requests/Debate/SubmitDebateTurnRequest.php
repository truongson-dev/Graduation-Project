<?php

namespace App\Http\Requests\Debate;

use App\Support\CommunityTextHelper;
use Illuminate\Foundation\Http\FormRequest;

class SubmitDebateTurnRequest extends FormRequest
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
        if (is_string($this->input('content'))) {
            $trimmed = CommunityTextHelper::trimUnicode($this->input('content'));
            $this->merge(['content' => $trimmed !== '' ? $trimmed : null]);
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $maxInput = max(100, (int) config('debate.limits.max_input_chars', 2000));

        return [
            'content' => ['required', 'string', 'max:'.$maxInput],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'content.required' => 'Vui lòng nhập nội dung lượt của bạn.',
            'content.max' => 'Nội dung lượt tối đa :max ký tự.',
        ];
    }
}
