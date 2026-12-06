import { useEffect, useMemo, useState, type SyntheticEvent } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { ArrowLeft, CheckCircle2, CirclePlay, Download, FileText, Headphones, Play } from 'lucide-react';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';

type Lesson = { title: string; duration: string; description: string };
type Section = { title: string; lessons: Lesson[] };
type ReviewQuestion = { type: 'choice' | 'boolean' | 'fill' | 'order'; prompt: string; options: string[]; answer: string | string[] };

const REVIEW_QUESTIONS: ReviewQuestion[] = [
  { type: 'choice', prompt: 'Đâu là bước đầu tiên khi phân tích một vấn đề?', options: ['Xác định câu hỏi cần giải quyết', 'Đưa ra kết luận ngay', 'Chọn ý kiến được nhiều người thích', 'Bỏ qua dữ kiện trái chiều'], answer: 'Xác định câu hỏi cần giải quyết' },
  { type: 'boolean', prompt: 'Một ý kiến được nhiều người tin thì luôn là sự thật.', options: ['Đúng', 'Sai'], answer: 'Sai' },
  { type: 'fill', prompt: 'Hãy điền từ còn thiếu: Tư duy phản biện cần dựa trên _____ thay vì cảm tính.', options: ['bằng chứng', 'may mắn', 'tin đồn'], answer: 'bằng chứng' },
  { type: 'order', prompt: 'Sắp xếp quy trình suy nghĩ phản biện theo đúng thứ tự.', options: ['Kiểm tra bằng chứng', 'Nêu câu hỏi', 'Đưa ra kết luận'], answer: ['Nêu câu hỏi', 'Kiểm tra bằng chứng', 'Đưa ra kết luận'] },
];

