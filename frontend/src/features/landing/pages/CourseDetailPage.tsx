import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { I18nProvider } from '../i18n';
import { LandingNavbar } from '../components/LandingNavbar';
import { LandingFooter } from '../components/LandingFooter';
import { ScrollToTopButton } from '../components/ScrollToTopButton';

type CourseDetail = {
  title: string;
  eyebrow: string;
  summary: string;
  image: string;
  modules: string[];
  outcomes: string[];
  audience: string[];
  duration: string;
  level: string;
};

const COURSES: Record<string, CourseDetail> = {
  'presentation-confidence': {
    title: 'Thuyết trình tự tin', eyebrow: 'KỸ NĂNG THUYẾT TRÌNH',
    summary: 'Biến ý tưởng thành câu chuyện rõ ràng, cuốn hút và tự tin trình bày trước lớp, đồng nghiệp hoặc khách hàng.', image: '/course-team.png',
    modules: ['Mở đầu tạo ấn tượng', 'Sắp xếp ý tưởng mạch lạc', 'Giọng nói, ánh mắt và ngôn ngữ cơ thể', 'Xử lý câu hỏi và phản hồi'],
    outcomes: ['Xây dựng dàn ý thuyết trình trong vài phút', 'Nói rõ ràng, tự nhiên và có điểm nhấn', 'Tự tin ứng biến trước các câu hỏi bất ngờ'],
    audience: ['Sinh viên chuẩn bị thuyết trình', 'Người đi làm thường xuyên trình bày ý tưởng', 'Bất kỳ ai muốn nói chuyện tự tin hơn'], duration: '6 modules · học theo tốc độ riêng', level: 'Cơ bản đến thực hành',
  },
  'critical-thinking': {
    title: 'Tư duy phản biện', eyebrow: 'KỸ NĂNG TƯ DUY',
    summary: 'Học cách đặt câu hỏi đúng, kiểm chứng thông tin và đưa ra quyết định có căn cứ trong học tập và công việc.', image: '/course-team.png',
    modules: ['Nhận diện giả định và thiên kiến', 'Đọc hiểu luận điểm và bằng chứng', 'Đặt câu hỏi đào sâu vấn đề', 'Ra quyết định có căn cứ'],
    outcomes: ['Phân biệt dữ kiện, ý kiến và suy đoán', 'Nhìn vấn đề từ nhiều góc độ', 'Trình bày lập luận chặt chẽ, thuyết phục'],
    audience: ['Sinh viên muốn học sâu và học chủ động', 'Người đi làm cần giải quyết vấn đề', 'Nhóm học tập, câu lạc bộ và đội dự án'], duration: '7 modules · bài học ngắn, dễ áp dụng', level: 'Cơ bản đến nâng cao',
  },
  'communication-confidence': {
    title: 'Giao tiếp tự tin', eyebrow: 'KỸ NĂNG GIAO TIẾP',
    summary: 'Luyện lắng nghe chủ động, diễn đạt rõ ràng và xây dựng kết nối tích cực trong mọi cuộc trò chuyện.', image: '/course-team.png',
    modules: ['Lắng nghe để thấu hiểu', 'Diễn đạt ngắn gọn, dễ hiểu', 'Phản hồi tích cực', 'Giao tiếp trong tình huống khó'],
    outcomes: ['Bắt đầu và duy trì cuộc trò chuyện tự nhiên', 'Phản hồi tôn trọng nhưng vẫn rõ ràng', 'Xử lý bất đồng mà không làm đứt kết nối'],
    audience: ['Sinh viên và người mới đi làm', 'Người muốn cải thiện kỹ năng làm việc nhóm', 'Bất kỳ ai muốn giao tiếp gần gũi hơn'], duration: '7 modules · luyện tập theo tình huống', level: 'Phù hợp mọi trình độ',
  },
  'self-management': {
    title: 'Quản trị bản thân', eyebrow: 'KỸ NĂNG PHÁT TRIỂN BẢN THÂN',
    summary: 'Xây dựng thói quen hiệu quả, quản lý thời gian và chủ động phát triển bản thân mỗi ngày.', image: '/course-team.png',
    modules: ['Đặt mục tiêu có thể thực hiện', 'Ưu tiên và quản lý thời gian', 'Tạo thói quen bền vững', 'Theo dõi tiến bộ và điều chỉnh'],
    outcomes: ['Biến mục tiêu lớn thành bước nhỏ', 'Tập trung vào việc quan trọng', 'Duy trì nhịp học tập ổn định'],
    audience: ['Sinh viên muốn học tập chủ động', 'Người đi làm cần cân bằng nhiều mục tiêu', 'Người muốn xây dựng thói quen tốt'], duration: '6 modules · học linh hoạt mỗi ngày', level: 'Cơ bản đến thực hành',
  },
  'questioning-problem-solving': {
    title: 'Đặt câu hỏi & giải quyết vấn đề', eyebrow: 'KỸ NĂNG GIẢI QUYẾT VẤN ĐỀ',
    summary: 'Đặt câu hỏi đúng, nhìn nhận vấn đề đa chiều và tìm ra giải pháp thực tế.', image: '/course-team.png',
    modules: ['Câu hỏi mở và câu hỏi làm rõ', 'Tách vấn đề thành phần nhỏ', 'Tìm nguyên nhân gốc rễ', 'Đánh giá và chọn giải pháp'],
    outcomes: ['Làm rõ điều cần giải quyết trước khi hành động', 'Tạo nhiều phương án thay vì chỉ một đáp án', 'Chọn giải pháp phù hợp với bối cảnh'],
    audience: ['Sinh viên làm bài tập và dự án nhóm', 'Người làm sản phẩm, vận hành hoặc kinh doanh', 'Bất kỳ ai muốn xử lý vấn đề có hệ thống'], duration: '5 modules · tình huống thực tế', level: 'Cơ bản đến thực hành',
  },
};

