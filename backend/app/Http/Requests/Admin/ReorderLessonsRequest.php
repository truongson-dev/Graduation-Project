<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class ReorderLessonsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasAnyRole(['admin', 'instructor']) === true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'orders' => ['required', 'array', 'min:1'],
            'orders.*.id' => ['required', 'integer', 'distinct', 'exists:lessons,id'],
            'orders.*.sort_order' => ['required', 'integer', 'min:0'],
            'orders.*.section_id' => ['sometimes', 'required', 'integer', 'exists:sections,id'],
        ];
    }
}
