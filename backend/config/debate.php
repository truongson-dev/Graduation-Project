<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Turn Timers (seconds)
    |--------------------------------------------------------------------------
    */

    'timer' => [
        'text' => [
            'prep' => 60,
            'opening' => 180,
            'rebuttal' => 180,
            'closing' => 120,
        ],
        'voice' => [
            'prep' => 30,
            'opening' => 60,
            'rebuttal' => 60,
            'closing' => 45,
        ],
    ],

    'inactivity_cancel_minutes' => 30,
    'network_grace_seconds' => 10,

    /*
    |--------------------------------------------------------------------------
    | XP Rewards
    |--------------------------------------------------------------------------
    */

    'xp' => [
        'completion' => 20,
        'bonus' => 10,
        'bonus_threshold' => 80,
        'daily_max_sessions' => 2,
        'min_valid_turn_chars' => 80,
    ],

    /*
    |--------------------------------------------------------------------------
    | Limits
    |--------------------------------------------------------------------------
    */

    'limits' => [
        'min_topic_chars' => 10,
        'max_topic_chars' => 200,
        'max_input_chars' => 2000,
        'max_sessions_per_day' => 15,
        'max_turns' => 6,
    ],

    /*
    |--------------------------------------------------------------------------
    | Judging Rubric
    |--------------------------------------------------------------------------
    */

    'rubric' => [
        'max_criterion_score' => 25,
        'criteria' => [
            [
                'key' => 'logic_structure',
                'label' => 'Lập luận & cấu trúc',
                'description' => 'Mức độ rõ ràng, mạch lạc và liên kết giữa các luận điểm trong bài nói.',
                'levels' => [
                    ['min' => 0, 'max' => 6, 'label' => 'Cần xây nền', 'description' => 'Chưa có luận điểm rõ ràng, các ý rời rạc hoặc lạc đề.'],
                    ['min' => 7, 'max' => 13, 'label' => 'Đang hình thành', 'description' => 'Có ý chính nhưng bố cục còn rời rạc, thiếu liên kết giữa các phần.'],
                    ['min' => 14, 'max' => 19, 'label' => 'Khá', 'description' => 'Lập luận tương đối mạch lạc, có mở đầu và kết luận nhưng còn vài chỗ chuyển ý chưa mượt.'],
                    ['min' => 20, 'max' => 25, 'label' => 'Xuất sắc', 'description' => 'Lập luận chặt chẽ, bố cục rõ ràng, mỗi ý đều được phát triển và kết nối logic.'],
                ],
            ],
            [
                'key' => 'evidence',
                'label' => 'Dẫn chứng & độ tin cậy',
                'description' => 'Chất lượng ví dụ, dữ kiện và mức độ thuyết phục của bằng chứng được đưa ra.',
                'levels' => [
                    ['min' => 0, 'max' => 6, 'label' => 'Cần xây nền', 'description' => 'Không có dẫn chứng hoặc chỉ đưa ra khẳng định cá nhân không kiểm chứng.'],
                    ['min' => 7, 'max' => 13, 'label' => 'Đang hình thành', 'description' => 'Có ví dụ nhưng còn chung chung, chưa gắn chặt với luận điểm.'],
                    ['min' => 14, 'max' => 19, 'label' => 'Khá', 'description' => 'Có dẫn chứng phù hợp, giải thích được mối liên hệ với luận điểm chính.'],
                    ['min' => 20, 'max' => 25, 'label' => 'Xuất sắc', 'description' => 'Dẫn chứng đa dạng, cụ thể, đáng tin cậy và được phân tích thuyết phục.'],
                ],
            ],
            [
                'key' => 'rebuttal',
                'label' => 'Phản biện & hồi đáp',
                'description' => 'Khả năng nhận diện luận điểm đối phương và đưa ra phản hồi trực diện, thuyết phục.',
                'levels' => [
                    ['min' => 0, 'max' => 6, 'label' => 'Cần xây nền', 'description' => 'Không phản hồi luận điểm đối phương hoặc né tránh câu hỏi.'],
                    ['min' => 7, 'max' => 13, 'label' => 'Đang hình thành', 'description' => 'Có nhắc đến ý đối phương nhưng phản hồi còn chung chung hoặc lặp lại quan điểm.'],
                    ['min' => 14, 'max' => 19, 'label' => 'Khá', 'description' => 'Phản hồi trực tiếp vào một số luận điểm và đưa ra góc nhìn khác có lý.'],
                    ['min' => 20, 'max' => 25, 'label' => 'Xuất sắc', 'description' => 'Phản biện sắc bén vào luận điểm mạnh nhất của đối phương và bảo vệ quan điểm chặt chẽ.'],
                ],
            ],
            [
                'key' => 'expression',
                'label' => 'Diễn đạt & thái độ',
                'description' => 'Sự rõ ràng, kiểm soát ngôn ngữ và thái độ tôn trọng khi tranh biện.',
                'levels' => [
                    ['min' => 0, 'max' => 6, 'label' => 'Cần xây nền', 'description' => 'Diễn đạt khó hiểu, lạc đề hoặc có thái độ công kích cá nhân.'],
                    ['min' => 7, 'max' => 13, 'label' => 'Đang hình thành', 'description' => 'Diễn đạt còn dài dòng, đôi chỗ thiếu lịch sự hoặc giữ thái độ chưa ổn định.'],
                    ['min' => 14, 'max' => 19, 'label' => 'Khá', 'description' => 'Diễn đạt rõ ràng, lịch sự, đúng trọng tâm ở phần lớn nội dung.'],
                    ['min' => 20, 'max' => 25, 'label' => 'Xuất sắc', 'description' => 'Ngôn ngữ súc tích, chuẩn xác, tôn trọng đối thủ và giữ thái độ điềm tĩnh xuyên suốt.'],
                ],
            ],
        ],
        'bands' => [
            ['key' => 'needs_foundation', 'min' => 0, 'max' => 39, 'label' => 'Cần xây nền'],
            ['key' => 'developing', 'min' => 40, 'max' => 59, 'label' => 'Đang hình thành'],
            ['key' => 'good', 'min' => 60, 'max' => 74, 'label' => 'Khá'],
            ['key' => 'strong', 'min' => 75, 'max' => 89, 'label' => 'Tốt'],
            ['key' => 'excellent', 'min' => 90, 'max' => 100, 'label' => 'Xuất sắc'],
        ],
    ],

    /*
    |--------------------------------------------------------------------------
    | Operational Thresholds
    |--------------------------------------------------------------------------
    */

    'judge_stuck_minutes' => 20,
    'ai_turn_stuck_minutes' => 5,
];
