import { useLandingI18n } from '../i18n';

export function HeroCourses() {
  const { t } = useLandingI18n();

  return (
    <section className="relative -mt-[72px] flex min-h-[700px] items-center overflow-hidden pt-28">
      <img
        src="/courses-group.png"
        alt="Nhóm sinh viên Việt Nam cùng học tập kỹ năng mềm"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-black/35" aria-hidden="true" />
      <img
        src="/figma/courses-hero-pattern-left.svg"
        alt=""
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-0 hidden w-[31.5%] max-w-[605px] lg:block"
      />
      <img
        src="/figma/courses-hero-pattern-right.svg"
        alt=""
        aria-hidden
        className="pointer-events-none absolute right-0 bottom-0 hidden w-[31.5%] max-w-[605px] lg:block"
      />

      <div className="relative mx-auto w-full max-w-[1464px] px-6 lg:pl-[26vw]">
        <div className="max-w-3xl">
          <h1 className="font-display text-5xl leading-[1.05] font-semibold tracking-tight text-white">
            {t('courses:heroNew.title')}
          </h1>
          <p className="mt-6 max-w-xl text-lg text-white/90">{t('courses:heroNew.subtitle')}</p>
          <a
            href="#courses"
            className="bg-brand-blue hover:bg-brand-blue-2 mt-8 inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium text-white transition-colors"
          >
            {t('courses:heroNew.cta')} <span aria-hidden>→</span>
          </a>
        </div>
      </div>
    </section>
  );
}
