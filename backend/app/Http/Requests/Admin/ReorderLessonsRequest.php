<?php

namespace App\Http\Requests\Admin;

use App\Models\Lesson;
use App\Models\Section;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Validator;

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

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $orders = $this->input('orders', []);
            if (! is_array($orders) || $orders === []) {
                return;
            }

            $lessonIds = array_column($orders, 'id');
            $pathIds = Lesson::query()
                ->join('sections', 'lessons.section_id', '=', 'sections.id')
                ->whereIn('lessons.id', $lessonIds)
                ->distinct()
                ->pluck('sections.learning_path_id');

            $sectionIds = array_values(array_filter(array_column($orders, 'section_id')));
            if ($sectionIds !== []) {
                $targetPathIds = Section::query()
                    ->whereIn('id', $sectionIds)
                    ->distinct()
                    ->pluck('learning_path_id');
                $pathIds = $pathIds->merge($targetPathIds)->unique();
            }

            if ($pathIds->count() > 1) {
                $validator->errors()->add('orders', 'Tất cả bài học phải thuộc cùng một lộ trình học.');
            }
        });
    }
}
