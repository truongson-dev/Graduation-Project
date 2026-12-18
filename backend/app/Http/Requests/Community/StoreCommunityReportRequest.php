<?php

namespace App\Http\Requests\Community;

use App\Enums\CommunityReportReason;
use App\Support\CommunityTextHelper;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCommunityReportRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Normalize Unicode whitespace before validation.
     */
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('details'))) {
            $this->merge(['details' => CommunityTextHelper::trimUnicode($this->input('details'))]);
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
            'reason' => ['required', 'string', Rule::enum(CommunityReportReason::class)],
            'details' => ['nullable', 'string', 'max:500'],
        ];
    }
}
