import { useLandingI18n } from '../i18n';

export function HeroCourses() {
  const { t } = useLandingI18n();

  return (
    <section className="relative -mt-[66px] flex min-h-svh items-center overflow-hidden pt-[clamp(6.5rem,12vw,8rem)] pb-[clamp(3rem,8vw,5rem)] lg:-mt-[68px]">
      <img
        src="/courses-group.webp"
        alt="Nhóm sinh viên Việt Nam cùng học tập kỹ năng mềm"
        width={1536}
        height={1024}
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/40 to-black/30"
        aria-hidden="true"
      />
      <img
        src="/figma/courses-hero-pattern-left.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 start-0 hidden w-[31.5%] max-w-[605px] lg:block"
      />
      <img
        src="/figma/courses-hero-pattern-right.svg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute end-0 bottom-0 hidden w-[31.5%] max-w-[605px] lg:block"
      />

      <div className="relative mx-auto w-full max-w-[1464px] px-[clamp(1rem,calc(0.667rem+2.5vw),2.5rem)] lg:ps-[26vw]">
        <div className="max-w-3xl">
          <h1 className="font-display text-balance text-[clamp(2rem,calc(1.3rem+3vw),3.5rem)] leading-[1.06] font-semibold tracking-[-0.025em] text-white">
            {t('courses:heroNew.title')}
          </h1>
          <p className="mt-[clamp(1rem,2.5vw,1.5rem)] max-w-xl text-pretty text-[clamp(1rem,calc(0.92rem+0.35vw),1.1875rem)] leading-relaxed text-white/90">
            {t('courses:heroNew.subtitle')}
          </p>
          <a
            href="#courses"
            className="bg-primary hover-fine:hover:bg-primary-2 mt-[clamp(1.5rem,3vw,2rem)] inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border border-transparent px-6 py-3 text-sm font-semibold text-primary-foreground transition-all active:scale-[0.98] forced-colors:border-[ButtonText]"
          >
            <span>{t('courses:heroNew.cta')}</span>
            <span aria-hidden="true" className="rtl:rotate-180">→</span>
          </a>
        </div>
      </div>
    </section>
  );
}
