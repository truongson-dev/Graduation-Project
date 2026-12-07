<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Register the Critical Thinking video curriculum in the same tables used by
     * the admin curriculum editor and the student learning path.
     */
    public function up(): void
    {
        // This is production course content; the learning model tests seed
        // their own fixture and must keep their deterministic lesson count.
        if (app()->environment('testing')) {
            return;
        }
        $now = now();

        DB::table('learning_paths')->updateOrInsert(
            ['slug' => 'tu-duy-phan-bien'],
            [
                'title' => 'Tư duy phản biện',
                'subtitle' => 'Phân tích thông tin, đặt câu hỏi và đưa ra quyết định có căn cứ',
                'description' => 'Lộ trình video giúp bạn rèn luyện tư duy phản biện từ nền tảng đến thực hành.',
                'icon' => 'psychology',
                'sort_order' => 2,
                'status' => 'published',
                'is_active' => true,
                'updated_at' => $now,
                'created_at' => $now,
            ],
        );

        $pathId = (int) DB::table('learning_paths')->where('slug', 'tu-duy-phan-bien')->value('id');

        $sections = [
            ['title' => 'Giới thiệu', 'subtitle' => 'Tổng quan về tư duy phản biện', 'icon' => 'flag', 'sort_order' => 1, 'videos' => [
                ['01 - Gioi thieu.mp4', 'Giới thiệu khóa học tư duy phản biện'],
                ['02 - Tu duy phan bien la gi.mp4', 'Tư duy phản biện là gì?'],
                ['03 - Ung dung cua Tu duy phan bien.mp4', 'Ứng dụng của tư duy phản biện'],
            ]],
            ['title' => 'Bộ kỹ năng tư duy phản biện', 'subtitle' => 'Các kỹ năng cốt lõi', 'icon' => 'psychology', 'sort_order' => 2, 'videos' => [
                ['04 - Bo ky nang Tu duy phan bien.mp4', 'Bộ kỹ năng tư duy phản biện'],
                ['05 - Ky nang 1 - Thu thap thong tin lien quan.mp4', 'Kỹ năng 1: Thu thập thông tin liên quan'],
                ['06 - Ky nang 2 - Nhan biet va quan tri thien kien.mp4', 'Kỹ năng 2: Nhận biết và quản trị thiên kiến'],
                ['07 - 12 thien kien nhan thuc thuong gap.mp4', '12 thiên kiến nhận thức thường gặp'],
                ['08 - Ky nang 3 - Kha nang lap luan.mp4', 'Kỹ năng 3: Khả năng lập luận'],
                ['09 - Ky nang 4 - Giai quyet van de co he thong.mp4', 'Kỹ năng 4: Giải quyết vấn đề có hệ thống'],
            ]],
            ['title' => 'Công cụ thực hành', 'subtitle' => 'Thực hành phân tích và đặt câu hỏi', 'icon' => 'build', 'sort_order' => 3, 'videos' => [
                ['10 - Phan tu ve van de.mp4', 'Phân tử về vấn đề'],
                ['12 - You may be the problem.mp4', 'You may be the problem'],
                ['13 - 5W1H - Bai tap thu nghiem Tu duy phan bien.mp4', '5W1H: Bài tập thử nghiệm tư duy phản biện'],
                ['14 - The Six Thinking Hats - 6 chiec non tu duy.mp4', 'The Six Thinking Hats: 6 chiếc nón tư duy'],
                ['15 - The 5 Why - 5 lan tai sao.mp4', 'The 5 Why: 5 lần tại sao'],
            ]],
            ['title' => 'Rèn luyện tư duy phản biện', 'subtitle' => 'Bài tập và chiến lược rèn luyện', 'icon' => 'fitness_center', 'sort_order' => 4, 'videos' => [
                ['16 - 4 cau hoi ren luyen tu duy phan bien.mp4', '4 câu hỏi rèn luyện tư duy phản biện'],
                ['17 - Ban do 4 buoc ren luyen tu duy phan bien.mp4', 'Bản đồ 4 bước rèn luyện tư duy phản biện'],
                ['18 - 7 tips giup ban ren luyen tu duy phan bien.mp4', '7 tips giúp bạn rèn luyện tư duy phản biện'],
                ['19 - 3 cach trinh bay van de hieu qua.mp4', '3 cách trình bày vấn đề hiệu quả'],
            ]],
            ['title' => 'Tổng kết khoá học', 'subtitle' => 'Ôn tập và tiếp tục phát triển', 'icon' => 'stars', 'sort_order' => 5, 'videos' => [
                ['20 - Tong ket khoa hoc.mp4', 'Tổng kết khóa học'],
            ]],
        ];

        foreach ($sections as $sectionData) {
            DB::table('sections')->updateOrInsert(
                ['learning_path_id' => $pathId, 'title' => $sectionData['title']],
                [
                    'subtitle' => $sectionData['subtitle'],
                    'icon' => $sectionData['icon'],
                    'sort_order' => $sectionData['sort_order'],
                    'updated_at' => $now,
                    'created_at' => $now,
                ],
            );

            $sectionId = (int) DB::table('sections')
                ->where('learning_path_id', $pathId)
                ->where('title', $sectionData['title'])
                ->value('id');

            foreach ($sectionData['videos'] as $index => [$filename, $title]) {
                DB::table('lessons')->updateOrInsert(
                    ['section_id' => $sectionId, 'title' => $title],
                    [
                        'type' => 'video',
                        'sort_order' => $index + 1,
                        'pass_threshold' => 0,
                        'xp_reward' => 15,
                        'content_json' => json_encode([
                            'url' => '/storage/videos/critical-thinking/'.rawurlencode($filename),
                            'description' => 'Video bài giảng thuộc lộ trình Tư duy phản biện.',
                        ], JSON_THROW_ON_ERROR),
                        'updated_at' => $now,
                        'created_at' => $now,
                    ],
                );
            }
        }
    }

    public function down(): void
    {
        $pathId = DB::table('learning_paths')->where('slug', 'tu-duy-phan-bien')->value('id');
        if (! $pathId) {
            return;
        }

        $sectionIds = DB::table('sections')->where('learning_path_id', $pathId)->pluck('id');
        DB::table('lessons')->whereIn('section_id', $sectionIds)->delete();
        DB::table('sections')->whereIn('id', $sectionIds)->delete();
    }
};
