<?php

namespace App\Http\Requests\Community;

use App\Enums\CommunityPostStatus;
use App\Enums\ReplyControl;
use App\Support\CommunityTextHelper;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreCommunityPostRequest extends FormRequest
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
        $updates = [];

        $items = $this->input('items');
        if (is_array($items)) {
            $normalizedItems = [];
            foreach ($items as $key => $item) {
                if (is_array($item) && isset($item['body']) && is_string($item['body'])) {
                    $item['body'] = CommunityTextHelper::trimUnicode($item['body']);
                }
                $normalizedItems[$key] = $item;
            }
            $updates['items'] = $normalizedItems;
        }

        $poll = $this->input('poll');
        if (is_array($poll)) {
            if (isset($poll['question']) && is_string($poll['question'])) {
                $poll['question'] = CommunityTextHelper::trimUnicode($poll['question']);
            }
            if (isset($poll['options']) && is_array($poll['options'])) {
                $normalizedOptions = [];
                foreach ($poll['options'] as $key => $option) {
                    $normalizedOptions[$key] = is_string($option)
                        ? CommunityTextHelper::trimUnicode($option)
                        : $option;
                }
                $poll['options'] = $normalizedOptions;
            }
            $updates['poll'] = $poll;
        }

        if ($updates !== []) {
            $this->merge($updates);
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
            'items' => ['required', 'array', 'list', 'min:1', 'max:6'],
            'items.*.body' => ['required', 'string', 'min:1', 'max:500'],
            'topic_tag_id' => ['nullable', 'integer', Rule::exists('community_topic_tags', 'id')->where('is_active', true)],
            'quote_post_id' => [
                'nullable',
                'integer',
                Rule::exists('community_posts', 'id')
                    ->where('status', CommunityPostStatus::Published->value)
                    ->where('is_hidden_by_author', false)
                    ->whereNull('repost_of_id')
                    ->whereNull('deleted_at'),
            ],
            'reply_control' => ['nullable', 'string', Rule::enum(ReplyControl::class)],
            'poll' => ['nullable', 'array'],
            'poll.question' => ['nullable', 'string', 'max:280'],
            'poll.options' => ['required_with:poll', 'array', 'list', 'min:2', 'max:4'],
            'poll.options.*' => ['required_with:poll', 'string', 'min:1', 'max:120', 'distinct:ignore_case'],
            'poll.expires_in_hours' => ['nullable', 'integer', Rule::in([24, 72, 168])],
        ];
    }
}
