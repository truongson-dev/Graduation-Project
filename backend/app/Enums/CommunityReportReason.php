<?php

namespace App\Enums;

enum CommunityReportReason: string
{
    case Spam = 'spam';
    case Harassment = 'harassment';
    case Hate = 'hate';
    case Misinformation = 'misinformation';
    case Nsfw = 'nsfw';
    case Other = 'other';

    /**
     * Human-readable Vietnamese label for the report reason.
     */
    public function label(): string
    {
        return match ($this) {
            self::Spam => 'Spam / quảng cáo',
            self::Harassment => 'Quấy rối / bắt nạt',
            self::Hate => 'Ngôn từ thù ghét',
            self::Misinformation => 'Thông tin sai lệch',
            self::Nsfw => 'Nội dung không phù hợp',
            self::Other => 'Lý do khác',
        };
    }
}
