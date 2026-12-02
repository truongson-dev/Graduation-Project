import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Sparkles, Send, CheckCircle2, ArrowRight } from 'lucide-react';
import { Link } from 'react-router';

const contactSchema = z.object({
  fullName: z.string().min(2, 'Vui lòng nhập họ và tên của bạn'),
  email: z.string().email('Địa chỉ email không hợp lệ'),
  organization: z.string().min(1, 'Vui lòng nhập trường đại học hoặc đơn vị công tác'),
  interest: z.string().min(1, 'Vui lòng chọn kỹ năng quan tâm'),
  message: z.string().optional(),
});

type ContactFormData = z.infer<typeof contactSchema>;

export function LandingCta() {
  const [isSubmitted, setIsSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      interest: 'Thuyết trình trước hội đồng / Đồ án',
    },
  });

  const onSubmit = async (data: ContactFormData) => {
    // Simulate submission / local save
    await new Promise((resolve) => setTimeout(resolve, 800));
    setIsSubmitted(true);
    reset();
  };

  return (
    <section id="contact" className="relative overflow-hidden bg-gradient-to-b from-[#0a192f] via-[#002b66] to-[#001738] py-20 sm:py-28 text-white">
      {/* Decorative Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 size-[600px] rounded-full bg-blue-500/15 blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left Column: Bold Action Message */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-4 py-1.5 text-xs font-bold text-blue-200 backdrop-blur-md">
              <Sparkles className="size-3.5 text-yellow-300" />
              <span>Khởi đầu Hành trình Tự tin Hôm nay</span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight leading-[1.15]">
              Sẵn sàng làm chủ sân khấu và tỏa sáng trong mọi buổi phỏng vấn?
            </h2>

            <p className="text-sm sm:text-base text-blue-100/80 leading-relaxed max-w-xl">
              Hơn 10,000+ sinh viên đã trải nghiệm và nâng cao điểm số đồ án, kỹ năng đàm phán công việc nhờ SoftSkill AI. Đăng ký tài khoản hoàn toàn miễn phí và bắt đầu ngay phiên luyện tập đầu tiên của bạn!
            </p>

            <div className="pt-2 flex flex-wrap gap-4">
              <Link
                to="/auth"
                className="inline-flex items-center gap-2 rounded-full bg-white hover:bg-slate-100 text-[#002b66] font-extrabold px-7 py-3.5 text-sm shadow-xl hover:scale-[1.02] transition-all"
              >
                <span>Tạo tài khoản miễn phí</span>
                <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>

          {/* Right Column: Interactive Consultation / Lead Form */}
          <div className="lg:col-span-6">
            <div className="rounded-3xl border border-white/15 bg-white/10 p-6 sm:p-8 backdrop-blur-xl shadow-2xl">
              <div className="mb-6">
                <h3 className="text-xl font-bold text-white">
                  Đăng ký Nhận Tư vấn & Lộ trình Cá nhân hóa
                </h3>
                <p className="mt-1 text-xs text-blue-200">
                  Để lại thông tin để nhận tài liệu hướng dẫn thuyết trình và tài khoản trải nghiệm Premium.
                </p>
              </div>

              {isSubmitted ? (
                <div className="rounded-2xl bg-emerald-500/20 border border-emerald-400/40 p-6 text-center space-y-3 animate-in fade-in">
                  <div className="size-12 rounded-full bg-emerald-500 text-white flex items-center justify-center mx-auto text-2xl font-bold">
                    ✓
                  </div>
                  <h4 className="text-base font-bold text-white">
                    Đăng ký thông tin thành công!
                  </h4>
                  <p className="text-xs text-emerald-200">
                    Cảm ơn bạn! Đội ngũ phát triển SoftSkill AI sẽ liên hệ và gửi lộ trình rèn luyện tới email của bạn trong thời gian sớm nhất.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsSubmitted(false)}
                    className="mt-2 text-xs font-bold text-white underline"
                  >
                    Gửi phản hồi khác
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-blue-100 mb-1">
                      Họ và tên của bạn *
                    </label>
                    <input
                      {...register('fullName')}
                      placeholder="VD: Nguyễn Minh Anh"
                      className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm text-white placeholder-blue-200/50 outline-none focus:border-white focus:bg-white/20 transition-all"
                    />
                    {errors.fullName && (
                      <span className="text-[11px] text-rose-300 font-medium mt-1 block">
                        {errors.fullName.message}
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-blue-100 mb-1">
                      Email liên hệ *
                    </label>
                    <input
                      {...register('email')}
                      type="email"
                      placeholder="minhanh@example.com"
                      className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm text-white placeholder-blue-200/50 outline-none focus:border-white focus:bg-white/20 transition-all"
                    />
                    {errors.email && (
                      <span className="text-[11px] text-rose-300 font-medium mt-1 block">
                        {errors.email.message}
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-blue-100 mb-1">
                      Trường đại học / Cơ quan *
                    </label>
                    <input
                      {...register('organization')}
                      placeholder="VD: Đại học Bách Khoa"
                      className="w-full rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-sm text-white placeholder-blue-200/50 outline-none focus:border-white focus:bg-white/20 transition-all"
                    />
                    {errors.organization && (
                      <span className="text-[11px] text-rose-300 font-medium mt-1 block">
                        {errors.organization.message}
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-blue-100 mb-1">
                      Kỹ năng bạn muốn cải thiện nhất *
                    </label>
                    <select
                      {...register('interest')}
                      className="w-full rounded-xl border border-white/20 bg-[#0c244d] px-4 py-2.5 text-sm text-white outline-none focus:border-white transition-all"
                    >
                      <option value="Thuyết trình trước hội đồng / Đồ án">Thuyết trình trước hội đồng / Đồ án</option>
                      <option value="Kỹ năng phỏng vấn theo phương pháp STAR">Kỹ năng phỏng vấn theo phương pháp STAR</option>
                      <option value="Tư duy phản biện & Tranh luận logic">Tư duy phản biện & Tranh luận logic</option>
                      <option value="Giao tiếp & Thuyết phục cấp trên">Giao tiếp & Thuyết phục cấp trên</option>
                    </select>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full mt-4 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-500 to-[#0cb5b2] hover:from-blue-600 hover:to-[#0aa39f] py-3 text-sm font-bold text-white shadow-lg transition-all hover:scale-[1.01] disabled:opacity-50"
                  >
                    <Send className="size-4" />
                    <span>{isSubmitting ? 'Đang gửi thông tin...' : 'Gửi thông tin đăng ký'}</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
