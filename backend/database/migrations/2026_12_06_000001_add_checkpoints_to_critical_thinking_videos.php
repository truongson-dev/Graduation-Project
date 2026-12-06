<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Attach topic-relevant checkpoint & review-game questions to each Critical Thinking video lesson.
     */
    public function up(): void
    {
        if (app()->environment('testing')) {
            return;
        }

        $pathId = DB::table('learning_paths')->where('slug', 'tu-duy-phan-bien')->value('id');
        if (! $pathId) {
            return;
        }

        $sectionIds = DB::table('sections')->where('learning_path_id', $pathId)->pluck('id');
        if ($sectionIds->isEmpty()) {
            return;
        }

        $checkpointsByTitle = [
            'Giới thiệu khóa học tư duy phản biện' => [
                [
                    'time_percent' => 35,
                    'question' => 'Mục tiêu chính của việc rèn luyện tư duy phản biện trong khóa học là gì?',
                    'options' => [
                        'Biết phân tích, kiểm chứng thông tin và ra quyết định có căn cứ',
                        'Chỉ ghi nhớ thật nhiều lý thuyết mà không cần thực hành',
                        'Tranh luận để thắng người khác bằng mọi giá',
                    ],
                    'correct' => 0,
                    'explanation' => 'Tư duy phản biện giúp bạn đánh giá thông tin khách quan, đặt đúng câu hỏi và đưa ra lựa chọn sáng suốt.',
                ],
                [
                    'time_percent' => 75,
                    'question' => 'Để học hiệu quả khóa học video này, bạn nên làm gì sau mỗi bài giảng?',
                    'options' => [
                        'Áp dụng ngay công cụ vào một tình huống thực tế hằng ngày',
                        'Bỏ qua bài tập và chuyển sang phần cuối ngay lập tức',
                        'Chép nguyên văn lời giảng mà không suy ngẫm',
                    ],
                    'correct' => 0,
                    'explanation' => 'Thực hành và liên hệ thực tế giúp biến kiến thức thành phản xạ tư duy tự nhiên.',
                ],
            ],
            'Tư duy phản biện là gì?' => [
                [
                    'time_percent' => 35,
                    'question' => 'Phát biểu nào mô tả đúng nhất bản chất của tư duy phản biện?',
                    'options' => [
                        'Đánh giá khách quan bằng chứng trước khi tin hoặc kết luận',
                        'Luôn phản đối mọi ý kiến của người xung quanh',
                        'Chỉ tin vào cảm giác trực giác đầu tiên',
                    ],
                    'correct' => 0,
                    'explanation' => 'Phản biện không phải là chê bai hay cãi cùn, mà là xem xét vấn đề đa chiều dựa trên dữ kiện.',
                ],
                [
                    'time_percent' => 75,
                    'question' => 'Điểm khác biệt lớn giữa tư duy phản biện và suy nghĩ cảm tính là gì?',
                    'options' => [
                        'Có câu hỏi kiểm chứng và bằng chứng rõ ràng',
                        'Luôn đưa ra quyết định thật nhanh không cần cân nhắc',
                        'Phụ thuộc hoàn toàn vào số đông',
                    ],
                    'correct' => 0,
                    'explanation' => 'Tư duy phản biện tách bạch giữa dữ kiện thực tế với suy đoán hoặc cảm xúc cá nhân.',
                ],
            ],
            'Ứng dụng của tư duy phản biện' => [
                [
                    'time_percent' => 35,
                    'question' => 'Trong học tập và công việc, tư duy phản biện giúp ích rõ nhất ở khâu nào?',
                    'options' => [
                        'Giải quyết vấn đề, đánh giá thông tin và ra quyết định',
                        'Tránh giao tiếp với đồng nghiệp trong nhóm',
                        'Làm theo mọi hướng dẫn mà không cần hiểu lý do',
                    ],
                    'correct' => 0,
                    'explanation' => 'Từ đọc tin tức, chọn giải pháp dự án đến giao tiếp nhóm đều cần phân tích và đối chiếu dữ kiện.',
                ],
                [
                    'time_percent' => 75,
                    'question' => 'Khi tiếp nhận một thông tin gây sốc trên mạng xã hội, phản xạ phản biện đầu tiên là gì?',
                    'options' => [
                        'Kiểm tra nguồn gốc, bối cảnh và bằng chứng đi kèm',
                        'Chia sẻ ngay lập tức vì thấy nhiều người bình luận',
                        'Tin ngay nếu tiêu đề nghe có vẻ hợp lý',
                    ],
                    'correct' => 0,
                    'explanation' => 'Kiểm chứng nguồn tin giúp tránh lan truyền tin sai lệch và bẫy thao túng cảm xúc.',
                ],
            ],
            'Bộ kỹ năng tư duy phản biện' => [
                [
                    'time_percent' => 35,
                    'question' => 'Bộ kỹ năng nền tảng của tư duy phản biện bao gồm những trụ cột nào?',
                    'options' => [
                        'Thu thập thông tin, quản trị thiên kiến, lập luận và giải quyết vấn đề',
                        'Chỉ cần nói nhanh và dùng từ ngữ phức tạp',
                        'Ghi nhớ máy móc các định nghĩa sách vở',
                    ],
                    'correct' => 0,
                    'explanation' => '4 trụ cột phối hợp liên hoàn từ khâu đầu vào dữ liệu đến lập luận và xử lý vấn đề.',
                ],
                [
                    'time_percent' => 75,
                    'question' => 'Vì sao cần rèn đồng bộ cả 4 kỹ năng trong bộ công cụ phản biện?',
                    'options' => [
                        'Vì thiếu dữ kiện đúng hoặc vướng thiên kiến sẽ làm sai lệch kết luận',
                        'Vì mỗi kỹ năng chỉ dùng một lần rồi bỏ',
                        'Để tăng độ dài bài nói mà không cần dẫn chứng',
                    ],
                    'correct' => 0,
                    'explanation' => 'Dữ liệu sạch kết hợp tư duy không thiên kiến và lập luận chặt chẽ mới tạo ra quyết định vững chắc.',
                ],
            ],
            'Kỹ năng 1: Thu thập thông tin liên quan' => [
                [
                    'time_percent' => 35,
                    'question' => 'Khi thu thập thông tin để phân tích vấn đề, tiêu chí nào quan trọng nhất?',
                    'options' => [
                        'Thông tin đúng trọng tâm, đa chiều và có nguồn đáng tin cậy',
                        'Thu thập càng nhiều tin đồn càng tốt',
                        'Chỉ chọn thông tin ủng hộ sẵn quan điểm của mình',
                    ],
                    'correct' => 0,
                    'explanation' => 'Lọc bỏ nhiễu và tìm dữ liệu từ nhiều góc nhìn giúp bức tranh vấn đề chính xác hơn.',
                ],
                [
                    'time_percent' => 75,
                    'question' => 'Cách phân biệt nhanh giữa "sự thật" (fact) và "ý kiến" (opinion) là gì?',
                    'options' => [
                        'Sự thật có thể kiểm chứng bằng số liệu hoặc quan sát độc lập',
                        'Ý kiến luôn được viết bằng chữ in hoa',
                        'Sự thật là điều được nhiều bạn bè đồng tình nhất',
                    ],
                    'correct' => 0,
                    'explanation' => 'Fact có thể đo đếm và xác minh khách quan, còn Opinion mang tính nhận định cá nhân.',
                ],
            ],
            'Kỹ năng 2: Nhận biết và quản trị thiên kiến' => [
                [
                    'time_percent' => 35,
                    'question' => 'Thiên kiến nhận thức (Cognitive Bias) ảnh hưởng thế nào đến quyết định của bạn?',
                    'options' => [
                        'Khiến não bộ đi đường tắt và đánh giá lệch khỏi thực tế',
                        'Luôn giúp ta phân tích kỹ lưỡng hơn gấp đôi',
                        'Chỉ xảy ra với những người không biết dùng máy tính',
                    ],
                    'correct' => 0,
                    'explanation' => 'Thiên kiến là lối tắt vô thức giúp não tiết kiệm năng lượng nhưng dễ dẫn tới phán đoán sai.',
                ],
                [
                    'time_percent' => 75,
                    'question' => 'Cách hiệu quả nhất để giảm thiên kiến xác nhận (Confirmation Bias) là gì?',
                    'options' => [
                        'Chủ động tìm dữ kiện phản chứng và lắng nghe góc nhìn trái chiều',
                        'Chỉ đọc các bài viết đồng ý với mình',
                        'Ra quyết định thật nhanh trước khi kịp suy nghĩ',
                    ],
                    'correct' => 0,
                    'explanation' => 'Tự đặt câu hỏi "Điều gì có thể chứng minh mình sai?" là liều thuốc giải hiệu quả cho thiên kiến.',
                ],
            ],
            '12 thiên kiến nhận thức thường gặp' => [
                [
                    'time_percent' => 35,
                    'question' => 'Thiên kiến mỏ neo (Anchoring Bias) xảy ra khi nào?',
                    'options' => [
                        'Khi bị con số hoặc thông tin đầu tiên chi phối toàn bộ đánh giá sau đó',
                        'Khi quên tên đồng nghiệp trong cuộc họp',
                        'Khi luôn chọn phương án cuối cùng trong danh sách',
                    ],
                    'correct' => 0,
                    'explanation' => 'Ví dụ: thấy giá gốc niêm yết rất cao nên nghĩ giá giảm là hời dù chưa xét giá trị thực.',
                ],
                [
                    'time_percent' => 75,
                    'question' => 'Hiệu ứng đám đông (Bandwagon Effect) dễ khiến chúng ta mắc sai lầm gì?',
                    'options' => [
                        'Tin hoặc làm theo số đông mà bỏ qua kiểm chứng cá nhân',
                        'Phân tích dữ liệu quá chi tiết',
                        'Luôn chọn phương án ít người biết nhất',
                    ],
                    'correct' => 0,
                    'explanation' => 'Số đông đồng tình không đồng nghĩa với chân lý; cần tách biệt mức độ phổ biến và bằng chứng.',
                ],
            ],
            'Kỹ năng 3: Khả năng lập luận' => [
                [
                    'time_percent' => 35,
                    'question' => 'Một lập luận thuyết phục cần có đủ những thành phần cốt lõi nào?',
                    'options' => [
                        'Luận điểm rõ ràng + Lý do logic + Bằng chứng xác thực',
                        'Chỉ cần khẳng định mạnh mẽ nhiều lần',
                        'Kể một câu chuyện cảm động mà không cần số liệu',
                    ],
                    'correct' => 0,
                    'explanation' => 'Cấu trúc Claim – Reason – Evidence giúp người nghe hiểu nhanh và tin tưởng lập luận của bạn.',
                ],
                [
                    'time_percent' => 75,
                    'question' => 'Lỗi ngụy biện "Công kích cá nhân" (Ad Hominem) là gì?',
                    'options' => [
                        'Công kích ngoại hình, tính cách người nói thay vì phản biện luận điểm của họ',
                        'Dùng số liệu thống kê để chứng minh quan điểm',
                        'Đặt câu hỏi làm rõ phạm vi vấn đề',
                    ],
                    'correct' => 0,
                    'explanation' => 'Phản biện đúng là tập trung vào tính hợp lý của lập luận, không tấn công con người.',
                ],
            ],
            'Kỹ năng 4: Giải quyết vấn đề có hệ thống' => [
                [
                    'time_percent' => 35,
                    'question' => 'Bước đầu tiên quan trọng nhất khi giải quyết một vấn đề phức tạp là gì?',
                    'options' => [
                        'Xác định đúng bản chất vấn đề thay vì vội xử lý phần ngọn',
                        'Thử ngẫu nhiên một giải pháp bất kỳ',
                        'Đổ lỗi cho hoàn cảnh bên ngoài',
                    ],
                    'correct' => 0,
                    'explanation' => 'Hiểu đúng vấn đề đã giải quyết được một nửa chặng đường tìm phương án.',
                ],
                [
                    'time_percent' => 75,
                    'question' => 'Sau khi đề xuất nhiều phương án giải quyết, bước tiếp theo nên làm là gì?',
                    'options' => [
                        'Đánh giá ưu/nhược điểm theo tiêu chí rõ ràng và chọn giải pháp tối ưu',
                        'Thực hiện tất cả phương án cùng lúc bất chấp chi phí',
                        'Giữ nguyên hiện trạng không làm gì',
                    ],
                    'correct' => 0,
                    'explanation' => 'So sánh theo tiêu chí cụ thể (chi phí, thời gian, tác động) giúp chọn phương án khả thi nhất.',
                ],
            ],
            'Phân tử về vấn đề' => [
                [
                    'time_percent' => 35,
                    'question' => 'Tách nhỏ vấn đề thành từng "phân tử" giúp ích gì khi xử lý tình huống?',
                    'options' => [
                        'Biến vấn đề lớn rối rắm thành các phần nhỏ dễ quan sát và xử lý từng bước',
                        'Làm vấn đề trở nên phức tạp hơn',
                        'Giúp né tránh trách nhiệm giải quyết',
                    ],
                    'correct' => 0,
                    'explanation' => 'Chia nhỏ vấn đề giúp bạn nhìn rõ nguyên nhân nằm ở khâu nào thay vì choáng ngợp.',
                ],
                [
                    'time_percent' => 75,
                    'question' => 'Khi chia nhỏ vấn đề thành các yếu tố cấu thành, ta nên ưu tiên xử lý phần nào trước?',
                    'options' => [
                        'Phần cốt lõi tạo ra tác động lớn nhất lên kết quả chung',
                        'Phần dễ nhất nhưng không liên quan đến nguyên nhân',
                        'Phần mà mọi người ít nhắc tới nhất',
                    ],
                    'correct' => 0,
                    'explanation' => 'Tập trung nguồn lực vào nút thắt quan trọng nhất giúp cải thiện tình hình nhanh và rõ rệt.',
                ],
            ],
            'You may be the problem' => [
                [
                    'time_percent' => 35,
                    'question' => 'Thông điệp "You may be the problem" nhắc nhở người học điều gì?',
                    'options' => [
                        'Dám soi lại giả định, thói quen và vai trò của chính mình trong vấn đề',
                        'Luôn tự trách bản thân trong mọi hoàn cảnh',
                        'Chỉ trích người khác trước khi xem lại mình',
                    ],
                    'correct' => 0,
                    'explanation' => 'Tự phản chiếu trung thực giúp mở khóa điểm mù cá nhân mà trước đó ta dễ bỏ qua.',
                ],
                [
                    'time_percent' => 75,
                    'question' => 'Khi làm việc nhóm xảy ra hiểu nhầm lặp đi lặp lại, bước phản chiếu lành mạnh là gì?',
                    'options' => [
                        'Kiểm tra xem cách truyền đạt hay kỳ vọng của mình đã đủ rõ ràng chưa',
                        'Ngừng trao đổi với cả nhóm',
                        'Mặc định lỗi hoàn toàn thuộc về người còn lại',
                    ],
                    'correct' => 0,
                    'explanation' => 'Nhìn lại phần đóng góp của bản thân giúp cuộc đối thoại chuyển từ đổ lỗi sang cùng tháo gỡ.',
                ],
            ],
            '5W1H: Bài tập thử nghiệm tư duy phản biện' => [
                [
                    'time_percent' => 35,
                    'question' => 'Mô hình 5W1H bao gồm những câu hỏi nào?',
                    'options' => [
                        'What, Why, Who, Where, When và How',
                        'Win, Work, Wait, Watch, Walk và Hope',
                        'Chỉ hỏi Why 6 lần liên tiếp',
                    ],
                    'correct' => 0,
                    'explanation' => '5W1H giúp bao quát đầy đủ sự việc, lý do, con người, địa điểm, thời gian và cách thức.',
                ],
                [
                    'time_percent' => 75,
                    'question' => 'Khi lập kế hoạch thuyết trình hoặc giải quyết sự cố, dùng 5W1H mang lại lợi ích gì?',
                    'options' => [
                        'Tránh bỏ sót thông tin quan trọng và làm rõ trách nhiệm thực hiện',
                        'Giúp rút ngắn thời gian bằng cách bỏ qua câu hỏi "Why"',
                        'Thay thế hoàn toàn việc kiểm tra kết quả',
                    ],
                    'correct' => 0,
                    'explanation' => 'Rà soát đủ 6 mảnh ghép 5W1H giúp bản kế hoạch hoặc phân tích có cấu trúc chặt chẽ.',
                ],
            ],
            'The Six Thinking Hats: 6 chiếc nón tư duy' => [
                [
                    'time_percent' => 35,
                    'question' => 'Trong phương pháp 6 chiếc nón tư duy, Nón Trắng đại diện cho góc nhìn nào?',
                    'options' => [
                        'Dữ liệu, thông tin khách quan và những gì còn thiếu',
                        'Cảm xúc, trực giác cá nhân',
                        'Ý tưởng sáng tạo đột phá',
                    ],
                    'correct' => 0,
                    'explanation' => 'Nón Trắng tập trung vào số liệu và sự kiện trung tính, tách khỏi cảm xúc hay phán xét.',
                ],
                [
                    'time_percent' => 75,
                    'question' => 'Nón Đen và Nón Vàng trong 6 chiếc nón tư duy bổ trợ cho nhau như thế nào?',
                    'options' => [
                        'Nón Đen cảnh báo rủi ro/điểm yếu; Nón Vàng tìm giá trị/cơ hội tích cực',
                        'Cả hai đều chỉ dùng để bác bỏ ý kiến người khác',
                        'Cả hai đều chỉ nói về cảm xúc buồn vui',
                    ],
                    'correct' => 0,
                    'explanation' => 'Kết hợp cả hai giúp đánh giá cân bằng, vừa nhìn thấy tiềm năng vừa phòng ngừa rủi ro.',
                ],
            ],
            'The 5 Why: 5 lần tại sao' => [
                [
                    'time_percent' => 35,
                    'question' => 'Kỹ thuật 5 Whys (5 lần tại sao) được dùng để làm gì?',
                    'options' => [
                        'Truy tìm nguyên nhân gốc rễ đằng sau một sự cố hoặc triệu chứng',
                        'Hỏi lặp lại để làm người đối diện bối rối',
                        'Tìm cách trì hoãn việc ra quyết định',
                    ],
                    'correct' => 0,
                    'explanation' => 'Mỗi câu hỏi "Tại sao?" bóc thêm một lớp nguyên nhân cho đến khi chạm đúng gốc rễ vấn đề.',
                ],
                [
                    'time_percent' => 75,
                    'question' => 'Lưu ý quan trọng khi thực hành kỹ thuật 5 Whys là gì?',
                    'options' => [
                        'Mỗi câu trả lời phải bám vào nguyên nhân thực tế và dữ kiện kiểm chứng được',
                        'Luôn phải dừng ở đúng câu thứ 5 dù chưa ra nguyên nhân',
                        'Đoán đại một lý do cho nhanh',
                    ],
                    'correct' => 0,
                    'explanation' => 'Con số 5 chỉ mang tính gợi ý; điều cốt lõi là chuỗi nhân quả phải logic và có căn cứ.',
                ],
            ],
            '4 câu hỏi rèn luyện tư duy phản biện' => [
                [
                    'time_percent' => 35,
                    'question' => 'Khi nghe một nhận định mới, câu hỏi kiểm chứng đầu tiên nên đặt ra là gì?',
                    'options' => [
                        '"Bằng chứng nào chứng minh cho điều này và nguồn từ đâu?"',
                        '"Ai là người nổi tiếng nhất đang nói câu này?"',
                        '"Mình có thích nghe điều này không?"',
                    ],
                    'correct' => 0,
                    'explanation' => 'Hỏi về bằng chứng và nguồn tin giúp bạn không bị thuyết phục chỉ bởi giọng điệu tự tin.',
                ],
                [
                    'time_percent' => 75,
                    'question' => 'Vì sao cần hỏi "Có góc nhìn hay giải thích nào khác cho cùng dữ kiện này không?"',
                    'options' => [
                        'Để mở rộng lựa chọn và tránh rơi vào kết luận vội vàng một chiều',
                        'Để kéo dài cuộc họp không có hồi kết',
                        'Để chứng minh mọi dữ kiện đều sai',
                    ],
                    'correct' => 0,
                    'explanation' => 'Cùng một hiện tượng có thể có nhiều nguyên nhân; xét thêm giả thuyết thay thế giúp phán đoán chính xác hơn.',
                ],
            ],
            'Bản đồ 4 bước rèn luyện tư duy phản biện' => [
                [
                    'time_percent' => 35,
                    'question' => 'Trong bản đồ 4 bước rèn luyện, việc quan sát và đặt câu hỏi nằm ở giai đoạn nào?',
                    'options' => [
                        'Giai đoạn mở đầu để làm rõ thông tin trước khi phân tích sâu',
                        'Chỉ làm sau khi đã triển khai xong mọi thứ',
                        'Không cần thiết nếu đã có kinh nghiệm',
                    ],
                    'correct' => 0,
                    'explanation' => 'Đặt câu hỏi đúng ngay từ đầu giúp định hướng toàn bộ quá trình tìm bằng chứng và đánh giá.',
                ],
                [
                    'time_percent' => 75,
                    'question' => 'Bước phản chiếu (Reflect) sau khi ra quyết định có tác dụng gì?',
                    'options' => [
                        'Rút kinh nghiệm từ kết quả thực tế để cải thiện tư duy cho lần sau',
                        'Để hối tiếc về quá khứ mà không thay đổi gì',
                        'Để chứng minh mình chưa từng sai',
                    ],
                    'correct' => 0,
                    'explanation' => 'Vòng lặp học từ trải nghiệm giúp khả năng phản biện nâng cấp đều đặn theo thời gian.',
                ],
            ],
            '7 tips giúp bạn rèn luyện tư duy phản biện' => [
                [
                    'time_percent' => 35,
                    'question' => 'Thói quen đọc và tiếp xúc với các quan điểm trái chiều giúp ích gì?',
                    'options' => [
                        'Giúp mở rộng khung tham chiếu và nhận ra điểm mù trong suy nghĩ của mình',
                        'Làm bạn dễ nổi nóng hơn khi giao tiếp',
                        'Khiến bạn mất hết lập trường cá nhân',
                    ],
                    'correct' => 0,
                    'explanation' => 'Hiểu được lý do của góc nhìn khác giúp lập luận của chính bạn sắc bén và thấu đáo hơn.',
                ],
                [
                    'time_percent' => 75,
                    'question' => 'Trong 7 mẹo thực hành hằng ngày, hành động nhỏ nào giúp rèn tư duy rõ ràng nhất?',
                    'options' => [
                        'Tạm dừng vài giây để tự hỏi "Vì sao mình nghĩ vậy?" trước khi kết luận',
                        'Phản hồi tin nhắn ngay lập tức theo cảm xúc',
                        'Tránh mọi cuộc thảo luận có nhiều ý kiến khác nhau',
                    ],
                    'correct' => 0,
                    'explanation' => 'Khoảng dừng ngắn giúp kích hoạt tư duy phân tích thay vì phản xạ cảm tính.',
                ],
            ],
            '3 cách trình bày vấn đề hiệu quả' => [
                [
                    'time_percent' => 35,
                    'question' => 'Khi trình bày vấn đề trước nhóm hoặc quản lý, điều gì giúp người nghe nắm bắt nhanh nhất?',
                    'options' => [
                        'Nêu rõ vấn đề cốt lõi, dữ kiện minh họa và đề xuất hướng xử lý',
                        'Kể lan man mọi chi tiết không theo thứ tự',
                        'Chỉ nêu phàn nàn mà không có thông tin cụ thể',
                    ],
                    'correct' => 0,
                    'explanation' => 'Trình bày có cấu trúc biến bạn từ người chỉ nêu khó khăn thành người chủ động giải quyết vấn đề.',
                ],
                [
                    'time_percent' => 75,
                    'question' => 'Vì sao nên điều chỉnh cách trình bày vấn đề phù hợp với từng đối tượng người nghe?',
                    'options' => [
                        'Để thông điệp đi thẳng vào mối quan tâm và giúp ra quyết định nhanh hơn',
                        'Để giấu bớt thông tin quan trọng',
                        'Để kéo dài bài thuyết trình hơn dự kiến',
                    ],
                    'correct' => 0,
                    'explanation' => 'Hiểu người nghe cần gì (tổng quan chiến lược hay chi tiết kỹ thuật) giúp giao tiếp đạt hiệu quả cao.',
                ],
            ],
            'Tổng kết khóa học' => [
                [
                    'time_percent' => 35,
                    'question' => 'Chìa khóa để duy trì năng lực tư duy phản biện sau khi kết thúc khóa học là gì?',
                    'options' => [
                        'Thực hành đặt câu hỏi, kiểm chứng dữ kiện và tự phản chiếu mỗi ngày',
                        'Chỉ dùng khi làm bài kiểm tra cuối kỳ',
                        'Tin rằng xem xong video một lần là đủ suốt đời',
                    ],
                    'correct' => 0,
                    'explanation' => 'Tư duy phản biện là một thói quen rèn luyện liên tục qua từng tình huống học tập và công việc.',
                ],
                [
                    'time_percent' => 75,
                    'question' => 'Khi đối mặt với một quyết định quan trọng sắp tới, trình tự chuẩn bạn nên áp dụng là gì?',
                    'options' => [
                        'Làm rõ câu hỏi → Thu thập dữ kiện → Kiểm tra thiên kiến → Cân nhắc giải pháp',
                        'Chọn phương án đầu tiên nghĩ ra → Tìm lý do để bảo vệ nó',
                        'Hỏi ý kiến một người rồi làm theo ngay không cần đối chiếu',
                    ],
                    'correct' => 0,
                    'explanation' => 'Áp dụng trọn vẹn quy trình 4 bước giúp bạn tự tin hơn trước mọi quyết định quan trọng.',
                ],
            ],
        ];

        $lessons = DB::table('lessons')
            ->whereIn('section_id', $sectionIds)
            ->get();

        foreach ($lessons as $lesson) {
            $checkpoints = $checkpointsByTitle[$lesson->title] ?? null;
            if (! $checkpoints) {
                continue;
            }

            $content = json_decode((string) $lesson->content_json, true);
            if (! is_array($content)) {
                $content = [];
            }
            $content['checkpoints'] = $checkpoints;

            DB::table('lessons')
                ->where('id', $lesson->id)
                ->update([
                    'content_json' => json_encode($content, JSON_THROW_ON_ERROR),
                    'updated_at' => now(),
                ]);
        }
    }

    public function down(): void
    {
        $pathId = DB::table('learning_paths')->where('slug', 'tu-duy-phan-bien')->value('id');
        if (! $pathId) {
            return;
        }

        $sectionIds = DB::table('sections')->where('learning_path_id', $pathId)->pluck('id');
        $lessons = DB::table('lessons')->whereIn('section_id', $sectionIds)->get();

        foreach ($lessons as $lesson) {
            $content = json_decode((string) $lesson->content_json, true);
            if (is_array($content) && array_key_exists('checkpoints', $content)) {
                unset($content['checkpoints']);
                DB::table('lessons')
                    ->where('id', $lesson->id)
                    ->update(['content_json' => json_encode($content, JSON_THROW_ON_ERROR)]);
            }
        }
    }
};
