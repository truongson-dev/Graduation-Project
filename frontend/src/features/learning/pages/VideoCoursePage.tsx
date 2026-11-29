import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router';
import { CheckCircle2, ChevronDown, CirclePlay, Clock3, LockKeyhole, Play, Sparkles } from 'lucide-react';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';

type Lesson = { title: string; duration: string; description: string };
type Section = { title: string; lessons: Lesson[] };

const CRITICAL_THINKING_SECTIONS: Section[] = [
  { title: 'Giới thiệu', lessons: [{ title: 'Chào mừng đến với khóa học', duration: '06:20', description: 'Top 1 kỹ năng quan trọng mọi thời đại giúp bạn tự tìm kiếm, xác nhận thông tin, lập luận và đưa ra chính kiến.' }] },
  { title: 'Tư duy phản biện là gì?', lessons: [
    { title: 'Tư duy phản biện trong đời sống', duration: '09:40', description: 'Hiểu đúng khái niệm, mục đích và khi nào nên dùng tư duy phản biện.' },
    { title: 'Nhận diện sự thật, ý kiến và giả định', duration: '11:15', description: 'Tách dữ kiện khỏi suy đoán để bắt đầu phân tích một vấn đề rõ ràng.' },
  ] },
  { title: 'Bộ kỹ năng Tư duy phản biện', lessons: [
    { title: 'Đặt câu hỏi làm rõ', duration: '08:50', description: 'Dùng câu hỏi mở để khám phá điều đang bị bỏ sót.' },
    { title: 'Tìm kiếm và kiểm chứng thông tin', duration: '12:05', description: 'Đánh giá nguồn, bằng chứng và mức độ đáng tin cậy của thông tin.' },
    { title: 'Nhận diện thiên kiến nhận thức', duration: '10:30', description: 'Nhận ra những lối tắt của não bộ đang ảnh hưởng đến phán đoán.' },
    { title: 'Đọc hiểu lập luận', duration: '13:20', description: 'Xác định luận điểm, lý do và bằng chứng trong một lập luận.' },
    { title: 'Nhận diện ngụy biện phổ biến', duration: '14:10', description: 'Phân biệt công kích cá nhân, đánh tráo khái niệm và khái quát vội vàng.' },
    { title: 'So sánh nhiều góc nhìn', duration: '09:05', description: 'Mở rộng khung nhìn trước khi kết luận hoặc lựa chọn giải pháp.' },
    { title: 'Lập luận có cấu trúc', duration: '12:45', description: 'Trình bày ý tưởng mạch lạc, có căn cứ và tôn trọng khác biệt.' },
  ] },
  { title: 'Rèn luyện tư duy phản biện', lessons: [
    { title: 'Phân tích một tin tức mỗi ngày', duration: '07:40', description: 'Thực hành kiểm tra nguồn và bằng chứng qua một ví dụ gần gũi.' },
    { title: 'Bài tập 5 Whys tìm nguyên nhân gốc', duration: '10:25', description: 'Đi sâu từ triệu chứng đến nguyên nhân thay vì xử lý phần ngọn.' },
    { title: 'Ra quyết định dưới áp lực', duration: '11:50', description: 'Giữ bình tĩnh, xác định tiêu chí và cân nhắc đánh đổi.' },
    { title: 'Giải quyết vấn đề theo từng bước', duration: '13:00', description: 'Từ xác định vấn đề đến thử nghiệm và đánh giá phương án.' },
    { title: 'Tranh luận để cùng tiến bộ', duration: '08:35', description: 'Phản biện ý tưởng mà không biến cuộc trò chuyện thành đối đầu.' },
    { title: 'Case study: Một quyết định khó', duration: '15:10', description: 'Áp dụng bộ câu hỏi phản biện vào một tình huống thực tế.' },
    { title: 'Thực hành viết lập luận ngắn', duration: '09:45', description: 'Viết một lập luận có luận điểm, bằng chứng và kết luận.' },
    { title: 'Tự đánh giá chất lượng suy nghĩ', duration: '06:55', description: 'Dùng checklist để nhận biết điểm mạnh và điểm cần cải thiện.' },
    { title: 'Bài luyện tập tổng hợp', duration: '16:20', description: 'Kết hợp các kỹ năng trong một thử thách ngắn có phản hồi.' },
  ] },
  { title: 'Tổng kết khoá học', lessons: [{ title: 'Tổng kết và kế hoạch áp dụng', duration: '08:00', description: 'Ôn lại bộ công cụ và chọn một thói quen phản biện để thực hành mỗi ngày.' }] },
];

