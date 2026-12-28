<?php

namespace App\Http\Requests\Admin;

use App\Models\DebateTopic;
use App\Support\CommunityTextHelper;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateDebateTopicRequest extends FormRequest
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
        if (is_string($this->input('title'))) {
            $this->merge(['title' => CommunityTextHelper::trimUnicode($this->input('title'))]);
        }

        if (is_string($this->input('description'))) {
            $trimmed = CommunityTextHelper::trimUnicode($this->input('description'));
            $this->merge(['description' => $trimmed !== '' ? $trimmed : null]);
        }

        if (is_string($this->input('category'))) {
            $trimmed = CommunityTextHelper::trimUnicode($this->input('category'));
            $this->merge(['category' => $trimmed !== '' ? $trimmed : null]);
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
            'title' => ['sometimes', 'required', 'string', 'min:10', 'max:300'],
            'description' => ['nullable', 'string', 'max:1000'],
            'language' => ['sometimes', 'required', 'string', Rule::in(['vi', 'en'])],
            'category' => ['nullable', 'string', 'max:50'],
            'difficulty' => ['sometimes', 'required', 'string', Rule::in(['easy', 'medium', 'hard'])],
            'is_active' => ['sometimes', 'required', 'boolean'],
        ];
    }

    /**
     * @return array<int, callable>
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                $topic = $this->route('topic');
                $topic = $topic instanceof DebateTopic ? $topic : null;

                $title = $this->input('title', $topic?->title);
                $language = $this->input('language', $topic?->language);

                if (! is_string($title) || ! is_string($language)) {
                    return;
                }

                if ($this->titleAlreadyExists($title, $language, $topic?->id)) {
                    $validator->errors()->add('title', 'Chủ đề này đã tồn tại trong kho cho ngôn ngữ này.');
                }
            },
        ];
    }

    private function titleAlreadyExists(string $title, string $language, ?int $ignoreId): bool
    {
        $normalized = CommunityTextHelper::normalizeForSearch($title);

        return DebateTopic::query()
            ->where('language', $language)
            ->when($ignoreId !== null, fn ($query) => $query->whereKeyNot($ignoreId))
            ->get(['id', 'title'])
            ->contains(
                static fn (DebateTopic $topic): bool => CommunityTextHelper::normalizeForSearch($topic->title) === $normalized
            );
    }
}