export function CourseDetailPage() {
  const { slug } = useParams();
  const course = COURSES[slug ?? ''] ?? COURSES['presentation-confidence'];

  useEffect(() => { document.title = `${course.title} — SoftSkill AI`; window.scrollTo(0, 0); }, [course.title]);

  return (
    <I18nProvider>
      <div className="bg-paper text-ink-2 min-h-screen font-sans antialiased">
        <LandingNavbar />
        <main>
          <section className="relative isolate overflow-hidden bg-[#0756c9] text-white">
            <img src={course.image} alt="Sinh viên Việt Nam học kỹ năng mềm" className="absolute inset-0 -z-20 h-full w-full object-cover opacity-25" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#0756c9]/95 via-[#0756c9]/85 to-[#0cb5b2]/75" />
            <div className="mx-auto max-w-[1200px] px-6 pb-20 pt-28 sm:px-10 sm:pb-28 sm:pt-36">
              <Link to="/courses" className="mb-10 inline-flex rounded-full border border-white/40 px-4 py-2 text-sm text-white/90 transition hover:bg-white/10">← Tất cả khóa học</Link>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#86f2e4]">{course.eyebrow}</p>
              <h1 className="font-display mt-5 max-w-4xl text-5xl font-semibold leading-[0.98] tracking-tight sm:text-7xl">{course.title}</h1>
              <p className="mt-7 max-w-2xl text-lg leading-relaxed text-white/85 sm:text-xl">{course.summary}</p>
              <div className="mt-10 flex flex-wrap items-center gap-3 text-sm text-white/90"><span className="rounded-full border border-white/35 bg-white/10 px-4 py-2">{course.duration}</span><span className="rounded-full border border-white/35 bg-white/10 px-4 py-2">{course.level}</span><span className="rounded-full border border-white/35 bg-white/10 px-4 py-2">Video bài giảng · Tiếng Việt</span></div>
              <Link to={`/courses/${slug ?? 'critical-thinking'}/learn`} className="mt-8 inline-flex items-center rounded-full bg-white px-6 py-3.5 font-semibold text-[#0756c9] shadow-[0_12px_30px_-12px_rgba(0,0,0,.45)] transition hover:-translate-y-0.5 hover:bg-[#e9fbfa]">Bắt đầu học <span aria-hidden="true" className="ml-2">→</span></Link>
            </div>
          </section>

          <section className="mx-auto grid max-w-[1200px] gap-8 px-6 py-16 sm:px-10 lg:grid-cols-[1.15fr_.85fr] lg:py-24">
            <div><p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#0cb5b2]">TỔNG QUAN KHÓA HỌC</p><h2 className="font-display mt-4 text-4xl font-semibold tracking-tight text-ink-1 sm:text-5xl">Bạn sẽ học được gì?</h2><div className="mt-8 grid gap-4 sm:grid-cols-2">{course.outcomes.map((outcome, index) => <div key={outcome} className="rounded-[24px] border border-[#0cb5b2]/25 bg-[#e9fbfa] p-5"><span className="text-sm font-bold text-[#0756c9]">0{index + 1}</span><p className="mt-3 text-lg font-medium text-ink-1">{outcome}</p></div>)}</div></div>
            <aside className="rounded-[32px] bg-[#0cb5b2] p-7 text-white sm:p-9"><p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/75">PHÙ HỢP VỚI</p><ul className="mt-6 space-y-4">{course.audience.map((item) => <li key={item} className="flex gap-3 text-lg"><span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-[#0756c9]" />{item}</li>)}</ul></aside>
          </section>

          <section className="bg-[#f0f5fa] px-6 py-16 sm:px-10 sm:py-24"><div className="mx-auto max-w-[1200px]"><p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#0cb5b2]">LỘ TRÌNH HỌC</p><h2 className="font-display mt-4 text-4xl font-semibold tracking-tight text-ink-1 sm:text-5xl">Các module trong khóa</h2><div className="mt-10 grid gap-4 md:grid-cols-2">{course.modules.map((module, index) => <div key={module} className="flex items-center gap-5 rounded-[24px] border border-[#0756c9]/15 bg-white p-5 shadow-[0_10px_30px_-24px_rgba(7,86,201,.6)]"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0756c9] font-semibold text-white">{String(index + 1).padStart(2, '0')}</span><span className="text-lg font-medium text-ink-1">{module}</span></div>)}</div></div></section>
          <section className="mx-auto max-w-[1200px] px-6 py-16 text-center sm:px-10 sm:py-24"><h2 className="font-display text-4xl font-semibold tracking-tight text-ink-1 sm:text-5xl">Sẵn sàng rèn luyện kỹ năng?</h2><p className="mx-auto mt-4 max-w-xl text-lg text-ink-3">Học từng bài ngắn, thực hành ngay và theo dõi tiến bộ của bạn cùng SoftSkill AI.</p><Link to={`/courses/${slug ?? 'critical-thinking'}/learn`} className="mt-8 inline-flex rounded-full bg-[#0756c9] px-7 py-3.5 font-semibold text-white transition hover:bg-[#0048bc]">Bắt đầu luyện tập →</Link></section>
        </main>
        <LandingFooter /><ScrollToTopButton />
      </div>
    </I18nProvider>
  );
}

export default CourseDetailPage;
