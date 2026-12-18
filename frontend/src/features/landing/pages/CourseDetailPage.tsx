import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Clock,
  FileText,
  GraduationCap,
  Headphones,
  Layers,
  Lock,
  PenLine,
  PlayCircle,
  Users,
  Video,
} from 'lucide-react';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';
import { BrandMark } from '@/components/layout/BrandMark';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Progress } from '@/components/ui/progress';
import { usePublicCoursesQuery, type PublicCourse } from '@/features/learning/api/usePublicCourses';
import { useCourseQuery } from '@/features/learning/api/useCourse';
import { isPublishedCourseVisible } from '@/features/learning/courseVisibility';
import type { LessonSummary, LessonType } from '@/features/learning/types';

function toList(value?: string | null): string[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed
        .map(String)
        .map((item) => item.trim())
        .filter(Boolean);
    }
  } catch {
    /* Plain text entered by an administrator. */
  }
  return value
    .split(/\r?\n|[,;•]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function LessonIcon({ type, className = 'size-4' }: { type: LessonType; className?: string }) {
  switch (type) {
    case 'video':
      return <Video className={className} aria-hidden="true" />;
    case 'quiz':
      return <ClipboardList className={className} aria-hidden="true" />;
    case 'writing':
      return <PenLine className={className} aria-hidden="true" />;
    case 'postcard':
      return <Headphones className={className} aria-hidden="true" />;
    case 'document':
      return <FileText className={className} aria-hidden="true" />;
    default:
      return <BookOpen className={className} aria-hidden="true" />;
  }
}

function getLessonTypeLabel(type: LessonType): string {
  switch (type) {
    case 'video':
      return 'Video';
    case 'quiz':
      return 'Bài tập';
    case 'writing':
      return 'Thực hành';
    case 'postcard':
      return 'Audio';
    case 'document':
      return 'Tài liệu';
    default:
      return 'Lý thuyết';
  }
}

type MergedSection = {
  id: number;
  title: string;
  subtitle?: string | null;
  lessonsCount: number;
  completedLessons: number;
  lessons: LessonSummary[];
};

function CourseDetailContent({ course, slug }: { course: PublicCourse; slug: string }) {
  const courseQuery = useCourseQuery(slug);
  const objectives = useMemo(() => toList(course.objectives), [course.objectives]);
  const audience = useMemo(() => toList(course.audience), [course.audience]);

  const sections: MergedSection[] = useMemo(() => {
    const publicSections = course.sections ?? [];
    const progressSections = [...(courseQuery.data?.sections ?? [])].sort(
      (a, b) => a.sort_order - b.sort_order,
    );

    if (progressSections.length > 0) {
      return progressSections.map((section) => {
        const lessons = [...(section.lessons ?? [])].sort((a, b) => a.sort_order - b.sort_order);
        const completedLessons =
          section.progress?.completed ??
          lessons.filter((lesson) => lesson.status === 'passed').length;

        return {
          id: section.id,
          title: section.title,
          subtitle: section.subtitle,
          lessonsCount: section.lessons_count || lessons.length,
          completedLessons,
          lessons,
        };
      });
    }

    return publicSections.map((section) => ({
      id: section.id,
      title: section.title,
      subtitle: section.subtitle,
      lessonsCount: section.lessons_count,
      completedLessons: 0,
      lessons: [],
    }));
  }, [course.sections, courseQuery.data?.sections]);

  const [openSectionIds, setOpenSectionIds] = useState<number[]>(() =>
    sections[0] ? [sections[0].id] : [],
  );
  const hasInitializedOpenRef = useRef(sections.length > 0);

  useEffect(() => {
    if (!hasInitializedOpenRef.current && sections.length > 0) {
      hasInitializedOpenRef.current = true;
      setOpenSectionIds([sections[0].id]);
    }
  }, [sections]);

  const summary = courseQuery.data?.summary;
  const totalSections = sections.length || course.sections_count;
  const totalLessons = summary?.total_lessons ?? course.lessons_count;
  const completedLessons = summary?.completed_lessons ?? 0;
  const progressPercentage = summary?.percentage ?? 0;
  const nextLesson = summary?.next_lesson;

  const primaryLearnTo =
    completedLessons > 0 && nextLesson
      ? `/courses/${slug}/learn/lesson?lesson=${nextLesson.id}`
      : `/courses/${slug}/learn`;
  const primaryActionLabel = completedLessons > 0 ? 'Tiếp tục học' : 'Bắt đầu học';

  const allExpanded = sections.length > 0 && openSectionIds.length === sections.length;

  const toggleSection = (sectionId: number) => {
    setOpenSectionIds((prev) =>
      prev.includes(sectionId) ? prev.filter((id) => id !== sectionId) : [...prev, sectionId],
    );
  };

  const toggleAllSections = () => {
    setOpenSectionIds(allExpanded ? [] : sections.map((section) => section.id));
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav aria-label="Điều hướng khóa học" className="flex flex-wrap items-center gap-2 text-sm">
        <Link
          to="/courses"
          className="inline-flex min-h-[44px] items-center gap-1.5 font-medium text-slate-600 transition-colors hover-fine:hover:text-[#1447e6]"
        >
          <ArrowLeft className="size-4 shrink-0 rtl:rotate-180" aria-hidden="true" />
          <span>Tất cả khóa học</span>
        </Link>
        <span aria-hidden="true" className="text-slate-300">
          /
        </span>
        <span className="min-w-0 truncate font-medium text-slate-900">{course.title}</span>
      </nav>

      {/* Main Two-Column Coursera-style Layout */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* Left Main Content */}
        <div className="min-w-0 space-y-6">
          {/* Course Header Card */}
          <section className="rounded-[20px] border border-slate-200/90 bg-white p-4 sm:p-6 lg:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <BrandMark className="h-6 w-6 shrink-0" />
                <span className="text-sm font-semibold text-slate-700">SoftSkill AI</span>
                {course.level && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="text-sm text-slate-500">{course.level}</span>
                  </>
                )}
              </div>

              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs leading-[1.35] font-medium ${
                  course.is_active ? 'bg-[#e8eefd] text-[#0b2a80]' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {course.is_active ? 'Đang mở đăng ký' : 'Sắp mở'}
              </span>
            </div>

            <h1 className="font-display mt-4 text-balance text-[clamp(1.625rem,calc(1.25rem+1.7vw),2.375rem)] font-semibold leading-[1.15] tracking-[-0.02em] text-slate-900">
              {course.title}
            </h1>

            {course.subtitle && (
              <p className="mt-3 text-pretty text-base font-medium leading-relaxed text-slate-800 sm:text-lg">
                {course.subtitle}
              </p>
            )}

            {course.description && (
              <p className="mt-2.5 max-w-3xl text-pretty text-[15px] leading-relaxed text-slate-600 sm:text-base">
                {course.description}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2.5 border-t border-slate-100 pt-5 text-sm text-slate-600">
              {totalSections > 0 && (
                <span className="inline-flex items-center gap-2 tabular-nums">
                  <Layers className="size-4 text-slate-400" aria-hidden="true" />
                  <span>
                    <strong className="font-semibold text-slate-900">{totalSections}</strong> phần
                    học
                  </span>
                </span>
              )}
              <span className="inline-flex items-center gap-2 tabular-nums">
                <BookOpen className="size-4 text-slate-400" aria-hidden="true" />
                <span>
                  <strong className="font-semibold text-slate-900">{totalLessons}</strong> bài học
                </span>
              </span>
              {course.duration && (
                <span className="inline-flex items-center gap-2">
                  <Clock className="size-4 text-slate-400" aria-hidden="true" />
                  <span>{course.duration}</span>
                </span>
              )}
            </div>
          </section>

          {/* Learning Objectives */}
          {objectives.length > 0 && (
            <section
              aria-labelledby="objectives-heading"
              className="rounded-[20px] border border-slate-200/90 bg-white p-4 sm:p-6 lg:p-8"
            >
              <h2
                id="objectives-heading"
                className="font-display text-balance text-[clamp(1.25rem,calc(1.1rem+0.6vw),1.5rem)] font-semibold tracking-tight text-slate-900"
              >
                Bạn sẽ học được gì?
              </h2>
              <ul className="mt-5 grid gap-4 sm:grid-cols-2">
                {objectives.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 text-[15px] leading-relaxed text-slate-700"
                  >
                    <CheckCircle2
                      className="mt-0.5 size-5 shrink-0 text-[#0b2a80]"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Target Audience */}
          {audience.length > 0 && (
            <section
              aria-labelledby="audience-heading"
              className="rounded-[20px] border border-slate-200/90 bg-white p-4 sm:p-6 lg:p-8"
            >
              <div className="flex items-center gap-2.5">
                <Users className="size-5 text-[#1447e6]" aria-hidden="true" />
                <h2
                  id="audience-heading"
                  className="font-display text-balance text-[clamp(1.25rem,calc(1.1rem+0.6vw),1.5rem)] font-semibold tracking-tight text-slate-900"
                >
                  Khóa học phù hợp với ai?
                </h2>
              </div>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {audience.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-[15px] leading-relaxed text-slate-700"
                  >
                    <Check className="mt-0.5 size-4 shrink-0 text-[#1447e6]" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Syllabus / Curriculum Accordion */}
          {sections.length > 0 && (
            <section
              id="course-syllabus"
              aria-labelledby="syllabus-heading"
              className="scroll-mt-24 rounded-[20px] border border-slate-200/90 bg-white p-4 sm:p-6 lg:p-8"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2
                    id="syllabus-heading"
                    className="font-display text-balance text-[clamp(1.25rem,calc(1.1rem+0.6vw),1.5rem)] font-semibold tracking-tight text-slate-900"
                  >
                    Nội dung khóa học
                  </h2>
                  <p className="mt-1 text-sm text-slate-500 tabular-nums">
                    {totalSections} phần học · {totalLessons} bài học
                  </p>
                </div>

                <button
                  type="button"
                  onClick={toggleAllSections}
                  className="inline-flex min-h-[44px] cursor-pointer items-center rounded-lg px-3 text-sm font-medium text-[#1447e6] transition-colors hover-fine:hover:bg-blue-50"
                >
                  {allExpanded ? 'Thu gọn tất cả' : 'Mở rộng tất cả'}
                </button>
              </div>

              <div className="mt-4 divide-y divide-slate-200/80 rounded-2xl border border-slate-200/90">
                {sections.map((section, index) => {
                  const isOpen = openSectionIds.includes(section.id);
                  return (
                    <Collapsible
                      key={section.id}
                      open={isOpen}
                      onOpenChange={() => toggleSection(section.id)}
                    >
                      <CollapsibleTrigger
                        type="button"
                        className="flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-start transition-colors hover-fine:hover:bg-slate-50/80 sm:gap-4 sm:px-5 sm:py-4"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
                            <span>Phần {index + 1}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{section.lessonsCount} bài học</span>
                            {section.completedLessons > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#0b2a80] tabular-nums">
                                  Đã học {section.completedLessons}/{section.lessonsCount}
                                </span>
                              </>
                            )}
                          </div>
                          <h3 className="font-display mt-1 text-base font-semibold text-slate-900 sm:text-lg">
                            {section.title}
                          </h3>
                          {section.subtitle && (
                            <p className="mt-0.5 text-sm text-slate-500">{section.subtitle}</p>
                          )}
                        </div>
                        <ChevronDown
                          className={`size-5 shrink-0 text-slate-400 transition-transform duration-200 ${
                            isOpen ? 'rotate-180 text-slate-700' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </CollapsibleTrigger>

                      <CollapsibleContent className="border-t border-slate-100 bg-slate-50/40 px-4 py-3 sm:px-5">
                        {section.lessons.length > 0 ? (
                          <ul className="divide-y divide-slate-100">
                            {section.lessons.map((lesson, lessonIdx) => {
                              const isLocked = lesson.status === 'locked';
                              const isPassed = lesson.status === 'passed';
                              const lessonHref = `/courses/${slug}/learn/lesson?lesson=${lesson.id}`;

                              const rowInner = (
                                <div className="flex min-h-[48px] items-center justify-between gap-3 py-2.5">
                                  <div className="flex min-w-0 items-center gap-3">
                                    <span
                                      className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
                                        isPassed
                                          ? 'bg-[#e8eefd] text-[#0b2a80]'
                                          : isLocked
                                            ? 'bg-slate-100 text-slate-400'
                                            : 'bg-blue-50 text-[#1447e6]'
                                      }`}
                                    >
                                      {isPassed ? (
                                        <Check className="size-4" aria-hidden="true" />
                                      ) : isLocked ? (
                                        <Lock className="size-4" aria-hidden="true" />
                                      ) : (
                                        <LessonIcon type={lesson.type} className="size-4" />
                                      )}
                                    </span>
                                    <div className="min-w-0">
                                      <p
                                        className={`line-clamp-2 text-sm font-medium ${
                                          isLocked
                                            ? 'text-slate-400'
                                            : 'text-slate-800 hover-fine:group-hover/lesson:text-[#1447e6]'
                                        }`}
                                      >
                                        {lessonIdx + 1}. {lesson.title}
                                      </p>
                                      <p className="text-xs text-slate-500">
                                        {getLessonTypeLabel(lesson.type)} · +{lesson.xp_reward} XP
                                      </p>
                                    </div>
                                  </div>

                                  {!isLocked && (
                                    <PlayCircle
                                      className="size-4 shrink-0 text-slate-400 transition-colors hover-fine:group-hover/lesson:text-[#1447e6]"
                                      aria-hidden="true"
                                    />
                                  )}
                                </div>
                              );

                              return (
                                <li key={lesson.id}>
                                  {isLocked ? (
                                    <div aria-disabled="true" className="px-1">
                                      {rowInner}
                                    </div>
                                  ) : (
                                    <Link
                                      to={lessonHref}
                                      className="group/lesson block rounded-lg px-2 transition-colors hover-fine:hover:bg-white"
                                    >
                                      {rowInner}
                                    </Link>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-3 py-1.5 text-sm text-slate-600">
                            <span>Phần học gồm {section.lessonsCount} bài học tương tác.</span>
                            <Link
                              to={`/courses/${slug}/learn`}
                              className="inline-flex min-h-[44px] shrink-0 items-center font-medium text-[#1447e6] hover:underline"
                            >
                              Vào học →
                            </Link>
                          </div>
                        )}
                      </CollapsibleContent>
                    </Collapsible>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* Right Sticky Course Card */}
        <aside className="rounded-[20px] border border-slate-200/90 bg-white p-4 sm:p-5 lg:sticky lg:top-[88px]">
          <div className="aspect-[16/9] w-full overflow-hidden rounded-[12px] bg-slate-100">
            <img
              src={course.cover_image_url || '/course-team.png'}
              alt={course.title}
              width={640}
              height={360}
              decoding="async"
              className="h-full w-full object-cover"
            />
          </div>

          {summary && totalLessons > 0 && (
            <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
              <div className="flex items-center justify-between gap-2 text-xs font-medium">
                <span className="text-slate-600">Tiến độ của bạn</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {progressPercentage}% ({completedLessons}/{totalLessons} bài)
                </span>
              </div>
              <Progress value={progressPercentage} className="mt-2 h-2" />
              {nextLesson && (
                <p className="mt-2 truncate text-xs text-slate-500">
                  Bài tiếp theo:{' '}
                  <span className="font-medium text-slate-700">{nextLesson.title}</span>
                </p>
              )}
            </div>
          )}

          <div className="mt-4 space-y-2.5">
            <Link
              to={primaryLearnTo}
              className="group inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-transparent bg-[#1447e6] px-5 text-sm font-semibold text-white transition-all duration-150 ease-out hover-fine:hover:-translate-y-px hover-fine:hover:bg-[#0d33b3] active:translate-y-px active:scale-[0.985] forced-colors:border-[ButtonText]"
            >
              <span>{primaryActionLabel}</span>
              <ArrowRight
                className="size-4 transition-transform duration-150 hover-fine:group-hover:translate-x-0.5 rtl:rotate-180"
                aria-hidden="true"
              />
            </Link>

            <a
              href="#course-syllabus"
              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-sm font-medium text-slate-700 transition-colors hover-fine:hover:border-slate-300 hover-fine:hover:bg-slate-50 forced-colors:border-[ButtonText]"
            >
              Xem nội dung khóa học
            </a>
          </div>

          <dl className="mt-5 divide-y divide-slate-100 border-t border-slate-100 text-sm">
            {totalSections > 0 && (
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="flex shrink-0 items-center gap-2 text-slate-500">
                  <Layers className="size-4 text-slate-400" aria-hidden="true" />
                  <span>Cấu trúc</span>
                </dt>
                <dd className="text-end font-medium text-slate-900 tabular-nums">
                  {totalSections} phần học
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-3 py-3">
              <dt className="flex shrink-0 items-center gap-2 text-slate-500">
                <BookOpen className="size-4 text-slate-400" aria-hidden="true" />
                <span>Bài học</span>
              </dt>
              <dd className="text-end font-medium text-slate-900 tabular-nums">
                {totalLessons} bài
              </dd>
            </div>
            {course.duration && (
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="flex shrink-0 items-center gap-2 text-slate-500">
                  <Clock className="size-4 text-slate-400" aria-hidden="true" />
                  <span>Thời lượng</span>
                </dt>
                <dd className="text-end font-medium text-slate-900">{course.duration}</dd>
              </div>
            )}
            {course.level && (
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="flex shrink-0 items-center gap-2 text-slate-500">
                  <GraduationCap className="size-4 text-slate-400" aria-hidden="true" />
                  <span>Trình độ</span>
                </dt>
                <dd className="text-end font-medium text-slate-900">{course.level}</dd>
              </div>
            )}
          </dl>
        </aside>
      </div>
    </div>
  );
}

export function CourseDetailPage() {
  const { slug = '' } = useParams();
  const { data: courses = [], isLoading } = usePublicCoursesQuery();
  const course = courses.find((item) => item.slug === slug && isPublishedCourseVisible(item.slug));

  useEffect(() => {
    document.title = course ? `${course.title} — SoftSkill AI` : 'Khóa học — SoftSkill AI';
    window.scrollTo(0, 0);
  }, [course]);

  return (
    <StudentPageLayout
      active="/courses"
      title={course?.title ?? 'Chi tiết khóa học'}
      maxWidth="max-w-[1420px]"
    >
      {isLoading ? (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-6">
            <div className="h-64 animate-pulse rounded-[20px] border border-slate-200 bg-white" />
            <div className="h-52 animate-pulse rounded-[20px] border border-slate-200 bg-white" />
          </div>
          <div className="h-96 animate-pulse rounded-[20px] border border-slate-200 bg-white" />
        </div>
      ) : course ? (
        <CourseDetailContent course={course} slug={slug} />
      ) : (
        <div className="rounded-[20px] border border-slate-200/90 bg-white px-6 py-20 text-center">
          <h1 className="font-display text-2xl font-semibold text-slate-900 sm:text-3xl">
            Không tìm thấy khóa học
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Khóa học này chưa được xuất bản hoặc đường dẫn không còn tồn tại.
          </p>
          <Link
            to="/courses"
            className="mt-6 inline-flex min-h-[44px] items-center rounded-xl border border-transparent bg-[#1447e6] px-6 text-sm font-semibold text-white transition hover-fine:hover:bg-[#0d33b3] forced-colors:border-[ButtonText]"
          >
            Quay lại danh sách khóa học
          </Link>
        </div>
      )}
    </StudentPageLayout>
  );
}

export default CourseDetailPage;
