import { Sparkles, Trophy, Users, CheckCircle2, TrendingUp, ShieldCheck } from 'lucide-react';

export function LandingStats() {
  const stats = [
    {
      value: '10,000+',
      label: 'Phiên thuyết trình & luyện tập',
      detail: 'Được ghi nhận và phân tích chi tiết',
      accent: 'text-blue-600',
    },
    {
      value: '98.5%',
      label: 'Học viên tự tin hơn rõ rệt',
      detail: 'Sau 5 phiên luyện tập cùng AI Mentor',
      accent: 'text-emerald-600',
    },
    {
      value: '4.9 / 5.0',
      label: 'Điểm đánh giá từ người học',
      detail: 'Từ sinh viên các trường đại học hàng đầu',
      accent: 'text-amber-500',
    },
    {
      value: '< 3 giây',
      label: 'Tốc độ chấm điểm & phản hồi',
      detail: 'Phân tích đa chiều ngay khi kết thúc bài nói',
      accent: 'text-teal-600',
    },
  ];

  return (
    <section className="relative bg-gradient-to-b from-white via-blue-50/40 to-white py-16 sm:py-24 border-y border-slate-100">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Quote Lead (Inspired by DFL Training LearnShowcase) */}
        <div className="mx-auto max-w-4xl text-center mb-14">
          <p className="text-xl sm:text-2xl lg:text-3xl font-medium text-slate-800 leading-relaxed">
            "Hơn 90% sinh viên cảm thấy run sợ khi bảo vệ đồ án hoặc phỏng vấn việc làm.{' '}
            <span className="font-extrabold text-blue-600">
              SoftSkill AI biến nỗi sợ thành lợi thế cạnh tranh
            </span>{' '}
            thông qua phương pháp mô phỏng thực hành lặp lại có chủ đích."
          </p>
          <div className="mt-6 flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            <span className="h-px w-8 bg-slate-300" />
            <span>Phương pháp Giáo dục Dựa trên Dữ liệu Thực tế</span>
            <span className="h-px w-8 bg-slate-300" />
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((s, idx) => (
            <div
              key={idx}
              className="group relative rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm hover:shadow-md transition-all hover:-translate-y-1"
            >
              <div className="text-3xl sm:text-4xl font-black tracking-tight text-slate-900 flex items-center gap-1">
                <span className={s.accent}>{s.value}</span>
              </div>
              <h3 className="mt-2 text-sm sm:text-base font-bold text-slate-800">
                {s.label}
              </h3>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                {s.detail}
              </p>
            </div>
          ))}
        </div>

        {/* Trust University / Organization Badges */}
        <div className="mt-14 pt-10 border-t border-slate-200/70 text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-slate-400">
            Được tin dùng và đồng hành bởi sinh viên & giảng viên từ các trường
          </span>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-6 sm:gap-12 opacity-75 grayscale hover:grayscale-0 transition-all">
            <span className="text-sm font-extrabold text-slate-700">ĐH Bách Khoa</span>
            <span className="text-sm font-extrabold text-slate-700">ĐH Kinh Tế (UEH)</span>
            <span className="text-sm font-extrabold text-slate-700">ĐH Quốc Gia (VNU)</span>
            <span className="text-sm font-extrabold text-slate-700">ĐH Ngoại Thương (FTU)</span>
            <span className="text-sm font-extrabold text-slate-700">Passerelles numériques VN</span>
          </div>
        </div>
      </div>
    </section>
  );
}
