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
  '@container group relative flex min-h-[380px] w-full flex-col overflow-hidden rounded-[clamp(16px,3.2cqi,28px)] border transition-transform duration-200 ease-out sm:aspect-[425/507] hover-fine:hover:-translate-y-0.5 touch-coarse:active:scale-[0.985] forced-colors:border-[ButtonText]';

function CardMedia({ src, muted = false, position = 'center' }: { src: string; muted?: boolean; position?: string }) {
  return (
    <>
      <img
        src={src}
        alt=""
        width={425}
        height={507}
        loading="lazy"
        decoding="async"
        style={{ objectPosition: position }}
        className={`absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out hover-fine:group-hover:scale-[1.03] ${muted ? 'opacity-60 grayscale' : ''}`}
      />
      <div className="absolute inset-x-0 top-0 h-1/2 bg-[linear-gradient(to_bottom,#ffffff_0%,#ffffff_34%,transparent_100%)]" />
      <div className="absolute inset-x-0 bottom-0 h-[62%] bg-[linear-gradient(to_top,rgba(3,3,3,0.95)_0%,rgba(3,3,3,0.68)_42%,transparent_100%)]" />
    </>
  );
}

export function CourseCard({ course, to }: { course: LandingCourseItem; to?: string }) {
  const { t } = useLandingI18n();
  const metaText = [course.audience, course.level, course.duration].filter(Boolean).join(' · ');

  return (
    <Link to={to ?? `/courses/${course.slug}`} className={`${CARD_SHELL} border-[#0055dd]/60`}>
      <CardMedia src={course.thumbnail_url} position={course.thumbnail_position} />

      <div className="relative z-10 flex items-start justify-between gap-2 p-[clamp(1rem,5.5cqi,1.75rem)]">
        <div className="flex min-w-0 flex-col items-start gap-[clamp(0.375rem,1.8cqi,0.5rem)]">
          {course.isOpen ? (
            <span className="rounded-full bg-[#0cb5b2] px-[clamp(0.75rem,4cqi,1.125rem)] py-[clamp(0.375rem,1.6cqi,0.5rem)] text-[clamp(0.75rem,3.6cqi,0.9375rem)] leading-[1.35] font-medium text-white">
              {t('courses:tile.openEnrolment')}
            </span>
          ) : (
            <span className="text-ink-1 border-ink-1 rounded-full border bg-white/80 px-[clamp(0.75rem,4cqi,1.125rem)] py-[clamp(0.375rem,1.6cqi,0.5rem)] text-[clamp(0.75rem,3.6cqi,0.9375rem)] leading-[1.35] font-medium backdrop-blur-sm">
              {t('courses:list.noSeats')}
            </span>
          )}
          {course.moduleCount > 0 && (
            <span className="text-ink-1 border-ink-1 rounded-full border bg-white/70 px-[clamp(0.75rem,4cqi,1.125rem)] py-[clamp(0.375rem,1.6cqi,0.5rem)] text-[clamp(0.75rem,3.6cqi,0.9375rem)] leading-[1.35] font-medium backdrop-blur-sm tabular-nums">
              {t('courses:tile.modules', { count: course.moduleCount })}
            </span>
          )}
        </div>
        <ArrowMark className="text-ink-1 h-[clamp(1.75rem,8cqi,2.5rem)] w-[clamp(1.75rem,8cqi,2.5rem)] shrink-0 transition-transform duration-200 hover-fine:group-hover:translate-x-1 hover-fine:group-hover:-translate-y-1 rtl:-scale-x-100" />
      </div>

      <div className="relative z-10 mt-auto p-[clamp(1rem,5.5cqi,1.75rem)]">
        <h3 className="font-display text-balance text-[clamp(1.25rem,6.2cqi,1.875rem)] leading-[1.15] font-semibold tracking-[-0.02em] text-white">
          {course.title}
        </h3>
        <p
          title={course.description}
          className="mt-[clamp(0.5rem,2.4cqi,0.75rem)] line-clamp-3 text-pretty text-[clamp(0.8125rem,3.3cqi,0.9375rem)] leading-relaxed text-white/90"
        >
          {course.description}
        </p>
        {metaText && (
          <p className="mt-2 line-clamp-2 text-[clamp(0.75rem,2.8cqi,0.875rem)] leading-[1.35] text-white/80">
            {metaText}
          </p>
        )}
      </div>
    </Link>
  );
}

export function ComingSoonCard() {
  const { t } = useLandingI18n();

  return (
    <div className={`${CARD_SHELL} border-line cursor-default`}>
      <CardMedia src="/course-team.png" muted />

      <div className="relative z-10 flex items-start justify-between gap-2 p-[clamp(1rem,5.5cqi,1.75rem)]">
        <span className="text-ink-2 border-line rounded-full border bg-white/80 px-[clamp(0.75rem,4cqi,1.125rem)] py-[clamp(0.375rem,1.6cqi,0.5rem)] text-[clamp(0.75rem,3.6cqi,0.9375rem)] leading-[1.35] font-medium backdrop-blur-sm">
          {t('courses:tile.comingSoon')}
        </span>
        <ArrowMark className="text-ink-3 h-[clamp(1.75rem,8cqi,2.5rem)] w-[clamp(1.75rem,8cqi,2.5rem)] shrink-0 rtl:-scale-x-100" />
      </div>

      <div className="relative z-10 mt-auto p-[clamp(1rem,5.5cqi,1.75rem)]">
        <h3 className="font-display text-balance text-[clamp(1.25rem,6.2cqi,1.875rem)] leading-[1.15] font-semibold tracking-[-0.02em] text-white">
          {t('courses:tile.comingSoon')}
        </h3>
        <p className="mt-[clamp(0.5rem,2.4cqi,0.75rem)] line-clamp-3 text-pretty text-[clamp(0.8125rem,3.3cqi,0.9375rem)] leading-relaxed text-white/90">
          {t('courses:tile.comingSoonDesc')}
        </p>
      </div>
    </div>
  );
}
