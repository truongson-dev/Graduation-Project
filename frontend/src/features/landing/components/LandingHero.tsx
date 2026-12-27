import { Link } from 'react-router';
import { useLandingI18n } from '../i18n';

export function LandingHero() {
  const { t } = useLandingI18n();

  return (
    <section id="hero" className="relative -mt-[72px] overflow-hidden bg-gradient-to-b from-white via-aqua-200 to-white pt-32 pb-16">
      <img
        src="/figma/caro.svg"
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 w-full opacity-70"
      />

      <div className="relative z-10 mx-auto max-w-[1200px] px-6 text-center">
        <h1 className="font-display text-ink-1 mx-auto max-w-[1100px] text-balance text-[clamp(1.75rem,3.5vw,3.5rem)] leading-[1.12] font-semibold tracking-tight">
          {t('home:hero.title')}
        </h1>
      </div>

      <div className="relative z-10 mx-auto mt-8 max-w-[1060px] sm:mt-12 px-6">
        <div className="relative flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_12px_40px_rgba(43,114,112,0.12)] sm:block sm:h-[430px]">
          <img
            src="/vn-students-classroom.webp"
            alt="Sinh viên Việt Nam học tập và thuyết trình"
            className="order-2 aspect-[16/9] w-full object-cover object-center sm:absolute sm:inset-0 sm:h-full"
          />
          <div className="order-1 flex w-full items-center bg-white p-6 sm:absolute sm:inset-y-0 sm:left-0 sm:max-w-[62%] sm:bg-gradient-to-r sm:from-white sm:via-white/95 sm:to-white/0 sm:bg-transparent sm:px-12">
            <div className="max-w-md text-left">
              <h2 className="font-display text-ink-1 text-2xl font-semibold leading-tight sm:text-4xl">
                Rèn luyện kỹ năng mềm mỗi ngày
              </h2>
              <p className="text-ink-2 mt-4 text-sm leading-6 sm:text-base">
                Học giao tiếp, thuyết trình và tư duy phản biện qua những bài tập thực hành cùng AI.
              </p>
              <Link
                to="/practice/setup"
                className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
              >
                {t('home:hero.practiceCta')} <span aria-hidden className="ml-2">→</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