export function VideoCoursePage() {
  const { slug } = useParams();
  const isCriticalThinking = slug === 'critical-thinking' || !slug;
  const sections = isCriticalThinking ? CRITICAL_THINKING_SECTIONS : CRITICAL_THINKING_SECTIONS;
  const lessons = useMemo(() => sections.flatMap((section) => section.lessons), [sections]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [completed, setCompleted] = useState<number[]>([]);
  const [openSections, setOpenSections] = useState<number[]>(sections.map((_, index) => index));
  const current = lessons[selectedIndex];
  const progress = Math.round((completed.length / lessons.length) * 100);

  const toggleSection = (index: number) => setOpenSections((items) => items.includes(index) ? items.filter((item) => item !== index) : [...items, index]);
  const markComplete = () => setCompleted((items) => items.includes(selectedIndex) ? items : [...items, selectedIndex]);

  let lessonCursor = 0;
  return (
    <StudentPageLayout active="/learning-path" bgClassName="bg-[#f0f5fa]" maxWidth="max-w-[1500px]">
      <main id="main-content" className="mx-auto w-full max-w-[1500px] px-4 pb-16 pt-8 sm:px-8 lg:px-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link to={`/courses/${slug ?? 'critical-thinking'}`} className="text-sm font-semibold text-[#0756c9] hover:underline">← Quay lại thông tin khóa học</Link>
            <p className="mt-4 text-xs font-bold uppercase tracking-[0.18em] text-[#0cb5b2]">KHÓA HỌC VIDEO · TƯ DUY PHẢN BIỆN</p>
            <h1 className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#163762] sm:text-4xl">Critical Thinking — Tư duy phản biện</h1>
          </div>
          <div className="min-w-[230px] rounded-2xl border border-[#0756c9]/15 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-sm font-semibold text-[#163762]"><span>Tiến độ khóa học</span><span>{progress}%</span></div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#e1eaf5]"><div className="h-full rounded-full bg-[#0cb5b2] transition-all" style={{ width: `${Math.max(progress, 5)}%` }} /></div>
            <p className="mt-2 text-xs text-slate-500">{completed.length}/{lessons.length} bước đã hoàn thành</p>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="h-fit rounded-[24px] border border-[#0756c9]/10 bg-white p-3 shadow-[0_18px_50px_-35px_rgba(7,86,201,.55)] lg:sticky lg:top-24">
            <div className="px-3 pb-3 pt-2"><p className="text-xs font-bold uppercase tracking-[0.14em] text-[#0cb5b2]">NỘI DUNG KHÓA HỌC</p><p className="mt-1 text-sm text-slate-500">{lessons.length} bước · video ngắn, học theo tốc độ riêng</p></div>
            <div className="space-y-1">
              {sections.map((section, sectionIndex) => {
                const start = lessonCursor;
                lessonCursor += section.lessons.length;
                const isOpen = openSections.includes(sectionIndex);
                return <div key={section.title} className="overflow-hidden rounded-2xl border border-slate-100">
                  <button type="button" onClick={() => toggleSection(sectionIndex)} className="flex w-full items-center justify-between gap-3 px-3 py-3 text-left text-sm font-bold text-[#163762] hover:bg-[#f0f8ff]"><span>{section.title}</span><ChevronDown className={`size-4 shrink-0 text-[#0756c9] transition-transform ${isOpen ? 'rotate-180' : ''}`} /></button>
                  {isOpen && <div className="border-t border-slate-100 bg-[#fbfdff] p-1.5">{section.lessons.map((lesson, offset) => { const index = start + offset; const isSelected = index === selectedIndex; const isDone = completed.includes(index); return <button key={lesson.title} type="button" onClick={() => setSelectedIndex(index)} className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2.5 text-left transition ${isSelected ? 'bg-[#0756c9] text-white' : 'text-[#163762] hover:bg-[#eaf5ff]'}`}><span className="mt-0.5 shrink-0">{isDone ? <CheckCircle2 className="size-4 text-[#0cb5b2]" /> : isSelected ? <CirclePlay className="size-4" /> : <span className="flex size-4 items-center justify-center rounded-full border border-current text-[9px]">{index + 1}</span>}</span><span className="min-w-0"><span className="block text-xs font-semibold leading-snug">{lesson.title}</span><span className={`mt-1 block text-[11px] ${isSelected ? 'text-white/75' : 'text-slate-500'}`}>{lesson.duration} · Video</span></span></button>; })}</div>}
                </div>;
              })}
            </div>
          </aside>

          <section className="min-w-0">
            <div className="overflow-hidden rounded-[28px] border border-[#0756c9]/10 bg-white shadow-[0_22px_60px_-38px_rgba(7,86,201,.6)]">
              <div className="relative flex aspect-video items-center justify-center overflow-hidden bg-gradient-to-br from-[#163762] via-[#0756c9] to-[#0cb5b2] p-8 text-center text-white"><div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, white 1px, transparent 1px)', backgroundSize: '24px 24px' }} /><div className="relative"><div className="mx-auto flex size-16 items-center justify-center rounded-full bg-white text-[#0756c9] shadow-xl"><Play className="ml-1 size-7 fill-current" /></div><p className="mt-4 text-sm font-semibold uppercase tracking-[0.16em] text-white/75">Video bài giảng</p><p className="mt-1 text-lg font-semibold">{current.title}</p><p className="mt-2 text-sm text-white/75">Video sẽ được kết nối khi có đường dẫn bài giảng chính thức.</p></div></div>
              <div className="p-6 sm:p-8"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#0cb5b2]">BƯỚC {selectedIndex + 1} / {lessons.length}</p><h2 className="font-display mt-2 text-3xl font-semibold tracking-tight text-[#163762]">{current.title}</h2></div><span className="inline-flex items-center gap-1.5 rounded-full bg-[#e9fbfa] px-3 py-1.5 text-xs font-semibold text-[#087f7c]"><Clock3 className="size-3.5" /> {current.duration}</span></div><p className="mt-5 max-w-3xl text-base leading-7 text-slate-600">{current.description}</p><div className="mt-7 grid gap-4 sm:grid-cols-2"><div className="rounded-2xl bg-[#f0f8ff] p-4"><Sparkles className="size-5 text-[#0756c9]" /><p className="mt-2 text-sm font-bold text-[#163762]">Mục tiêu bài học</p><p className="mt-1 text-sm leading-6 text-slate-600">Hiểu khái niệm, quan sát ví dụ và thử áp dụng vào một tình huống thật của bạn.</p></div><div className="rounded-2xl bg-[#e9fbfa] p-4"><LockKeyhole className="size-5 text-[#0cb5b2]" /><p className="mt-2 text-sm font-bold text-[#163762]">Học chủ động</p><p className="mt-1 text-sm leading-6 text-slate-600">Bạn có thể xem lại video, ghi chú và chuyển sang bước tiếp theo bất cứ lúc nào.</p></div></div><div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5"><p className="text-sm text-slate-500">Người hướng dẫn: <span className="font-semibold text-[#163762]">SoftSkill AI</span></p><button type="button" onClick={markComplete} className={`inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-bold text-white transition ${completed.includes(selectedIndex) ? 'bg-[#0cb5b2]' : 'bg-[#0756c9] hover:bg-[#0048bc]'}`}>{completed.includes(selectedIndex) ? <CheckCircle2 className="size-4" /> : null}{completed.includes(selectedIndex) ? 'Đã hoàn thành' : 'Đánh dấu hoàn thành →'}</button></div></div>
            </div>
          </section>
        </div>
      </main>
    </StudentPageLayout>
  );
}

export default VideoCoursePage;
