import { Link } from 'react-router';
import { useLandingI18n } from '../i18n';
import { CourseCard, type LandingCourseItem } from './LandingCourseCard';
import { usePublicCoursesQuery } from '@/features/learning/api/usePublicCourses';
import { isPublishedCourseVisible } from '@/features/learning/courseVisibility';

const GUTTER_L = 'pl-[clamp(1.5rem,11vw,15rem)]';
const GUTTER_R = 'pr-[clamp(1.5rem,11vw,15rem)]';
const CARD_WIDTH = 'w-[280px] shrink-0 snap-start sm:w-[340px] lg:w-[400px] xl:w-[425px]';

export function LandingCoursesGrid({ mode = 'teaser' }: { mode?: 'teaser' | 'full' }) {
  const { t } = useLandingI18n();
  const publicCoursesQuery = usePublicCoursesQuery();
  const isTeaser = mode === 'teaser';

  const managedCourses: LandingCourseItem[] = (publicCoursesQuery.data ?? []).map((course) => ({
    id: String(course.id),
    slug: course.slug,
    title: course.title,
    description: course.description ?? 'Luyện tập kỹ năng mềm qua bài học thực hành cùng AI.',
    thumbnail_url: course.cover_image_url || '/course-team.png',
    moduleCount: course.lessons_count,
    isOpen: course.is_active,
    audience: course.audience,
    level: course.level,
    duration: course.duration,
    objectives: course.objectives,
  }));
  const visibleCourses = managedCourses.filter((course) => isPublishedCourseVisible(course.slug));

  return (
    <section id="courses" className="relative overflow-hidden bg-white py-16 sm:py-24">
      <div className={GUTTER_L}>
        <div className={`mb-12 ${GUTTER_R}`}>
          <div className="mt-4 flex flex-wrap items-start justify-between gap-6">
            <h2 className="font-display text-ink-1 text-5xl font-medium tracking-tight whitespace-pre-line sm:text-7xl lg:text-[100px] lg:leading-[0.95]">
              {t('courses:available.heading')}
            </h2>
            <p className="max-w-md text-lg text-black/70 sm:text-right">
              {t('courses:available.lede')}
            </p>
          </div>
        </div>

        {isTeaser ? (
          <div className="flex snap-x gap-5 overflow-x-auto pr-6 pb-4 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {visibleCourses.map((course) => (
              <div key={course.id} className={CARD_WIDTH}>
                <CourseCard course={course} />
              </div>
            ))}
            {!publicCoursesQuery.isLoading && visibleCourses.length === 0 && <p className="py-10 text-sm text-slate-500">Chưa có khóa học được xuất bản.</p>}
          </div>
        ) : (
          <div className={`${GUTTER_R} grid gap-6 sm:grid-cols-2 lg:grid-cols-4`}>
            {visibleCourses.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
            {!publicCoursesQuery.isLoading && visibleCourses.length === 0 && <p className="col-span-full py-10 text-center text-sm text-slate-500">Chưa có khóa học được xuất bản.</p>}
          </div>
        )}
      </div>

      {isTeaser && (
        <div className="mt-12 flex justify-center">
          <Link
            to="/courses"
            className="border-ink-1 text-ink-1 hover:bg-ink-1 inline-flex items-center gap-2 rounded-full border px-7 py-3 text-lg font-normal transition-colors hover:text-white"
          >
            {t('common:viewAll')} <span aria-hidden>↗</span>
          </Link>
        </div>
      )}
    </section>
  );
}
