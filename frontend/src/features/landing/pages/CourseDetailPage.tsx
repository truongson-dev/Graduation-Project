import { useEffect } from 'react';
import { Link, useParams } from 'react-router';
import { I18nProvider } from '../i18n';
import { LandingNavbar } from '../components/LandingNavbar';
import { LandingFooter } from '../components/LandingFooter';
import { ScrollToTopButton } from '../components/ScrollToTopButton';
import { usePublicCoursesQuery, type PublicCourse } from '@/features/learning/api/usePublicCourses';
import { isPublishedCourseVisible } from '@/features/learning/courseVisibility';

function toList(value?: string | null): string[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed.map(String).map((item) => item.trim()).filter(Boolean);
  } catch { /* Plain text entered by an administrator. */ }
  return value.split(/\r?\n|[,;•]/).map((item) => item.trim()).filter(Boolean);
}

function CourseDetailContent({ course, slug }: { course: PublicCourse; slug: string }) {
  const sections = course.sections ?? [];
  const objectives = toList(course.objectives);
  const audience = toList(course.audience);

  return <>
    <section className="relative isolate overflow-hidden bg-[#0756c9] text-white">
      <img src={course.cover_image_url || '/course-team.png'} alt={course.title} className="absolute inset-0 -z-20 h-full w-full object-cover opacity-25" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-[#0756c9]/95 via-[#0756c9]/85 to-[#0cb5b2]/75" />
      <div className="mx-auto max-w-[1200px] px-6 pb-20 pt-28 sm:px-10 sm:pb-28 sm:pt-36">
        <Link to="/courses" className="mb-10 inline-flex rounded-full border border-white/40 px-4 py-2 text-sm text-white/90 transition hover:bg-white/10">← Tất cả khóa học</Link>
        {course.subtitle && <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#86f2e4]">{course.subtitle}</p>}
        <h1 className="font-display mt-5 max-w-4xl text-5xl font-semibold leading-[0.98] tracking-tight sm:text-7xl">{course.title}</h1>
        {course.description && <p className="mt-7 max-w-2xl text-lg leading-relaxed text-white/85 sm:text-xl">{course.description}</p>}
        <div className="mt-10 flex flex-wrap items-center gap-3 text-sm text-white/90">{course.duration && <span className="rounded-full border border-white/35 bg-white/10 px-4 py-2">{course.duration}</span>}{course.level && <span className="rounded-full border border-white/35 bg-white/10 px-4 py-2">{course.level}</span>}<span className="rounded-full border border-white/35 bg-white/10 px-4 py-2">{course.lessons_count} bài học</span></div>
        <Link to={`/courses/${slug}/learn`} className="mt-8 inline-flex items-center rounded-full bg-white px-6 py-3.5 font-semibold text-[#0756c9] shadow-[0_12px_30px_-12px_rgba(0,0,0,.45)] transition hover:-translate-y-0.5 hover:bg-[#e9fbfa]">Bắt đầu học <span aria-hidden="true" className="ml-2">→</span></Link>
      </div>
    </section>
    {(objectives.length > 0 || audience.length > 0) && <section className="mx-auto grid max-w-[1200px] gap-8 px-6 py-16 sm:px-10 lg:grid-cols-[1.15fr_.85fr] lg:py-24">{objectives.length > 0 && <div><p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#0cb5b2]">TỔNG QUAN KHÓA HỌC</p><h2 className="font-display mt-4 text-4xl font-semibold tracking-tight text-ink-1 sm:text-5xl">Bạn sẽ học được gì?</h2><div className="mt-8 grid gap-4 sm:grid-cols-2">{objectives.map((item, index) => <div key={item} className="rounded-[24px] border border-[#0cb5b2]/25 bg-[#e9fbfa] p-5"><span className="text-sm font-bold text-[#0756c9]">{String(index + 1).padStart(2, '0')}</span><p className="mt-3 text-lg font-medium text-ink-1">{item}</p></div>)}</div></div>}{audience.length > 0 && <aside className="rounded-[32px] bg-[#0cb5b2] p-7 text-white sm:p-9"><p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/75">PHÙ HỢP VỚI</p><ul className="mt-6 space-y-4">{audience.map((item) => <li key={item} className="flex gap-3 text-lg"><span className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-[#0756c9]" />{item}</li>)}</ul></aside>}</section>}
    {sections.length > 0 && <section className="bg-[#f0f5fa] px-6 py-16 sm:px-10 sm:py-24"><div className="mx-auto max-w-[1200px]"><p className="text-sm font-semibold uppercase tracking-[0.18em] text-[#0cb5b2]">LỘ TRÌNH HỌC</p><h2 className="font-display mt-4 text-4xl font-semibold tracking-tight text-ink-1 sm:text-5xl">Các phần học trong khóa</h2><div className="mt-10 grid gap-4 md:grid-cols-2">{sections.map((section, index) => <div key={section.id} className="flex items-center gap-5 rounded-[24px] border border-[#0756c9]/15 bg-white p-5"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0756c9] font-semibold text-white">{String(index + 1).padStart(2, '0')}</span><div><span className="text-lg font-medium text-ink-1">{section.title}</span>{section.subtitle && <p className="mt-1 text-sm text-ink-3">{section.subtitle} · {section.lessons_count} bài học</p>}</div></div>)}</div></div></section>}
    <section className="mx-auto max-w-[1200px] px-6 py-16 text-center sm:px-10 sm:py-24"><h2 className="font-display text-4xl font-semibold tracking-tight text-ink-1 sm:text-5xl">Sẵn sàng rèn luyện kỹ năng?</h2><Link to={`/courses/${slug}/learn`} className="mt-8 inline-flex rounded-full bg-[#0756c9] px-7 py-3.5 font-semibold text-white transition hover:bg-[#0048bc]">Bắt đầu luyện tập →</Link></section>
  </>;
}

export function CourseDetailPage() {
  const { slug = '' } = useParams();
  const { data: courses = [], isLoading } = usePublicCoursesQuery();
  const course = courses.find((item) => item.slug === slug && isPublishedCourseVisible(item.slug));
  useEffect(() => { document.title = course ? `${course.title} — SoftSkill AI` : 'Khóa học — SoftSkill AI'; window.scrollTo(0, 0); }, [course]);
  return <I18nProvider><div className="bg-paper text-ink-2 min-h-screen font-sans antialiased"><LandingNavbar /><main>{isLoading ? <div className="mx-auto max-w-[1200px] px-6 py-32 text-center text-slate-500">Đang tải thông tin khóa học…</div> : course ? <CourseDetailContent course={course} slug={slug} /> : <div className="mx-auto max-w-[1200px] px-6 py-32 text-center"><h1 className="font-display text-4xl font-semibold text-ink-1">Không tìm thấy khóa học</h1><Link to="/courses" className="mt-8 inline-flex rounded-full bg-[#0756c9] px-6 py-3 font-semibold text-white">Quay lại danh sách khóa học</Link></div>}</main><LandingFooter /><ScrollToTopButton /></div></I18nProvider>;
}

export default CourseDetailPage;
