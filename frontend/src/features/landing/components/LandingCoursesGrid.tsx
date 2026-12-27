import { Link } from 'react-router';
import { useLandingI18n } from '../i18n';
import { CourseCard, type LandingCourseItem } from './LandingCourseCard';
import { usePublicCoursesQuery } from '@/features/learning/api/usePublicCourses';
import { isPublishedCourseVisible } from '@/features/learning/courseVisibility';

const GUTTER_S = 'ps-[clamp(1rem,calc(0.5rem+5.5vw),8rem)]';
const GUTTER_E = 'pe-[clamp(1rem,calc(0.5rem+5.5vw),8rem)]';
const CARD_WIDTH = 'w-[min(82vw,300px)] shrink-0 snap-start sm:w-[340px] lg:w-[380px] xl:w-[425px]';

export function LandingCoursesGrid({ mode = 'teaser' }: { mode?: 'teaser' | 'full' }) {
  const { t } = useLandingI18n();
  const publicCoursesQuery = usePublicCoursesQuery();
  const isTeaser = mode === 'teaser';

  const managedCourses: LandingCourseItem[] = (publicCoursesQuery.data ?? []).map((course) => ({
    id: String(course.id),
    slug: course.slug,
    title: course.title,
    description: course.description ?? 'Luyện tập kỹ năng mềm qua bài học thực hành cùng AI.',
    thumbnail_url: course.cover_image_url || '/course-team.webp',
    moduleCount: course.lessons_count,
    isOpen: course.is_active,
    audience: course.audience,
    level: course.level,
    duration: course.duration,
    objectives: course.objectives,
  }));
  const visibleCourses = managedCourses.filter((course) => isPublishedCourseVisible(course.slug));

  return (
    <section
      id="courses"
      className="relative overflow-x-clip bg-white py-[clamp(3.5rem,7vw,6rem)]"
    >
      <div
        className={
          isTeaser
            ? GUTTER_S
            : 'mx-auto max-w-[1440px] px-[clamp(1rem,calc(0.667rem+2.5vw),3rem)]'
        }
      >
        <div className={`mb-[clamp(2rem,4vw,3rem)] ${isTeaser ? GUTTER_E : ''}`}>
          <div className="mt-2 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end md:gap-8">
            <h2 className="font-display text-ink-1 text-balance text-[clamp(2.25rem,calc(1.2rem+4.8vw),5.5rem)] leading-[0.98] font-medium tracking-[-0.03em] whitespace-pre-line">
              {t('courses:available.heading')}
            </h2>
            <p className="max-w-md text-pretty text-[clamp(1rem,calc(0.92rem+0.35vw),1.125rem)] leading-relaxed text-black/70 md:text-end">
              {t('courses:available.lede')}
            </p>
          </div>
        </div>

        {isTeaser ? (
          <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pe-4 pb-4 [-ms-overflow-style:none] [scrollbar-width:none] sm:gap-5 sm:pe-6 [&::-webkit-scrollbar]:hidden">
            {visibleCourses.map((course) => (
              <div key={course.id} className={CARD_WIDTH}>
                <CourseCard course={course} />
              </div>
            ))}
            {!publicCoursesQuery.isLoading && visibleCourses.length === 0 && (
              <p className="py-10 text-sm text-slate-500">Chưa có khóa học được xuất bản.</p>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,300px),1fr))] gap-[clamp(1rem,2vw,1.5rem)] [&>a]:max-w-[425px]">
            {visibleCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
            {!publicCoursesQuery.isLoading && visibleCourses.length === 0 && (
              <p className="col-span-full py-10 text-center text-sm text-slate-500">
                Chưa có khóa học được xuất bản.
              </p>
            )}
          </div>
        )}
      </div>

      {isTeaser && (
        <div className="mt-[clamp(2rem,4vw,3rem)] flex justify-center px-4">
          <Link
            to="/catalog"
            className="border-ink-1 text-ink-1 hover-fine:hover:bg-ink-1 hover-fine:hover:text-white inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border px-7 py-3 text-base font-normal transition-colors active:scale-[0.98] sm:text-lg forced-colors:border-[ButtonText]"
          >
            <span>{t('common:viewAll')}</span>
            <span aria-hidden="true" className="rtl:-scale-x-100">↗</span>
          </Link>
        </div>
      )}
    </section>
  );
}
