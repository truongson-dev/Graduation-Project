import { useLandingI18n } from '../i18n';
import { SparkleLarge, SparkleCross } from './LandingIcons';

type PanelItem = { label: string; detail: string };

const HOME_NOTCH_PATH =
  'M52 0L539 0A43 43 0 0 1 582 43A43 43 0 0 0 625 86L758 86A52 52 0 0 1 810 138L810 626A52 52 0 0 1 758 678L52 678A52 52 0 0 1 0 626L0 52A52 52 0 0 1 52 0Z';

const HOME_POSITIONS = [
  'top-[5.9%] left-[4.94%] w-[65.4%] text-left',
  'top-[43.95%] left-[49.88%] w-[45.2%] text-left',
  'top-[81.7%] left-[4.94%] w-[49.88%] text-left',
];

const COURSES_NOTCH_PATH =
  'M52 0L745.933 0A43 43 0 0 1 788.933 43A43 43 0 0 0 831.933 86L1046 86A52 52 0 0 1 1098 138L1098 626A52 52 0 0 1 1046 678L52 678A52 52 0 0 1 0 626L0 52A52 52 0 0 1 52 0Z';

const COURSES_POSITIONS = [
  'top-[5.9%] left-[3.64%] w-[62%] text-left',
  'top-[81.7%] left-[3.64%] w-[55%] text-left',
  'top-[43.95%] left-[36.8%] w-[62%] text-left',
];

export function LandingShowcase({ variant = 'stats' }: { variant?: 'stats' | 'principles' }) {
  const { t } = useLandingI18n();
  const isStats = variant === 'stats';
  const image = isStats ? '/debate-soft-skills.png' : '/presentation-soft-skills.png';

  const items: PanelItem[] = isStats
    ? [
        { label: t('courses:meta.operatingLabel'), detail: t('courses:meta.operatingValue') },
        { label: t('courses:meta.formatLabel'), detail: t('courses:meta.formatValue') },
        { label: t('courses:meta.joinLabel'), detail: t('courses:meta.joinValue') },
      ]
    : t('courses:showcase.principles');

  return (
    <section id="showcase" className="mx-auto max-w-[1464px] px-6 py-16 sm:py-24">
      {!isStats && (
        <h2 className="font-display text-ink-1 text-center text-4xl font-medium tracking-tight sm:text-5xl lg:text-6xl">
          <>
            {t('courses:showcase.titleLead')}
            <span className="text-primary">{t('courses:showcase.titleAccent1')}</span>
            {t('courses:showcase.titleMid')}
            <br />
            <span className="text-brand-blue">{t('courses:showcase.titleAccent2')}</span>
            {t('courses:showcase.titleTail')}
          </>
        </h2>
      )}

      {!isStats && (
        <p className="text-ink-3 mt-4 text-center text-lg">{t('courses:showcase.subtitle')}</p>
      )}

      <div
        className={`mt-12 flex flex-col lg:flex-row lg:items-start ${isStats ? 'gap-3' : 'gap-1'}`}
      >
        {/* Left photo */}
        <div
          className={`relative w-full ${isStats ? 'aspect-[1098/678] lg:w-[57%]' : 'aspect-[808/678] lg:w-[42%]'}`}
        >
          <img
            src={image}
            alt=""
            className="h-full w-full rounded-[40px] object-cover"
          />
          {isStats && <SparkleCross className="text-black absolute top-[6%] right-[4%] w-[5%]" />}
        </div>

        {/* Right panel */}
        <div
          className={`@container relative w-full ${isStats ? 'aspect-[810/678] lg:w-[42%]' : 'aspect-[1098/678] lg:w-[57.2%]'}`}
        >
          <svg
            viewBox={isStats ? '0 0 810 678' : '0 0 1098 678'}
            preserveAspectRatio="none"
            className={`absolute inset-0 h-full w-full ${isStats ? 'text-[#0756c9]' : 'text-[#0cb5b2]'}`}
            fill="currentColor"
            aria-hidden
          >
            <path d={isStats ? HOME_NOTCH_PATH : COURSES_NOTCH_PATH} />
          </svg>

          {isStats ? (
            <>
              <div className="absolute top-[7%] left-[6.5%] w-[64%] max-w-[64%] text-left">
                <p className="font-display text-[3.45cqw] leading-[1.18] font-normal tracking-tight text-white/80">
                  Trong thời đại AI, kỹ năng mềm giúp bạn biến công nghệ thành lợi thế — giao tiếp rõ ràng,
                  tư duy phản biện và hợp tác để tạo ra giá trị khác biệt.
                </p>
              </div>
              <div className="absolute bottom-[7%] left-[7%] h-[43%] w-[69%] overflow-hidden rounded-[2.7cqw]">
                <img
                src="/question-answer-soft-skills.png"
                alt="Sinh viên thảo luận và đặt câu hỏi trong hoạt động kỹ năng mềm"
                  className="h-full w-full object-cover object-center"
                />
              </div>
            </>
          ) : (
            (items || []).map((item, i) => (
              <div key={item.label} className={`absolute ${COURSES_POSITIONS[i]}`}>
                <div className="flex items-center gap-[1.5cqw]">
                  <span className="bg-brand-blue h-[0.91cqw] w-[0.91cqw] shrink-0" aria-hidden />
                  <div className="font-display text-[4cqw] leading-[0.95] font-normal tracking-tight whitespace-nowrap text-white uppercase">
                    {item.label}
                  </div>
                </div>
                <div className="mt-[1.5cqw] text-[1.85cqw] text-white/70">{item.detail}</div>
              </div>
            ))
          )}

          {isStats ? (
            <SparkleLarge className="text-[#12b7b5] pointer-events-none absolute right-[5%] bottom-[2%] w-[18%]" />
          ) : (
            <>
              <div className="pointer-events-none absolute top-0 right-[5%] flex gap-[1cqw]">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="border-primary flex aspect-square w-[6.5cqw] items-center justify-center rounded-full border-2 bg-white"
                  >
                    <SparkleCross className="text-primary w-[3.6cqw]" />
                  </span>
                ))}
              </div>
              <SparkleCross className="text-brand-blue pointer-events-none absolute right-[6.3%] bottom-[5.9%] w-[12.4%]" />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
