<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class AdminDebateSessionIndexRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasRole('admin') === true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'status' => ['nullable', 'string', Rule::in(['preparing', 'in_progress', 'judging', 'completed', 'failed', 'cancelled'])],
            'language' => ['nullable', 'string', Rule::in(['vi', 'en'])],
            'side' => ['nullable', 'string', Rule::in(['pro', 'con'])],
            'score_band' => ['nullable', 'string', Rule::in(['needs_foundation', 'developing', 'good', 'strong', 'excellent'])],
            'topic_id' => ['nullable', 'integer', 'min:1'],
            'search' => ['nullable', 'string', 'max:100'],
            'min_score' => ['nullable', 'integer', 'min:0', 'max:100'],
            'max_score' => ['nullable', 'integer', 'min:0', 'max:100'],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date'],
            'days' => ['nullable', 'integer', Rule::in([7, 14, 30])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
            'page' => ['nullable', 'integer', 'min:1'],
        ];
    }
}
