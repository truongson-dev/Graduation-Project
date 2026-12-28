<?php

namespace Database\Seeders;

use App\Models\DebateTopic;
use Illuminate\Database\Seeder;

class DebateTopicSeeder extends Seeder
{
    /**
     * Seed the bilingual debate topic bank idempotently.
     */
    public function run(): void
    {
        foreach ($this->topics() as $topic) {
            DebateTopic::withTrashed()->firstOrCreate(
                [
                    'language' => $topic['language'],
                    'title' => $topic['title'],
                ],
                [
                    'description' => $topic['description'],
                    'category' => $topic['category'],
                    'difficulty' => $topic['difficulty'],
                    'is_active' => true,
                ]
            );
        }
    }

    /**
     * @return list<array{title: string, description: string, language: string, category: string, difficulty: string}>
     */
    private function topics(): array
    {
        return [
            [
                'title' => 'Học sinh nên được phép sử dụng AI trong lớp học.',
                'description' => 'Cân nhắc giữa lợi ích học tập cá nhân hóa và nguy cơ phụ thuộc công nghệ.',
                'language' => 'vi',
                'category' => 'education',
                'difficulty' => 'medium',
            ],
            [
                'title' => 'Các trường đại học nên thay bài thi viết bằng dự án thực tế.',
                'description' => 'So sánh khả năng đánh giá năng lực thực hành với tính công bằng của kỳ thi truyền thống.',
                'language' => 'vi',
                'category' => 'education',
                'difficulty' => 'hard',
            ],
            [
                'title' => 'Thành phố nên cấm xe máy xăng ở khu vực trung tâm.',
                'description' => 'Bàn về ô nhiễm không khí, tiện lợi đi lại và chi phí chuyển đổi phương tiện.',
                'language' => 'vi',
                'category' => 'environment',
                'difficulty' => 'easy',
            ],
            [
                'title' => 'Học sinh nên mang bình nước cá nhân thay vì mua chai nhựa mỗi ngày.',
                'description' => 'Thảo luận thói quen tiêu dùng xanh và trách nhiệm giảm rác thải nhựa.',
                'language' => 'vi',
                'category' => 'environment',
                'difficulty' => 'easy',
            ],
            [
                'title' => 'Làm việc từ xa đem lại năng suất cao hơn làm việc tại văn phòng.',
                'description' => 'Phân tích ảnh hưởng của môi trường làm việc đến sự tập trung và phối hợp nhóm.',
                'language' => 'vi',
                'category' => 'work',
                'difficulty' => 'easy',
            ],
            [
                'title' => 'Các công ty nên cho nhân viên chọn làm bốn ngày mỗi tuần.',
                'description' => 'Cân bằng giữa sức khỏe tinh thần, hiệu suất công việc và chi phí vận hành.',
                'language' => 'vi',
                'category' => 'work',
                'difficulty' => 'medium',
            ],
            [
                'title' => 'Mạng xã hội gây hại nhiều hơn là mang lại lợi ích cho giới trẻ.',
                'description' => 'Xem xét tác động tích cực và tiêu cực của mạng xã hội đến sức khỏe tinh thần.',
                'language' => 'vi',
                'category' => 'media',
                'difficulty' => 'medium',
            ],
            [
                'title' => 'Học sinh trung học nên được dùng điện thoại để tra cứu trong giờ học.',
                'description' => 'Cân nhắc giữa nhu cầu tra cứu thông tin và nguy cơ xao nhãng trong lớp.',
                'language' => 'vi',
                'category' => 'technology',
                'difficulty' => 'medium',
            ],
            [
                'title' => 'Thành phố nên ưu tiên ngân sách cho giao thông công cộng thay vì mở rộng đường ô tô.',
                'description' => 'So sánh hiệu quả dài hạn của xe buýt, tàu điện với hạ tầng dành cho ô tô cá nhân.',
                'language' => 'vi',
                'category' => 'society',
                'difficulty' => 'hard',
            ],
            [
                'title' => 'Sinh viên nên vừa học vừa làm để tích lũy kinh nghiệm thực tế.',
                'description' => 'Bàn về lợi ích nghề nghiệp và áp lực thời gian đối với sinh viên đại học.',
                'language' => 'vi',
                'category' => 'education',
                'difficulty' => 'easy',
            ],
            [
                'title' => 'Mọi người nên ngủ đủ tám tiếng mỗi đêm để làm việc tập trung hơn.',
                'description' => 'Thảo luận mối liên hệ giữa giấc ngủ, trí nhớ và hiệu quả học tập.',
                'language' => 'vi',
                'category' => 'health',
                'difficulty' => 'easy',
            ],
            [
                'title' => 'Các ứng dụng hẹn hò trực tuyến khiến con người khó xây dựng mối quan hệ sâu sắc.',
                'description' => 'So sánh cách ứng dụng công nghệ tác động đến giao tiếp và kết nối cảm xúc.',
                'language' => 'vi',
                'category' => 'lifestyle',
                'difficulty' => 'medium',
            ],
            [
                'title' => 'Người sáng tạo nội dung nên ghi rõ khi tác phẩm do trí tuệ nhân tạo tạo ra.',
                'description' => 'Bàn về minh bạch thông tin, quyền tác giả và niềm tin của người xem.',
                'language' => 'vi',
                'category' => 'ethics',
                'difficulty' => 'hard',
            ],
            [
                'title' => 'Doanh nghiệp nhỏ nên ưu tiên bán hàng trực tuyến hơn mở cửa hàng vật lý.',
                'description' => 'Phân tích chi phí, khả năng tiếp cận khách hàng và trải nghiệm mua sắm.',
                'language' => 'vi',
                'category' => 'economy',
                'difficulty' => 'medium',
            ],
            [
                'title' => 'Học sinh nên được học lập trình từ bậc tiểu học.',
                'description' => 'Cân nhắc giữa tư duy logic sớm và thời gian cho các kỹ năng nền tảng khác.',
                'language' => 'vi',
                'category' => 'education',
                'difficulty' => 'easy',
            ],
            [
                'title' => 'Người trẻ nên học nấu ăn cơ bản trước khi ra ở riêng.',
                'description' => 'Thảo luận về kỹ năng sống tự lập, sức khỏe và tiết kiệm chi phí sinh hoạt.',
                'language' => 'vi',
                'category' => 'lifestyle',
                'difficulty' => 'easy',
            ],
            [
                'title' => 'Các nền tảng video nên phát hành toàn bộ tập phim cùng lúc thay vì mỗi tuần một tập.',
                'description' => 'So sánh trải nghiệm xem liên tục với việc duy trì thảo luận cộng đồng theo tuần.',
                'language' => 'vi',
                'category' => 'media',
                'difficulty' => 'medium',
            ],
            [
                'title' => 'Công ty nên cho phép nhân viên mang thú cưng đến nơi làm việc để tăng tinh thần.',
                'description' => 'Cân nhắc giữa không khí thoải mái và môi trường làm việc an toàn cho mọi người.',
                'language' => 'vi',
                'category' => 'work',
                'difficulty' => 'hard',
            ],
            [
                'title' => 'Students should be allowed to use AI assistants during classroom lessons.',
                'description' => 'Weigh personalized learning support against the risk of over-reliance on technology.',
                'language' => 'en',
                'category' => 'education',
                'difficulty' => 'medium',
            ],
            [
                'title' => 'Universities should replace final written exams with practical projects.',
                'description' => 'Compare authentic skill assessment with the fairness and reliability of traditional exams.',
                'language' => 'en',
                'category' => 'education',
                'difficulty' => 'hard',
            ],
            [
                'title' => 'Cities should ban petrol motorbikes from their central districts.',
                'description' => 'Discuss air quality, commuting convenience, and the cost of switching vehicles.',
                'language' => 'en',
                'category' => 'environment',
                'difficulty' => 'easy',
            ],
            [
                'title' => 'Students should carry reusable water bottles instead of buying plastic bottles every day.',
                'description' => 'Explore sustainable daily habits and individual responsibility for reducing waste.',
                'language' => 'en',
                'category' => 'environment',
                'difficulty' => 'easy',
            ],
            [
                'title' => 'Remote work is more productive than working in a shared office.',
                'description' => 'Analyze how the work environment affects focus, communication, and team collaboration.',
                'language' => 'en',
                'category' => 'work',
                'difficulty' => 'easy',
            ],
            [
                'title' => 'Companies should let employees choose a four-day work week.',
                'description' => 'Balance employee well-being and productivity with operational costs.',
                'language' => 'en',
                'category' => 'work',
                'difficulty' => 'medium',
            ],
            [
                'title' => 'Social media does more harm than good for teenagers.',
                'description' => 'Examine both positive connection and negative mental health effects on young users.',
                'language' => 'en',
                'category' => 'media',
                'difficulty' => 'medium',
            ],
            [
                'title' => 'High school students should be allowed to use smartphones for research during class.',
                'description' => 'Weigh instant access to information against classroom distraction.',
                'language' => 'en',
                'category' => 'technology',
                'difficulty' => 'medium',
            ],
            [
                'title' => 'Cities should spend more on public transport than on expanding car lanes.',
                'description' => 'Compare the long-term value of buses and rail with infrastructure for private cars.',
                'language' => 'en',
                'category' => 'society',
                'difficulty' => 'hard',
            ],
            [
                'title' => 'University students should take a part-time job while studying to gain real experience.',
                'description' => 'Discuss career benefits against the pressure on study time and student well-being.',
                'language' => 'en',
                'category' => 'education',
                'difficulty' => 'easy',
            ],
            [
                'title' => 'People should get at least eight hours of sleep every night to focus better at work.',
                'description' => 'Explore the relationship between sleep, memory, and learning performance.',
                'language' => 'en',
                'category' => 'health',
                'difficulty' => 'easy',
            ],
            [
                'title' => 'Online dating apps make it harder for people to build deep relationships.',
                'description' => 'Compare how dating technology shapes communication and emotional connection.',
                'language' => 'en',
                'category' => 'lifestyle',
                'difficulty' => 'medium',
            ],
            [
                'title' => 'Content creators should clearly label work generated by artificial intelligence.',
                'description' => 'Discuss transparency, authorship, and audience trust in digital content.',
                'language' => 'en',
                'category' => 'ethics',
                'difficulty' => 'hard',
            ],
            [
                'title' => 'Small businesses should prioritize online sales over opening physical stores.',
                'description' => 'Analyze costs, customer reach, and the shopping experience for local businesses.',
                'language' => 'en',
                'category' => 'economy',
                'difficulty' => 'medium',
            ],
            [
                'title' => 'Children should start learning programming in primary school.',
                'description' => 'Weigh the benefits of early logical thinking against time for other foundational skills.',
                'language' => 'en',
                'category' => 'education',
                'difficulty' => 'easy',
            ],
            [
                'title' => "Young people should learn basic cooking skills before moving out of their parents' home.",
                'description' => 'Discuss independent living skills, health, and household budgeting.',
                'language' => 'en',
                'category' => 'lifestyle',
                'difficulty' => 'easy',
            ],
            [
                'title' => 'Streaming platforms should release all episodes at once instead of weekly.',
                'description' => 'Compare binge-watching convenience with weekly community discussion.',
                'language' => 'en',
                'category' => 'media',
                'difficulty' => 'medium',
            ],
            [
                'title' => 'Employers should allow pets in the workplace to improve morale.',
                'description' => 'Balance a relaxed atmosphere with a safe and comfortable workplace for everyone.',
                'language' => 'en',
                'category' => 'work',
                'difficulty' => 'hard',
            ],
        ];
    }
}
