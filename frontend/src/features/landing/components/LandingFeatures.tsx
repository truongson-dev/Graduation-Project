import {
  Eye,
  Mic,
  ShieldCheck,
  Gamepad2,
  Sparkles,
  CheckCircle2,
  Layers,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { Link } from 'react-router';

export function LandingFeatures() {
  const features = [
    {
      icon: Eye,
      iconColor: 'text-blue-600 bg-blue-50 border-blue-200',
      badge: 'Thị giác máy tính (Computer Vision)',
      title: 'MediaPipe Eye & Pose Tracking',
      description:
        'Theo dõi trực tiếp ánh mắt nhìn thẳng vào khán giả, phát hiện việc cúi đầu đọc slide hoặc phân tâm. Đo lường biên độ cử chỉ tay mở giúp bài nói tự nhiên và cuốn hút.',
      points: [
        'Đo tỷ lệ Eye-contact với camera thời gian thực',
        'Phát hiện tư thế khom lưng, khoanh tay hay lệch tâm hình',
        'Cảnh báo nhẹ nhàng trực quan ngay trong lúc luyện tập',
      ],
    },
    {
      icon: Mic,
      iconColor: 'text-teal-600 bg-teal-50 border-teal-200',
      badge: 'Âm học & Ngôn ngữ (Acoustic AI)',
      title: 'Phân tích Giọng nói & Nhịp điệu',
      description:
        'Xử lý sóng âm thanh đa tầng: đo tốc độ phát âm (từ/phút), cao độ, khoảng lặng ngập ngừng và phát hiện chính xác các từ đệm như "à, ừm, thì, là, mà".',
      points: [
        'Đếm chính xác từng lần xuất hiện từ đệm gây mất tập trung',
        'Biểu đồ sóng âm thanh trực quan theo từng slide',
        'Đề xuất tốc độ nói lý tưởng cho từng thể loại bài thuyết trình',
      ],
    },
    {
      icon: ShieldCheck,
      iconColor: 'text-emerald-600 bg-emerald-50 border-emerald-200',
      badge: 'Độ tin cậy & Chống lỗi (Zero-Hallucination)',
      title: 'Bộ lọc Chống Ảo giác Đánh giá',
      description:
        'Hệ thống tích hợp Preflight Guard độc quyền: tiền kiểm tra ngưỡng năng lượng âm thanh speech/non-speech, ngăn chặn hoàn toàn việc AI tự bịa nội dung khi người dùng im lặng.',
      points: [
        'Loại bỏ tình trạng AI chấm điểm sai khi micro không thu được tiếng',
        'Đánh giá chính xác theo tiêu chí Rubric học thuật chuẩn',
        'Đồng bộ ghi chú và nhận xét từ giảng viên hướng dẫn',
      ],
    },
    {
      icon: Gamepad2,
      iconColor: 'text-purple-600 bg-purple-50 border-purple-200',
      badge: 'Phương pháp Gamification',
      title: 'Lộ trình Học & Luyện tập Hàng ngày',
      description:
        'Biến việc rèn luyện kỹ năng mềm thành thói quen thú vị mỗi ngày với bài tập tình huống tương tác (Duolingo style), hệ thống tính điểm XP, huy hiệu và đua top bảng xếp hạng.',
      points: [
        'Dạng bài tập đa dạng: trắc nghiệm, ghép thẻ logic, phản xạ nói',
        'Giữ chuỗi học tập Streak 7 ngày không gián đoạn',
        'Bảng xếp hạng tuần thúc đẩy tinh thần rèn luyện cùng bạn bè',
      ],
    },
  ];

  return (
    <section id="features" className="py-20 sm:py-28 bg-white relative">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 border border-blue-200/80 px-3 py-1 text-xs font-bold text-blue-700 mb-3">
            <Sparkles className="size-3.5" />
            <span>Công nghệ Đột phá</span>
          </div>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#142b50] tracking-tight">
            Sức mạnh AI Đa phương thức nâng tầm năng lực của bạn
          </h2>
          <p className="mt-4 text-base text-slate-600 leading-relaxed">
            Sự kết hợp hoàn hảo giữa thị giác máy tính, xử lý âm thanh thời gian thực và mô hình ngôn ngữ lớn giúp bạn cải thiện toàn diện từ phong thái đến nội dung.
          </p>
        </div>

        {/* 4 Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
          {features.map((f, i) => {
            const IconComponent = f.icon;
            return (
              <div
                key={i}
                className="group relative rounded-3xl border border-slate-200/90 bg-white p-7 sm:p-9 shadow-sm hover:shadow-xl hover:border-blue-300 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-5">
                    <div
                      className={`size-14 rounded-2xl border flex items-center justify-center ${f.iconColor} shadow-xs group-hover:scale-105 transition-transform`}
                    >
                      <IconComponent className="size-7" />
                    </div>
                    <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 bg-slate-50 border border-slate-200/70 rounded-full px-3 py-1">
                      {f.badge}
                    </span>
                  </div>

                  <h3 className="text-xl sm:text-2xl font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    {f.title}
                  </h3>

                  <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                    {f.description}
                  </p>

                  <ul className="mt-6 space-y-2.5 border-t border-slate-100 pt-5">
                    {f.points.map((pt, pIdx) => (
                      <li key={pIdx} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700">
                        <CheckCircle2 className="size-4 text-blue-600 shrink-0 mt-0.5" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-4">
                  <Link
                    to="/auth"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 hover:text-blue-800 transition-colors"
                  >
                    <span>Trải nghiệm tính năng này</span>
                    <ArrowRight className="size-3.5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
