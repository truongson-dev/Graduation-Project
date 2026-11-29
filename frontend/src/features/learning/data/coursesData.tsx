import React from 'react';

// Brand Ribbon Tag Mark (Hanging Bookmark in top-left)
export function RibbonBrandMark({ className = 'size-4' }: { className?: string }) {
  return (
    <div className={`flex items-center justify-center rounded-xs ${className}`}>
      <span className="material-symbols-outlined text-[16px] text-[#0056D2] font-bold">
        school
      </span>
    </div>
  );
}

export interface CourseItem {
  id: string;
  title: string;
  provider: string;
  type: 'Chứng chỉ Chuyên nghiệp' | 'Chuyên ngành Chuyên sâu';
  category: 'presentation' | 'communication' | 'thinking' | 'career' | 'leadership' | 'emotion' | 'teamwork';
  image: string;
  overlayText?: string;
  pillText: string;
  isPillWhite?: boolean;
  duration: string;
  modulesCount: number;
  description: string;
  longDescription?: string;
  enrolledCount: string;
  rating: number;
  reviewsCount: string;
  level: string;
  skills: string[];
  tools: string[];
  whatYouWillLearn: string[];
  lessons: Array<{
    title: string;
    duration: string;
    summary: string;
  }>;
  progress?: number;
}

export const COURSES_DATA: CourseItem[] = [
  {
    id: 'thuyet-trinh-cuon-hut',
    title: 'Kỹ năng Thuyết trình Cuốn hút & Làm chủ Sân khấu',
    provider: 'SoftSkill AI',
    type: 'Chứng chỉ Chuyên nghiệp',
    category: 'presentation',
    image: 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=700&auto=format&fit=crop&q=80',
    overlayText: 'PUBLIC SPEAKING',
    pillText: 'THUYẾT TRÌNH CUỐN HÚT',
    duration: '4 tuần (6 giờ/tuần)',
    modulesCount: 5,
    enrolledCount: '18,450',
    rating: 4.9,
    reviewsCount: '2,890',
    level: 'Người mới bắt đầu đến Trung cấp',
    description: 'Làm chủ nghệ thuật diễn thuyết, giải phóng ngôn ngữ cơ thể, kiểm soát giọng nói và thu hút trọn vẹn sự chú ý của người nghe.',
    whatYouWillLearn: [
      'Nắm vững cấu trúc bài thuyết trình 3 phần chuẩn quốc tế, rõ ràng và giàu sức thuyết phục.',
      'Sử dụng ngôn ngữ cơ thể và ánh mắt tự nhiên để tạo kết nối sâu sắc với khán giả.',
    ],
    skills: ['Thuyết trình', 'Ngôn ngữ cơ thể', 'Voice Control', 'Storytelling'],
    tools: ['AI Voice Coach', 'Realtime Pose Tracker', 'Slide Pitch'],
    lessons: [
      { title: 'Khai phá sự tự tin & Vượt qua nỗi sợ sân khấu', duration: '15 phút', summary: 'Kỹ thuật thở bụng 4-7-8' },
      { title: 'Cấu trúc bài thuyết trình 3 phần kinh điển', duration: '20 phút', summary: 'Mở đầu, thân bài, kết luận' },
    ],
  },
  {
    id: 'giao-tiep-thau-cam',
    title: 'Giao tiếp Thấu cảm & Nghệ thuật Đặt câu hỏi Socratic',
    provider: 'SoftSkill AI',
    type: 'Chứng chỉ Chuyên nghiệp',
    category: 'communication',
    image: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=700&auto=format&fit=crop&q=80',
    overlayText: 'ACTIVE LISTENING',
    pillText: 'GIAO TIẾP THẤU CẢM',
    duration: '3 tuần (5 giờ/tuần)',
    modulesCount: 4,
    enrolledCount: '14,210',
    rating: 4.8,
    reviewsCount: '1,940',
    level: 'Mọi cấp độ',
    description: 'Thấu hiểu đối phương qua lắng nghe sâu, đặt câu hỏi khai mở và giao tiếp chân thành.',
    whatYouWillLearn: ['Kỹ thuật lắng nghe chủ động 3 cấp độ', 'Nghệ thuật phản hồi xây dựng'],
    skills: ['Lắng nghe chủ động', 'Đặt câu hỏi', 'Thấu cảm'],
    tools: ['Audio Analyzer', 'EQ Coach'],
    lessons: [
      { title: 'Lắng nghe không phán xét', duration: '18 phút', summary: 'Hiểu tâm lý đối phương' },
    ],
  },
  {
    id: 'dam-phan-win-win',
    title: 'Nghệ thuật Đàm phán & Thuyết phục Harvard (Win-Win)',
    provider: 'SoftSkill AI',
    type: 'Chứng chỉ Chuyên nghiệp',
    category: 'career',
    image: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=700&auto=format&fit=crop&q=80',
    overlayText: 'NEGOTIATION',
    pillText: 'ĐÀM PHÁN WIN - WIN',
    duration: '5 tuần (6 giờ/tuần)',
    modulesCount: 6,
    enrolledCount: '12,890',
    rating: 4.9,
    reviewsCount: '2,150',
    level: 'Trung cấp đến Nâng cao',
    description: 'Chiến lược đàm phán đôi bên cùng có lợi, mở rộng giá trị hợp tác và xử lý phản bác.',
    whatYouWillLearn: ['Nguyên tắc đàm phán dựa trên lợi ích cốt lõi', 'Xây dựng phương án BATNA'],
    skills: ['Đàm phán', 'Thuyết phục', 'Giải quyết mâu thuẫn'],
    tools: ['Negotiation Simulator', 'Role-play AI'],
    lessons: [
      { title: 'Xác định BATNA và ZOPA', duration: '25 phút', summary: 'Chuẩn bị trước đàm phán' },
    ],
  },
  {
    id: 'tu-duy-phan-bien',
    title: 'Tư duy Phản biện & Ra Quyết định dưới Áp lực',
    provider: 'SoftSkill AI',
    type: 'Chuyên ngành Chuyên sâu',
    category: 'thinking',
    image: 'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=700&auto=format&fit=crop&q=80',
    overlayText: 'CRITICAL THINKING',
    pillText: 'TƯ DUY PHẢN BIỆN',
    duration: '4 tuần (5 giờ/tuần)',
    modulesCount: 4,
    enrolledCount: '9,740',
    rating: 4.8,
    reviewsCount: '1,420',
    level: 'Trung cấp',
    description: 'Giải phóng tâm trí khỏi các bẫy ngụy biện, phân tích dữ liệu đa chiều và ra quyết định tự tin.',
    whatYouWillLearn: ['Mô hình 5 Whys và Tư duy nguyên lý gốc', 'Cách lập luận logic'],
    skills: ['Tư duy phản biện', 'Ra quyết định', 'Giải quyết vấn đề'],
    tools: ['Logic Checker', 'Brainstorm Map'],
    lessons: [
      { title: 'Nhận diện ngụy biện phổ biến', duration: '22 phút', summary: '10 bẫy tư duy thường gặp' },
    ],
  },
];
