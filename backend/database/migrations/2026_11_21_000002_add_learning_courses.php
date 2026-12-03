<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $courses = [
            [
                'slug' => 'tu-duy-phan-bien',
                'title' => 'Tư duy phản biện',
                'subtitle' => 'Phân tích thông tin, đặt câu hỏi và đưa ra quyết định có căn cứ',
                'icon' => 'psychology',
                'sort_order' => 2,
                'lessons' => [
                    'Nhận diện thông tin và giả định',
                    'Đánh giá bằng chứng',
                    'Lập luận logic',
                    'Ra quyết định có căn cứ',
                ],
            ],
            [
                'slug' => 'thuyet-trinh-cuon-hut',
                'title' => 'Thuyết trình cuốn hút',
                'subtitle' => 'Xây dựng nội dung mạch lạc và trình bày tự tin trước đám đông',
                'icon' => 'slideshow',
                'sort_order' => 3,
                'lessons' => [
                    'Xây dựng bố cục bài nói',
                    'Mở đầu thu hút người nghe',
                    'Trình bày luận điểm thuyết phục',
                    'Kết thúc và trả lời câu hỏi',
                ],
            ],
            [
                'slug' => 'phong-van-chuyen-nghiep',
                'title' => 'Phỏng vấn chuyên nghiệp',
                'subtitle' => 'Chinh phục nhà tuyển dụng với phương pháp trả lời STAR',
                'icon' => 'work',
                'sort_order' => 4,
                'lessons' => [
                    'Giới thiệu bản thân ngắn gọn',
                    'Trả lời theo phương pháp STAR',
                    'Xử lý câu hỏi tình huống',
                    'Đặt câu hỏi cho nhà tuyển dụng',
                ],
            ],
        ];

        $hasLessonsColumn = Schema::hasColumn('learning_paths', 'lessons');

        foreach ($courses as $course) {
            $values = [
                'title' => $course['title'],
                'subtitle' => $course['subtitle'],
                'icon' => $course['icon'],
                'sort_order' => $course['sort_order'],
                'status' => 'published',
                'is_active' => true,
                'updated_at' => now(),
                'created_at' => now(),
            ];

            if ($hasLessonsColumn) {
                $values['lessons'] = json_encode(array_map(
                    static fn (string $title, int $index): array => ['title' => $title, 'sort_order' => $index + 1],
                    $course['lessons'],
                    array_keys($course['lessons']),
                ), JSON_THROW_ON_ERROR);
            }

            DB::table('learning_paths')->updateOrInsert(
                ['slug' => $course['slug']],
                $values,
            );
        }
    }

    public function down(): void
    {
        DB::table('learning_paths')->whereIn('slug', [
            'tu-duy-phan-bien',
            'thuyet-trinh-cuon-hut',
            'phong-van-chuyen-nghiep',
        ])->delete();
    }
};
