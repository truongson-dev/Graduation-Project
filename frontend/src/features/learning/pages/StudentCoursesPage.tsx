import React, { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, BookOpen, Clock, Layers, Search } from 'lucide-react';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';
import { BrandMark } from '@/components/layout/BrandMark';
import { AppIcon as Icon } from '@/components/layout/AppIcon';
import { usePublicCoursesQuery } from '../api/usePublicCourses';
import { isPublishedCourseVisible } from '../courseVisibility';
import { GamificationSidebar } from '../components/GamificationSidebar';

type StatusFilter = 'all' | 'open' | 'upcoming';

type CatalogCourseItem = {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  description: string;
  thumbnailUrl: string;
  sectionsCount: number;
  lessonsCount: number;
  isOpen: boolean;
  audience?: string | null;
  level?: string | null;
  duration?: string | null;
};

export const StudentCoursesPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const { data: publicCourses = [], isLoading, isError, error, refetch } = usePublicCoursesQuery();

  const visibleCourses: CatalogCourseItem[] = useMemo(
    () =>
      publicCourses
        .filter((course) => isPublishedCourseVisible(course.slug))
        .map((course) => ({
          id: String(course.id),
          slug: course.slug,
          title: course.title,
          subtitle: course.subtitle,
          description:
            course.description ?? 'Luyện tập kỹ năng mềm qua bài học thực hành cùng AI.',
          thumbnailUrl: course.cover_image_url || '/course-team.png',
          sectionsCount: course.sections_count ?? course.sections?.length ?? 0,
          lessonsCount: course.lessons_count,
          isOpen: course.is_active,
          audience: course.audience,
          level: course.level,
          duration: course.duration,
        })),
    [publicCourses],
  );

  const openCount = useMemo(
    () => visibleCourses.filter((course) => course.isOpen).length,
    [visibleCourses],
  );
  const upcomingCount = visibleCourses.length - openCount;

  const filteredCourses = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return visibleCourses.filter((course) => {
      if (statusFilter === 'open' && !course.isOpen) return false;
      if (statusFilter === 'upcoming' && course.isOpen) return false;
      if (!query) return true;
      return [course.title, course.subtitle, course.description, course.audience, course.level]
        .filter(Boolean)
        .some((field) => field!.toLowerCase().includes(query));
    });
  }, [searchTerm, statusFilter, visibleCourses]);

  const totalLessons = useMemo(
    () => visibleCourses.reduce((sum, course) => sum + (course.lessonsCount || 0), 0),
    [visibleCourses],
  );

  const filterTabs: Array<{ id: StatusFilter; label: string; count: number }> = [
    { id: 'all', label: 'Tất cả', count: visibleCourses.length },
    { id: 'open', label: 'Đang mở', count: openCount },
    ...(upcomingCount > 0
      ? [{ id: 'upcoming' as const, label: 'Sắp mở', count: upcomingCount }]
      : []),
  ];

  return (
    <StudentPageLayout active="/courses" title="Khóa học" maxWidth="max-w-[1420px]">
      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-labelledby="catalog-heading" className="min-w-0">
          {/* Catalog Header & Coursera-style Search + Filter Toolbar */}
          <div className="mb-6 flex flex-col gap-4 border-b border-slate-200/80 pb-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="min-w-0">
                <h1
                  id="catalog-heading"
                  className="font-display text-balance text-[clamp(1.5rem,calc(1.2rem+1.2vw),1.875rem)] leading-[1.15] font-semibold tracking-[-0.02em] text-slate-900"
                >
                  Các khóa học hiện có
                </h1>
                <p className="mt-1.5 text-sm text-slate-600 tabular-nums">
                  {visibleCourses.length} khóa học · {totalLessons} bài học thực hành kỹ năng mềm
                </p>
              </div>

              <label className="relative w-full sm:w-72">
                <Search
                  className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Tìm khóa học theo tên, kỹ năng..."
                  aria-label="Tìm khóa học"
                  className="min-h-[44px] h-11 w-full rounded-xl border border-slate-200 bg-white ps-10 pe-4 text-base sm:text-sm text-slate-800 outline-none transition duration-150 focus:border-[#1447e6] focus:ring-3 focus:ring-[#1447e6]/15"
                />
              </label>
            </div>

            {filterTabs.length > 1 && (
              <div
                className="flex flex-wrap items-center gap-2"
                role="tablist"
                aria-label="Lọc trạng thái khóa học"
              >
                {filterTabs.map((tab) => {
                  const selected = statusFilter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setStatusFilter(tab.id)}
                      className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border px-4 text-[13px] font-medium transition-colors duration-150 ${
                        selected
                          ? 'border-[#1447e6] bg-[#1447e6] text-white forced-colors:border-[ButtonText]'
                          : 'border-slate-200 bg-white text-slate-700 hover-fine:hover:border-slate-300 hover-fine:hover:bg-slate-50'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`tabular-nums text-xs ${
                          selected ? 'text-white/85' : 'text-slate-400'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {isLoading ? (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,290px),1fr))] gap-[clamp(1rem,2vw,1.5rem)]">
              {[0, 1].map((item) => (
                <div
                  key={item}
                  className="flex flex-col rounded-[16px] border border-slate-200/80 bg-white p-4"
                >
                  <div className="aspect-[16/9] w-full animate-pulse rounded-[10px] bg-slate-100" />
                  <div className="mt-4 h-4 w-28 animate-pulse rounded bg-slate-100" />
                  <div className="mt-3 h-5 w-3/4 animate-pulse rounded bg-slate-100" />
                  <div className="mt-2 h-4 w-full animate-pulse rounded bg-slate-100" />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center justify-center rounded-[16px] border border-rose-200/80 bg-white p-6 text-center sm:p-10">
              <Icon name="error" className="mb-2 text-4xl text-rose-500" />
              <p className="text-base font-semibold text-slate-900">
                Không thể tải danh sách khóa học
              </p>
              <p className="mt-1 max-w-md text-pretty text-sm text-slate-600">
                {(error as Error)?.message ||
                  'Vui lòng kiểm tra lại kết nối mạng hoặc thử lại sau.'}
              </p>
              <button
                type="button"
                onClick={() => refetch()}
                className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-transparent bg-[#1447e6] px-5 text-sm font-semibold text-white transition hover-fine:hover:bg-[#0d33b3] active:scale-[0.985] forced-colors:border-[ButtonText]"
              >
                Thử lại
              </button>
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-[16px] border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <Icon name="school" className="mb-2 text-4xl text-slate-400" />
              <p className="text-base font-semibold text-slate-900">
                {searchTerm.trim() || statusFilter !== 'all'
                  ? 'Không tìm thấy khóa học phù hợp'
                  : 'Chưa có khóa học được xuất bản'}
              </p>
              <p className="mt-1 text-pretty text-sm text-slate-500">
                {searchTerm.trim() || statusFilter !== 'all'
                  ? 'Hãy thử từ khóa khác hoặc đặt lại bộ lọc.'
                  : 'Các khóa học mới sẽ sớm được cập nhật tại đây.'}
              </p>
              {(searchTerm.trim() || statusFilter !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setStatusFilter('all');
                  }}
                  className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-slate-200 bg-white px-5 text-sm font-medium text-slate-700 transition hover-fine:hover:border-slate-300 hover-fine:hover:bg-slate-50"
                >
                  Đặt lại bộ lọc
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,290px),1fr))] gap-[clamp(1rem,2vw,1.5rem)]">
              {filteredCourses.map((course) => {
                const learnPath = `/courses/${course.slug}/learn`;
                const detailPath = `/courses/${course.slug}`;
                const metaTokens = [course.level, course.duration].filter(Boolean);

                return (
                  <div key={course.id} className="@container">
                    <article className="group flex h-full flex-col rounded-[16px] border border-slate-200/90 bg-white p-[clamp(1rem,3.5cqi,1.25rem)] transition-[transform,border-color,box-shadow] duration-200 ease-out @lg:flex-row @lg:items-stretch @lg:gap-5 hover-fine:hover:-translate-y-0.5 hover-fine:hover:border-slate-300 hover-fine:hover:shadow-[0_14px_28px_-16px_rgba(15,23,42,0.14)] touch-coarse:active:scale-[0.99]">
                      <Link
                        to={`/courses/${course.slug}`}
                        tabIndex={-1}
                        aria-hidden="true"
                        className="block aspect-[16/9] w-full shrink-0 overflow-hidden rounded-[10px] bg-slate-100 @lg:aspect-auto @lg:w-64 @lg:self-stretch"
                      >
                        <img
                          src={course.thumbnailUrl}
                          alt=""
                          width={640}
                          height={360}
                          loading="lazy"
                          decoding="async"
                          className="h-full w-full object-cover transition-transform duration-500 ease-out hover-fine:group-hover:scale-[1.03]"
                        />
                      </Link>

                      <div className="mt-4 flex min-w-0 flex-1 flex-col @lg:mt-0">
                        {/* Provider / Track Row (Coursera pattern) */}
                        <div className="flex items-center justify-between gap-2 text-[13px]">
                          <div className="flex min-w-0 items-center gap-2">
                            <BrandMark className="h-5 w-5 shrink-0" />
                            <span className="truncate font-medium text-slate-600">
                              {course.subtitle || 'SoftSkill AI'}
                            </span>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-1 text-[12px] leading-[1.35] font-medium ${
                              course.isOpen
                                ? 'bg-[#e8eefd] text-[#0b2a80]'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {course.isOpen ? 'Đang mở' : 'Sắp mở'}
                          </span>
                        </div>

                        <h2 className="font-display mt-2.5 text-balance text-lg font-semibold leading-snug text-slate-900">
                          <Link
                            to={learnPath}
                            className="transition-colors duration-150 hover-fine:hover:text-[#1447e6] focus-visible:outline-none focus-visible:underline"
                          >
                            {course.title}
                          </Link>
                        </h2>

                        <p
                          title={course.description}
                          className="mt-2 line-clamp-2 text-pretty text-sm leading-relaxed text-slate-600"
                        >
                          {course.description}
                        </p>

                        {/* Structured Course Facts (Modules · Lessons · Duration · Level) */}
                        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-slate-500">
                          {course.sectionsCount > 0 && (
                            <span className="inline-flex items-center gap-1.5 tabular-nums">
                              <Layers className="size-3.5 text-slate-400" aria-hidden="true" />
                              {course.sectionsCount} phần học
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1.5 tabular-nums">
                            <BookOpen className="size-3.5 text-slate-400" aria-hidden="true" />
                            {course.lessonsCount} bài học
                          </span>
                          {course.duration && (
                            <span className="inline-flex items-center gap-1.5">
                              <Clock className="size-3.5 text-slate-400" aria-hidden="true" />
                              {course.duration}
                            </span>
                          )}
                        </div>

                        {metaTokens.length > 0 && (
                          <p className="mt-2 text-[13px] text-slate-500">{metaTokens.join(' · ')}</p>
                        )}

                        <div className="mt-auto pt-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                            <Link
                              to={detailPath}
                              className="-ms-2 inline-flex min-h-[44px] items-center rounded-lg px-2 text-[13px] font-medium text-slate-600 transition-colors hover-fine:hover:text-slate-900"
                            >
                              Xem chi tiết
                            </Link>
                            <Link
                              to={learnPath}
                              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-transparent bg-[#1447e6] px-4 text-[13px] font-semibold text-white transition-all duration-150 ease-out hover-fine:hover:-translate-y-px hover-fine:hover:bg-[#0d33b3] active:translate-y-px active:scale-[0.985] forced-colors:border-[ButtonText]"
                            >
                              <span>Bắt đầu học</span>
                              <ArrowRight
                                className="size-3.5 transition-transform duration-150 hover-fine:group-hover:translate-x-0.5 rtl:rotate-180"
                                aria-hidden="true"
                              />
                            </Link>
                          </div>
                        </div>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <GamificationSidebar />
      </div>
    </StudentPageLayout>
  );
};
