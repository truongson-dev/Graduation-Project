import { Link } from 'react-router';
import { useLandingI18n } from '../i18n';
import { ArrowMark } from './LandingIcons';

export type LandingCourseItem = {
  id: string;
  slug: string;
  title: string;
  description: string;
  thumbnail_url: string;
  thumbnail_position?: string;
  moduleCount: number;
  isOpen: boolean;
  audience?: string | null;
  level?: string | null;
  duration?: string | null;
  objectives?: string | null;
};

const CARD_SHELL =
  '@container group relative flex aspect-[425/507] w-full flex-col overflow-hidden rounded-[clamp(14px,3.2cqw,28px)] border';

function CardMedia({ src, muted = false, position = 'center' }: { src: string; muted?: boolean; position?: string }) {
  return (
    <>
      <img
        src={src}
        alt=""
        style={{ objectPosition: position }}
        className={`absolute inset-0 h-full w-full object-cover ${muted ? 'opacity-60 grayscale' : ''}`}
      />
      <div className="absolute inset-x-0 top-0 h-1/2 bg-[linear-gradient(to_bottom,#ffffff_0%,#ffffff_34%,transparent_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(to_top,#030303_0%,#030303_6%,transparent_100%)]" />
    </>
  );
}

export function CourseCard({ course }: { course: LandingCourseItem }) {
  const { t } = useLandingI18n();

  return (
    <Link to={`/courses/${course.slug}`} className={`${CARD_SHELL} border-[#0055dd]/60`}>
      <CardMedia src={course.thumbnail_url} position={course.thumbnail_position} />

      <div className="relative z-10 flex items-start justify-between p-[6.6cqw]">
        <div className="flex flex-col items-start gap-[1.9cqw]">
          {course.isOpen ? (
            <span className="rounded-full bg-[#0cb5b2] px-[4.7cqw] py-[1.9cqw] text-[4.2cqw] font-normal text-white">
              {t('courses:tile.openEnrolment')}
            </span>
          ) : (
            <span className="text-ink-1 border-ink-1 rounded-full border bg-white/70 px-[4.7cqw] py-[1.9cqw] text-[4.2cqw] font-normal backdrop-blur-sm">
              {t('courses:list.noSeats')}
            </span>
          )}
          {course.moduleCount > 0 && (
            <span className="text-ink-1 border-ink-1 rounded-full border px-[4.7cqw] py-[1.9cqw] text-[4.2cqw] font-normal">
              {t('courses:tile.modules', { count: course.moduleCount })}
            </span>
          )}
        </div>
        <ArrowMark className="text-ink-1 h-[9.4cqw] w-[9.4cqw] shrink-0 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
      </div>

      <div className="relative z-10 mt-auto p-[6.6cqw]">
        <h3 className="font-display text-[7cqw] leading-tight font-semibold text-white">
          {course.title}
        </h3>
        <p className="mt-[2.8cqw] text-[3.3cqw] leading-relaxed text-white/85">
          {course.description}
        </p>
        {(course.audience || course.level || course.duration) && <p className="mt-2 text-[2.8cqw] text-white/75">{[course.audience, course.level, course.duration].filter(Boolean).join(' · ')}</p>}
      </div>
    </Link>
  );
}

export function ComingSoonCard() {
  const { t } = useLandingI18n();

  return (
    <div className={`${CARD_SHELL} border-line cursor-default`}>
      <CardMedia src="/course-team.png" muted />

      <div className="relative z-10 flex items-start justify-between p-[6.6cqw]">
        <span className="text-ink-2 border-line rounded-full border bg-white/70 px-[4.7cqw] py-[1.9cqw] text-[4.2cqw] font-normal backdrop-blur-sm">
          {t('courses:tile.comingSoon')}
        </span>
        <ArrowMark className="text-ink-3 h-[9.4cqw] w-[9.4cqw] shrink-0" />
      </div>

      <div className="relative z-10 mt-auto p-[6.6cqw]">
        <h3 className="font-display text-[7cqw] leading-tight font-semibold text-white">
          {t('courses:tile.comingSoon')}
        </h3>
        <p className="mt-[2.8cqw] text-[3.3cqw] leading-relaxed text-white/85">
          {t('courses:tile.comingSoonDesc')}
        </p>
      </div>
    </div>
  );
}
