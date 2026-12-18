<?php

namespace App\Http\Requests\Admin;

use App\Support\CommunityTextHelper;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ResolveCommunityReportRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return $this->user()?->hasRole('admin') === true;
    }

    /**
     * Normalize Unicode whitespace before validation.
     */
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('note'))) {
            $this->merge(['note' => CommunityTextHelper::trimUnicode($this->input('note'))]);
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
            'decision' => ['required', 'string', Rule::in(['dismiss', 'hide', 'remove'])],
            'note' => ['nullable', 'string', 'max:500'],
        ];
    }
}
