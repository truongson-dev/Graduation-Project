<?php

namespace App\Http\Requests\Community;

use App\Support\CommunityTextHelper;
use Illuminate\Foundation\Http\FormRequest;

class StoreCommunityReplyRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Normalize Unicode whitespace and invisible characters before validation.
     */
    protected function prepareForValidation(): void
    {
        $body = $this->input('body');
        if (is_string($body)) {
            $this->merge([
                'body' => CommunityTextHelper::trimUnicode($body),
            ]);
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
            'body' => ['required', 'string', 'min:1', 'max:500'],
        ];
    }
}
