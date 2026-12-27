import React, { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Tabs } from '@base-ui/react/tabs';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient, endpoints, getApiError } from '@/core/api/client';
import { toast } from '@/components/ui/sonner';
import { cn } from '@/core/utils/cn';
import { ArrowRight, BookOpen, Clock, Layers } from 'lucide-react';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';
import { BrandMark } from '@/components/layout/BrandMark';
import { AppIcon as Icon } from '@/components/layout/AppIcon';
import { usePublicCoursesQuery } from '../api/usePublicCourses';
import {
  useStudentDashboardQuery,
  type StudentDashboardCourseProgress,
  type StudentDashboardData,
} from '../api/useStudentDashboard';
import { isPublishedCourseVisible } from '../courseVisibility';
import { GamificationSidebar } from '../components/GamificationSidebar';

type CatalogCourseItem = {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  description: string;
  thumbnailUrl: string;
  sectionsCount: number;
  lessonsCount: number;
  level?: string | null;
  duration?: string | null;
  progress?: StudentDashboardCourseProgress;
};

export const StudentCoursesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const scope = searchParams.get('tab') === 'mine' ? 'mine' : 'all';
  const catalogQuery = usePublicCoursesQuery();
  const { data: publicCourses = [] } = catalogQuery;
  const dashboardQuery = useStudentDashboardQuery(14);
  const queryClient = useQueryClient();
  const registration = useMutation({
    mutationFn: async (course: CatalogCourseItem) => {
      await apiClient.post(endpoints.learning.enrollCourse(course.slug));
    },
    onSuccess: (_data, course) => {
      queryClient.setQueriesData<StudentDashboardData>(
        { queryKey: ['learning', 'dashboard'] },
        (data) =>
          data
            ? {
                ...data,
                courses_progress: data.courses_progress.map((progress) =>
                  progress.slug === course.slug ? { ...progress, is_enrolled: true } : progress,
                ),
              }
            : data,
      );
      void queryClient.invalidateQueries({ queryKey: ['learning', 'dashboard'] });
      toast.success('Đã đăng ký khóa học');
    },
    onError: (error) =>
      toast.error(getApiError(error, 'Không thể đăng ký. Vui lòng thử lại.').message),
  });

  const changeScope = (value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (value === 'mine') {
      next.set('tab', 'mine');
    } else {
      next.delete('tab');
    }
    setSearchParams(next, { replace: true });
  };

  const visibleCourses: CatalogCourseItem[] = useMemo(
    () =>
      publicCourses
        .filter((course) => isPublishedCourseVisible(course.slug))
        .map((course) => ({
          id: String(course.id),
          slug: course.slug,
          title: course.title,
          subtitle: course.subtitle,
          description: course.description ?? 'Luyện tập kỹ năng mềm qua bài học thực hành cùng AI.',
          thumbnailUrl: course.cover_image_url || '/course-team.webp',
          sectionsCount: course.sections_count ?? course.sections?.length ?? 0,
          lessonsCount: course.lessons_count,
          level: course.level,
          duration: course.duration,
        })),
    [publicCourses],
  );

  const catalogWithProgress = useMemo(() => {
    const progressBySlug = new Map(
      (dashboardQuery.data?.courses_progress ?? [])
        .filter(
          (course) =>
            course.is_enrolled ||
            course.completed_lessons > 0 ||
            course.sections.some((section) => section.average_best_score != null),
        )
        .map((course) => [course.slug, course]),
    );

    return visibleCourses.map((course) => ({
      ...course,
      progress: progressBySlug.get(course.slug),
    }));
  }, [dashboardQuery.data, visibleCourses]);

  const isMine = scope === 'mine';
  const courses = isMine
    ? catalogWithProgress.filter((course) => course.progress)
    : catalogWithProgress;
  const fitViewport = isMine && courses.length <= 1;
  const courseGridClass = isMine
    ? cn(
        'grid grid-cols-[repeat(auto-fit,minmax(min(100%,290px),1fr))] gap-[clamp(1rem,2vw,1.5rem)]',
        fitViewport && 'xl:flex-1',
      )
    : 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,264px),1fr))] gap-4';
  const failedQuery = catalogQuery.isError
    ? catalogQuery
    : dashboardQuery.isError
      ? dashboardQuery
      : null;
  const isLoading = catalogQuery.isLoading || dashboardQuery.isLoading;

  const courseContent = (
    <>
      {isLoading ? (
        <div className={courseGridClass}>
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
      ) : failedQuery ? (
        <div
          className={cn(
            'flex flex-col items-center justify-center rounded-[16px] border border-rose-200/80 bg-white p-6 text-center sm:p-10',
            fitViewport && 'xl:flex-1',
          )}
        >
          <Icon name="error" className="mb-2 text-4xl text-rose-500" />
          <p className="text-base font-semibold text-slate-900">Không thể tải danh sách khóa học</p>
          <p className="mt-1 max-w-md text-pretty text-sm text-slate-600">
            {(failedQuery.error as Error)?.message ||
              'Vui lòng kiểm tra lại kết nối mạng hoặc thử lại sau.'}
          </p>
          <button
            type="button"
            onClick={() => void failedQuery.refetch()}
            className="mt-5 inline-flex min-h-[44px] cursor-pointer items-center rounded-xl border border-transparent bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover-fine:hover:bg-primary-2 active:scale-[0.985] forced-colors:border-[ButtonText]"
          >
            Thử lại
          </button>
        </div>
      ) : courses.length === 0 ? (
        <div
          className={cn(
            'flex flex-col items-center justify-center rounded-[16px] border border-dashed border-slate-300 bg-white px-6 py-14 text-center',
            fitViewport && 'xl:flex-1',
          )}
        >
          <Icon name="school" className="mb-2 text-4xl text-slate-400" />
          <p className="text-base font-semibold text-slate-900">
            {isMine ? 'Bạn chưa có khóa học đang học' : 'Chưa có khóa học được xuất bản'}
          </p>
          <p className="mt-1 text-pretty text-sm text-slate-500">
            {isMine
              ? 'Các khóa học đã đăng ký hoặc đã học sẽ xuất hiện tại đây.'
              : 'Các khóa học mới sẽ sớm được cập nhật tại đây.'}
          </p>
          {isMine && (
            <button
              type="button"
              onClick={() => changeScope('all')}
              className="mt-4 min-h-11 cursor-pointer rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-2"
            >
              Khám phá khóa học
            </button>
          )}
        </div>
      ) : (
        <div className={courseGridClass}>
          {courses.map((course) => {
            const learnPath = `/courses/${course.slug}/learn`;
            const detailPath = `/courses/${course.slug}`;
            const metaTokens = [course.level].filter(Boolean);
            const hasStarted =
              !!course.progress &&
              (course.progress.completed_lessons > 0 ||
                course.progress.sections.some((section) => section.average_best_score != null));
            const learnLabel =
              course.progress?.percentage === 100
                ? 'Ôn tập'
                : hasStarted
                  ? 'Tiếp tục học'
                  : 'Bắt đầu học';

            return (
              <div key={course.id} className="@container">
                <article
                  className={cn(
                    'group flex h-full flex-col rounded-[16px] border border-slate-200/90 bg-white transition-[transform,border-color,box-shadow] duration-200 ease-out hover-fine:hover:-translate-y-0.5 hover-fine:hover:border-slate-300 hover-fine:hover:shadow-[0_14px_28px_-16px_rgba(15,23,42,0.14)] touch-coarse:active:scale-[0.99]',
                    isMine
                      ? 'p-[clamp(1rem,3.5cqi,1.25rem)] @lg:flex-row @lg:items-stretch @lg:gap-5'
                      : 'p-3 sm:p-4',
                  )}
                >
                  <Link
                    to={`/courses/${course.slug}`}
                    tabIndex={-1}
                    aria-hidden="true"
                    className={cn(
                      'block aspect-[16/9] w-full shrink-0 overflow-hidden rounded-[10px] bg-slate-100',
                      isMine && '@lg:aspect-auto @lg:w-[36%] @lg:max-w-[320px] @lg:self-stretch',
                    )}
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

                  <div
                    className={cn('mt-3 flex min-w-0 flex-1 flex-col', isMine && 'mt-4 @lg:mt-0')}
                  >
                    {/* Provider / Track Row (Coursera pattern) */}
                    <div className="flex items-center justify-between gap-2 text-[13px]">
                      <div className="flex min-w-0 items-center gap-2">
                        {isMine && <BrandMark className="h-5 w-5 shrink-0" />}
                        <span
                          className="truncate font-medium text-slate-600"
                          title={course.subtitle || 'SoftSkill AI'}
                        >
                          {course.subtitle || 'SoftSkill AI'}
                        </span>
                      </div>
                    </div>

                    <h2 className="font-display mt-2.5 text-balance text-lg font-semibold leading-snug text-slate-900">
                      <Link
                        to={isMine ? learnPath : detailPath}
                        className="transition-colors duration-150 hover-fine:hover:text-brand-600 focus-visible:outline-none focus-visible:underline"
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
                    <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] text-slate-500">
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

                    {isMine && course.progress && (
                      <div className="mt-4 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs font-medium text-brand-800">
                          <span>
                            Đã học {course.progress.completed_lessons}/
                            {course.progress.total_lessons} bài
                          </span>
                          <span className="font-semibold tabular-nums">
                            {course.progress.percentage}%
                          </span>
                        </div>
                        <div
                          role="progressbar"
                          aria-label={`Tiến độ ${course.title}`}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-valuenow={course.progress.percentage}
                          className="h-1.5 overflow-hidden rounded-full bg-brand-100"
                        >
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{
                              width: `${Math.min(100, Math.max(0, course.progress.percentage))}%`,
                            }}
                          />
                        </div>
                      </div>
                    )}
                    <div className="mt-auto pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                        <Link
                          to={detailPath}
                          className="-ms-2 inline-flex min-h-[44px] items-center rounded-lg px-2 text-[13px] font-medium text-slate-600 transition-colors hover-fine:hover:text-slate-900"
                        >
                          Xem chi tiết
                        </Link>
                        {course.progress ? (
                          <Link
                            to={learnPath}
                            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover-fine:hover:bg-primary-2 focus-visible:outline-2 focus-visible:outline-brand-600"
                          >
                            <span>{learnLabel}</span>
                            <ArrowRight className="size-3.5" aria-hidden="true" />
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() => registration.mutate(course)}
                            disabled={registration.isPending}
                            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-primary px-3 text-[13px] font-semibold text-primary-foreground transition-colors hover-fine:hover:bg-primary-2 focus-visible:outline-2 focus-visible:outline-brand-600 disabled:cursor-wait disabled:opacity-70"
                          >
                            <span>
                              {registration.isPending && registration.variables?.id === course.id
                                ? 'Đang đăng ký…'
                                : 'Đăng ký học'}
                            </span>
                            <ArrowRight className="size-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      )}
    </>
  );

  return (
    <StudentPageLayout active="/courses" title="Khóa học" maxWidth="max-w-none">
      <div
        className={cn(
          'grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]',
          fitViewport && 'xl:min-h-[calc(100dvh-84px-2.5rem)] xl:items-stretch',
        )}
      >
        <section
          aria-label="Danh sách khóa học"
          className={cn('min-w-0', fitViewport && 'xl:flex xl:flex-col')}
        >
          <h1 className="sr-only">Khóa học</h1>
          <Tabs.Root
            value={scope}
            onValueChange={changeScope}
            className={cn(fitViewport && 'xl:flex xl:flex-1 xl:flex-col')}
          >
            <Tabs.List className="course-scope-tabs" aria-label="Danh mục khóa học">
              <span
                aria-hidden="true"
                className="course-scope-selection"
                style={{ transform: `translateX(${isMine ? 0 : 100}%)` }}
              />
              <Tabs.Tab value="mine" className="course-scope-tab">
                Khóa học của tôi
              </Tabs.Tab>
              <Tabs.Tab value="all" className="course-scope-tab">
                Tất cả khóa học
              </Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel
              className={cn('mt-5 outline-none', fitViewport && 'xl:flex xl:flex-1 xl:flex-col')}
              value="mine"
            >
              {isMine && courseContent}
            </Tabs.Panel>
            <Tabs.Panel className="mt-5 outline-none" value="all">
              {!isMine && courseContent}
            </Tabs.Panel>
          </Tabs.Root>
        </section>

        <GamificationSidebar stretch={fitViewport} />
      </div>
    </StudentPageLayout>
  );
};