function ReviewQuiz({ onComplete }: { onComplete: () => void }) {
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState<string | null>(null);
  const [order, setOrder] = useState<string[]>([]);
  const question = REVIEW_QUESTIONS[questionIndex];
  const isLast = questionIndex === REVIEW_QUESTIONS.length - 1;
  const isReady = question.type === 'order' ? order.length === question.options.length : Boolean(answer);
  const choose = (value: string) => question.type === 'order' ? setOrder((items) => items.includes(value) ? items : [...items, value]) : setAnswer(value);
  const next = () => { if (!isReady) return; if (isLast) onComplete(); else { setQuestionIndex((value) => value + 1); setAnswer(null); setOrder([]); } };
  return <div className="mx-auto w-full max-w-[760px] rounded-[28px] border border-[#bcefed] bg-white p-5 shadow-[0_20px_60px_-35px_rgba(12,181,178,.5)] sm:p-8">
    <div className="mb-6 flex items-center justify-between"><div><p className="text-xs font-black uppercase tracking-[0.18em] text-[#0cb5b2]">Ôn tập bài học</p><h2 className="mt-1 text-xl font-bold text-[#163762]">Câu hỏi {questionIndex + 1} / {REVIEW_QUESTIONS.length}</h2></div><span className="rounded-full bg-[#e8fbfa] px-3 py-1 text-xs font-bold text-[#087f7c]">{Math.round(((questionIndex + 1) / REVIEW_QUESTIONS.length) * 100)}%</span></div>
    <div className="h-2 overflow-hidden rounded-full bg-[#e8fbfa]"><div className="h-full rounded-full bg-[#0cb5b2] transition-all" style={{ width: `${((questionIndex + 1) / REVIEW_QUESTIONS.length) * 100}%` }} /></div>
    <p className="mt-8 text-lg font-bold leading-relaxed text-[#163762]">{question.prompt}</p>
    <div className="mt-6 grid gap-3">{question.options.map((option, index) => { const selected = question.type === 'order' ? order.includes(option) : answer === option; return <button key={option} type="button" onClick={() => choose(option)} className={`flex items-center gap-3 rounded-2xl border p-4 text-left text-sm font-semibold transition ${selected ? 'border-[#0cb5b2] bg-[#e8fbfa] text-[#087f7c] ring-2 ring-[#bcefed]' : 'border-slate-200 bg-white text-slate-700 hover:border-[#8ddbd8]'}`}><span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#effaf9] text-xs font-black text-[#087f7c]">{question.type === 'choice' ? String.fromCharCode(65 + index) : index + 1}</span>{option}</button>; })}</div>
    {question.type === 'order' && order.length > 0 && <p className="mt-4 text-xs font-semibold text-[#5f7895]">Thứ tự đã chọn: {order.join(' → ')}</p>}
    <button type="button" onClick={next} disabled={!isReady} className="mt-8 w-full rounded-full bg-[#0cb5b2] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0aa39f] disabled:cursor-not-allowed disabled:opacity-40">{isLast ? 'Hoàn thành ôn tập' : 'Câu tiếp theo →'}</button>
  </div>;
}

function ResourceLesson({ onComplete }: { onComplete: () => void }) {
  return <div className="mx-auto w-full max-w-[760px] rounded-[28px] border border-[#bcefed] bg-white p-5 shadow-[0_20px_60px_-35px_rgba(12,181,178,.5)] sm:p-8">
    <p className="text-xs font-black uppercase tracking-[0.18em] text-[#0cb5b2]">Tài liệu học tập</p>
    <h2 className="mt-2 text-2xl font-bold text-[#163762]">Nhận diện sự thật, ý kiến và giả định</h2>
    <p className="mt-2 text-sm leading-relaxed text-[#5f7895]">Đọc postcard tóm tắt ngay trên trang hoặc nghe podcast ngắn trước khi chuyển sang bài tiếp theo.</p>
    <article className="mt-7 rounded-2xl border border-[#dce8e4] bg-[#fffdf7] p-5 text-left shadow-inner sm:p-7"><div className="flex items-center justify-between border-b border-[#e7eee8] pb-3"><div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-[#e8fbfa] text-[#0cb5b2]"><FileText className="size-5" /></span><div><p className="text-sm font-bold text-[#163762]">Tóm tắt bài học</p><p className="text-[11px] text-[#71858c]">Postcard đọc nhanh · 2 trang</p></div></div><button type="button" aria-label="Tải tài liệu" className="rounded-full p-2 text-[#0cb5b2] transition hover:bg-[#e8fbfa]"><Download className="size-5" /></button></div><h3 className="mt-5 font-serif text-xl font-bold text-[#253d4a]">Google Cybersecurity Certificate overview</h3><p className="mt-3 text-xs leading-relaxed text-[#52656b]">Hãy phân biệt dữ kiện, ý kiến và giả định trước khi đưa ra kết luận. Một lập luận tốt cần câu hỏi rõ ràng, bằng chứng đáng tin cậy và cách diễn giải minh bạch.</p><h4 className="mt-5 text-sm font-bold text-[#253d4a]">Ba bước ghi nhớ</h4><ol className="mt-2 list-decimal space-y-1 pl-5 text-xs leading-relaxed text-[#52656b]"><li>Xác định điều đang được khẳng định.</li><li>Tìm bằng chứng và kiểm tra nguồn.</li><li>Đối chiếu nhiều góc nhìn trước khi kết luận.</li></ol></article>
    <button type="button" className="group mt-4 flex w-full items-center gap-4 rounded-2xl border border-[#bcefed] bg-[#effaf9] p-4 text-left transition hover:border-[#0cb5b2] hover:bg-[#e8fbfa]"><span className="flex size-11 items-center justify-center rounded-xl bg-white text-[#0cb5b2] shadow-sm"><Headphones className="size-6" /></span><span className="flex-1"><p className="font-bold text-[#163762]">Podcast: Sự thật hay ý kiến?</p><p className="mt-1 text-xs text-[#5f7895]">Âm thanh · 04:35</p></span><Play className="size-5 fill-current text-[#0cb5b2] transition group-hover:scale-110" /></button>
    <button type="button" onClick={onComplete} className="mt-7 w-full rounded-full bg-[#0cb5b2] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#0aa39f]">Đã học xong tài liệu →</button>
  </div>;
}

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
  const navigate = useNavigate();
  const location = useLocation();
  const isLessonRoute = location.pathname.endsWith('/lesson');
  const isCriticalThinking = slug === 'critical-thinking' || !slug;
  const sections = isCriticalThinking ? CRITICAL_THINKING_SECTIONS : CRITICAL_THINKING_SECTIONS;
  const lessons = useMemo(() => sections.flatMap((section) => section.lessons), [sections]);
  const initialLesson = Number(new URLSearchParams(location.search).get('lesson') ?? 0);
  const [selectedIndex, setSelectedIndex] = useState(Number.isFinite(initialLesson) && initialLesson >= 0 ? initialLesson : 0);
  const [completed, setCompleted] = useState<number[]>([]);
  const [isStarted, setIsStarted] = useState(isLessonRoute);
  const [popupIndex, setPopupIndex] = useState<number | null>(null);
  const [showNextButton, setShowNextButton] = useState(false);
  const current = lessons[selectedIndex];
  const currentVideoSrc = isStarted && selectedIndex === 0 ? '/videos/critical-thinking-intro.mp4' : null;
  useEffect(() => {
    setShowNextButton(false);
  }, [selectedIndex, isStarted]);

  const handleVideoEnded = () => {
    setCompleted((items) => items.includes(selectedIndex) ? items : [...items, selectedIndex]);
    const nextIndex = selectedIndex + 1;
    if (nextIndex < lessons.length) {
      setSelectedIndex(nextIndex);
      setIsStarted(false);
      setPopupIndex(nextIndex);
      requestAnimationFrame(() => document.getElementById(`lesson-${nextIndex}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    } else {
      setIsStarted(false);
      setPopupIndex(null);
    }
  };

  const handleVideoProgress = (event: SyntheticEvent<HTMLVideoElement>) => {
    const video = event.currentTarget;
    if (video.duration > 0 && video.currentTime / video.duration >= 1 / 3) setShowNextButton(true);
  };

  useEffect(() => {
    setIsStarted(isLessonRoute);
    if (isLessonRoute) {
      const nextIndex = Number(new URLSearchParams(location.search).get('lesson') ?? 0);
      if (Number.isFinite(nextIndex) && nextIndex >= 0 && nextIndex < lessons.length) setSelectedIndex(nextIndex);
    }
    setPopupIndex(null);
  }, [isLessonRoute, location.search, lessons.length]);

  const lessonItems = useMemo(() => sections.flatMap((section) => section.lessons.map((lesson) => ({ ...lesson, section: section.title }))), [sections]);
  return (
    <StudentPageLayout active="/learning-path" bgClassName="bg-[radial-gradient(circle_at_top_left,_#dff7f4,_white_48%,_#edf7fa)]" maxWidth="max-w-[1500px]">
      <main id="main-content" className="mx-auto w-full max-w-[1500px] px-0 pb-0 pt-0">
        {isStarted ? (
          <div className="pointer-events-none relative h-0 px-2 sm:px-4">
            <button type="button" onClick={() => { setIsStarted(false); setPopupIndex(null); }} aria-label="Quay lại các bài học" className="pointer-events-auto relative z-20 inline-flex size-8 items-center justify-center rounded-full border-2 border-[#0cb5b2] bg-white text-[#163762] transition hover:bg-[#e8fbfa] hover:text-[#0cb5b2]">
              <ArrowLeft className="size-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="mb-4 flex items-center gap-3 px-2 sm:px-4">
            <button type="button" onClick={() => navigate('/learning-path')} aria-label="Quay lại các khóa học" className="inline-flex size-8 items-center justify-center rounded-full border-2 border-[#0cb5b2] bg-white text-[#163762] transition hover:bg-[#e8fbfa] hover:text-[#0cb5b2]"><ArrowLeft className="size-4" aria-hidden="true" /></button>
            <span className="h-4 w-px bg-[#b9d9e5]" aria-hidden="true" />
            <h1 className="font-display text-lg font-semibold tracking-tight text-[#163762] sm:text-xl">Critical Thinking — Tư duy phản biện</h1>
          </div>
        )}
        <div className={isStarted ? 'block' : 'mx-auto w-full max-w-[1100px]'}>
          <aside className={`${isStarted ? 'hidden' : ''} h-fit min-h-[calc(100vh-190px)] overflow-y-auto rounded-[24px] border-0 bg-transparent p-4 shadow-none [scrollbar-color:#9cc8e8_transparent] [scrollbar-width:thin] lg:sticky lg:top-24`}>
            <div className="relative mx-auto max-w-[560px] space-y-2 py-2">
              {lessonItems.map((lesson, index) => {
                const isSelected = index === selectedIndex;
                const isDone = completed.includes(index);
                const isSectionStart = index === 0 || lesson.section !== lessonItems[index - 1]?.section;
                return <div key={lesson.title} className="relative">
                  {isSectionStart && <div className="h-3" aria-hidden="true" />}
                  <div id={`lesson-${index}`} className={`relative transition-transform duration-300 ${popupIndex === index ? 'z-30' : 'z-0'}`} style={{ transform: `translateX(${Math.round(Math.sin(index / 2.5) * 100)}px)` }}>
                  <button type="button" onClick={() => { setSelectedIndex(index); setIsStarted(false); setPopupIndex((currentPopup) => currentPopup === index ? null : index); }} aria-label={lesson.title} aria-current={isSelected ? 'step' : undefined} className="group mx-auto flex w-fit items-center justify-center bg-transparent p-1.5 text-left transition">
                    <span className={`relative z-10 flex size-16 shrink-0 items-center justify-center rounded-full border-4 border-white shadow-md transition ${isSelected ? 'bg-[#0cb5b2] text-white ring-4 ring-[#bcefed]' : isDone ? 'bg-[#7bd6a8] text-white' : 'bg-[#effaf9] text-[#087f7c] group-hover:bg-[#d5f5f3]'}`}>
                      {isDone ? <CheckCircle2 className="size-7" /> : isSelected ? <CirclePlay className="size-7" /> : <span className="text-base font-black">{index + 1}</span>}
                    </span>
                  </button>
                  {popupIndex === index && <div className="absolute left-1/2 top-[72px] z-20 w-[240px] -translate-x-1/2 rounded-[20px] bg-[#0cb5b2] p-4 text-white shadow-xl shadow-[#0cb5b2]/30"><span className="absolute -top-2 left-1/2 size-4 -translate-x-1/2 rotate-45 bg-[#0cb5b2]" aria-hidden="true" /><p className="relative text-sm font-extrabold leading-tight">{lesson.title}</p><p className="relative mt-1 text-xs font-semibold">Bài học {index + 1} / {lessons.length}</p><button type="button" onClick={() => { setSelectedIndex(index); setIsStarted(true); setPopupIndex(null); }} className="relative mt-3 w-full rounded-xl bg-white px-4 py-2.5 text-[11px] font-black uppercase tracking-wide text-[#0cb5b2] shadow-sm transition hover:bg-[#e8fbfa]">Bắt đầu +10 XP</button></div>}
                  </div>
                </div>;
              })}
            </div>
          </aside>

          {isStarted && selectedIndex === 1 ? <section className="mx-auto w-full max-w-[760px] min-w-0"><ReviewQuiz onComplete={handleVideoEnded} /></section> : isStarted && selectedIndex === 2 ? <section className="mx-auto w-full max-w-[760px] min-w-0"><ResourceLesson onComplete={handleVideoEnded} /></section> : isStarted && <section className="mx-auto w-full max-w-[1100px] min-w-0">
            <div className="rounded-[28px] border border-[#0756c9]/10 bg-white shadow-[0_22px_60px_-38px_rgba(7,86,201,.6)]">
              <div className="relative z-10 flex aspect-video items-center justify-center overflow-hidden rounded-t-[28px] bg-gradient-to-br from-[#163762] via-[#0756c9] to-[#0cb5b2] p-1 text-center text-white lg:h-[calc(100vh-140px)] lg:aspect-auto">
                {currentVideoSrc ? (
                  <video className="size-full rounded-md object-contain" controls preload="metadata" onTimeUpdate={handleVideoProgress} onEnded={handleVideoEnded}>
                    <source src={currentVideoSrc} type="video/mp4" />
                    Trình duyệt của bạn không hỗ trợ phát video.
                  </video>
                ) : (
                  <>
                    <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(circle at 20% 20%, white 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
                    <div className="relative"><div className="mx-auto flex size-14 items-center justify-center rounded-full bg-white text-[#0756c9] shadow-xl"><Play className="ml-1 size-6 fill-current" /></div><p className="mt-3 text-xs font-semibold uppercase tracking-[0.16em] text-white/75">{isStarted ? 'Video bài giảng' : 'Sẵn sàng bắt đầu?'}</p><p className="mt-1 text-base font-semibold">{current.title}</p><p className="mt-1 text-xs text-white/75">{isStarted ? 'Video sẽ được kết nối khi có đường dẫn bài giảng chính thức.' : 'Chọn “Bắt đầu bài học” ở lộ trình để mở video.'}</p></div>
                  </>
                )}
              </div>
              <div className="p-2 sm:p-3"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-display text-lg font-semibold tracking-tight text-[#163762] sm:text-xl">{current.title}</h2>{showNextButton && <button type="button" onClick={handleVideoEnded} className="inline-flex items-center gap-2 rounded-full bg-[#0cb5b2] px-3 py-1.5 text-[11px] font-bold text-white transition hover:bg-[#0aa39f]">Bài tiếp theo →</button>}</div></div>
            </div>
          </section>}
        </div>
      </main>
    </StudentPageLayout>
  );
}

export default VideoCoursePage;
