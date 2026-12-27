<?php

namespace App\Http\Requests\Community;

use App\Enums\CommunityPostStatus;
use App\Enums\ReplyControl;
use App\Support\CommunityTextHelper;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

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
            'items.*' => ['required', 'array:body'],
            'items.*.body' => ['nullable', 'string', 'max:500'],
            'media' => ['sometimes', 'array', 'list', 'min:1', 'max:3'],
            'media.*' => ['required', 'file', 'mimetypes:image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm', 'max:256000'],
            'audience' => ['sometimes', 'string', Rule::in(['everyone', 'followers'])],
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

    public function after(): array
    {
        return [
            function (Validator $validator): void {
                $items = $this->input('items');
                if (is_array($items)) {
                    foreach ($items as $index => $item) {
                        if (is_array($item) && in_array($item['body'] ?? null, [null, ''], true) && ($index !== 0 || ! $this->hasFile('media'))) {
                            $validator->errors()->add("items.$index.body", 'Vui lòng nhập nội dung bài viết.');
                        }
                    }
                }

                $files = $this->file('media', []);
                if (is_array($files)) {
                    foreach ($files as $index => $file) {
                        if (! $file instanceof UploadedFile || ! $file->isValid()) {
                            continue;
                        }

                        $isVideo = str_starts_with((string) $file->getMimeType(), 'video/');
                        if ($isVideo && count($files) > 1) {
                            $validator->errors()->add('media', 'Mỗi bài viết chỉ đính kèm một video hoặc tối đa ba ảnh.');
                            break;
                        }
                        if (! $isVideo && $file->getSize() > 10 * 1024 * 1024) {
                            $validator->errors()->add("media.$index", 'Mỗi ảnh có dung lượng tối đa 10 MB.');
                        }
                    }
                }
            },
        ];
    }
}
