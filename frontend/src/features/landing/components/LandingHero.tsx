import { Link } from 'react-router';
import { useLandingI18n } from '../i18n';

export function LandingHero() {
  const { t } = useLandingI18n();

  return (
    <section id="hero" className="relative -mt-[72px] overflow-hidden bg-gradient-to-b from-white via-[#c3ece9] to-white pt-32 pb-16">
      <img
        src="/figma/caro.svg"
        alt=""
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 w-full opacity-70"
      />

      <div className="relative z-10 mx-auto max-w-[1200px] px-6 text-center">
        <h1 className="font-display text-ink-1 mx-auto max-w-none whitespace-nowrap text-[clamp(1.7rem,3.5vw,3.5rem)] leading-[1.08] font-semibold tracking-tight">
          {t('home:hero.title')}
        </h1>
      </div>

      <div className="relative z-10 mx-auto mt-12 max-w-[1060px] px-6">
        <div className="relative h-[360px] overflow-hidden rounded-[28px] bg-white shadow-[0_20px_60px_rgba(24,93,139,0.16)] sm:h-[430px]">
          <img
            src="/vn-students-classroom.png"
            alt="Sinh viên Việt Nam học tập và thuyết trình"
            className="absolute inset-0 h-full w-full object-cover object-center"
          />
          <div className="absolute inset-y-0 left-0 flex w-full max-w-[58%] items-center bg-gradient-to-r from-white via-white/95 to-white/0 px-6 sm:px-12">
            <div className="max-w-md text-left">
              <h2 className="font-display text-ink-1 mt-3 text-2xl font-semibold leading-tight sm:text-4xl">
                Rèn luyện kỹ năng mềm mỗi ngày
              </h2>
              <p className="text-ink-2/75 mt-4 text-sm leading-6 sm:text-base">
                Học giao tiếp, thuyết trình và tư duy phản biện qua những bài tập thực hành cùng AI.
              </p>
              <Link
                to="/practice/setup"
                className="mt-6 inline-flex items-center rounded-full bg-[#0055dd] px-5 py-2.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#0046b8]"
              >
                Luyện tập thuyết trình với AI <span aria-hidden className="ml-2">→</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
