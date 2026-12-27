<?php

namespace App\Http\Requests\Ai;

use Illuminate\Foundation\Http\FormRequest;

class ChatRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $maxInput = max(100, (int) config('ai.chat.max_input_chars', 2000));

        return [
            'message' => ['required', 'string', 'max:'.$maxInput],
            'conversation_id' => ['nullable', 'uuid'],
            'context' => ['nullable', 'array'],
            'context.mode' => ['nullable', 'in:debate'],
            'context.debate_topic' => ['required_if:context.mode,debate', 'nullable', 'string', 'max:300'],
            'context.debate_stance' => ['required_if:context.mode,debate', 'nullable', 'in:support,oppose'],
            'context.route' => ['nullable', 'string', 'max:255'],
            'context.lesson_id' => ['nullable', 'integer', 'min:1'],
            'context.course_slug' => ['nullable', 'string', 'max:120', 'regex:/^[A-Za-z0-9_-]+$/'],
        ];
    }
}
