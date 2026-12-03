<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;

class StoreLearningPathRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->hasAnyRole(['admin', 'instructor']) === true;
    }

    protected function prepareForValidation(): void
    {
        $slug = $this->input('slug');
        $title = $this->input('title');

        if (is_string($slug) && trim($slug) !== '') {
            $this->merge(['slug' => Str::slug($slug)]);
        } elseif (($slug === null || (is_string($slug) && trim($slug) === '')) && is_string($title) && trim($title) !== '') {
            $this->merge(['slug' => Str::slug($title)]);
        }
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'slug' => ['sometimes', 'required', 'string', 'max:255', 'unique:learning_paths,slug'],
            'subtitle' => ['nullable', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'icon' => ['nullable', 'string', 'max:50'],
            'sort_order' => ['nullable', 'integer', 'min:0'],
            'is_active' => ['nullable', 'boolean'],
            'status' => ['nullable', 'string', 'max:50'],
            'cover_image_url' => ['nullable', 'url', 'max:2048'],
            'audience' => ['nullable', 'string', 'max:255'],
            'level' => ['nullable', 'string', 'max:100'],
            'duration' => ['nullable', 'string', 'max:100'],
            'objectives' => ['nullable', 'string'],
        ];
    }
}
