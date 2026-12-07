import { useLandingI18n } from '../i18n';
import { SparkleLarge, SparkleCross } from './LandingIcons';

type PanelItem = { label: string; detail: string };

const HOME_NOTCH_PATH =
  'M52 0L539 0A43 43 0 0 1 582 43A43 43 0 0 0 625 86L758 86A52 52 0 0 1 810 138L810 626A52 52 0 0 1 758 678L52 678A52 52 0 0 1 0 626L0 52A52 52 0 0 1 52 0Z';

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
    <section
      id="showcase"
      className="mx-auto max-w-[1464px] px-[clamp(1rem,calc(0.667rem+1.667vw),2rem)] py-[clamp(3rem,6vw,6rem)]"
    >
      {!isStats && (
        <h2 className="font-display text-ink-1 text-balance text-center text-[clamp(1.75rem,calc(1.1rem+3vw),3.75rem)] leading-[1.1] font-medium tracking-[-0.025em]">
          <>
            {t('courses:showcase.titleLead')}
            <span className="text-primary">{t('courses:showcase.titleAccent1')}</span>
            {t('courses:showcase.titleMid')}
            <br className="hidden sm:inline" />{' '}
            <span className="text-brand-blue">{t('courses:showcase.titleAccent2')}</span>
            {t('courses:showcase.titleTail')}
          </>
        </h2>
      )}

      {!isStats && (
        <p className="text-ink-3 mx-auto mt-4 max-w-2xl text-pretty text-center text-[clamp(1rem,calc(0.94rem+0.25vw),1.125rem)] leading-relaxed">
          {t('courses:showcase.subtitle')}
        </p>
      )}

      <div
        className={`mt-[clamp(2rem,4vw,3rem)] flex flex-col lg:flex-row lg:items-start ${isStats ? 'gap-3' : 'gap-3 lg:gap-1'}`}
      >
        {/* Left photo */}
        <div
          className={`relative w-full ${isStats ? 'aspect-[1098/678] lg:w-[57%]' : 'aspect-[808/678] lg:w-[42%]'}`}
        >
          <img
            src={image}
            alt=""
            loading="lazy"
            decoding="async"
            className="h-full w-full rounded-[clamp(20px,3vw,40px)] object-cover"
          />
          {isStats && <SparkleCross className="text-black absolute top-[6%] end-[4%] w-[5%]" />}
        </div>

        {/* Mobile/Small Tablet Readable Card (< md): avoids microscopic cqw text on 320px-767px */}
        <div
          className={`rounded-[24px] p-6 text-white md:hidden ${isStats ? 'bg-[#0756c9]' : 'bg-[#0cb5b2]'}`}
        >
          {isStats ? (
            <div className="space-y-5">
              <p className="font-display text-pretty text-lg leading-snug tracking-tight text-white/95 sm:text-xl">
                Trong thời đại AI, kỹ năng mềm giúp bạn biến công nghệ thành lợi thế — giao tiếp rõ ràng,
                tư duy phản biện và hợp tác để tạo ra giá trị khác biệt.
              </p>
              <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl">
                <img
                  src="/question-answer-soft-skills.png"
                  alt="Sinh viên thảo luận và đặt câu hỏi trong hoạt động kỹ năng mềm"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-center"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              {(items || []).map((item) => (
                <div key={item.label} className="border-b border-white/20 pb-4 last:border-b-0 last:pb-0">
                  <div className="flex items-center gap-2.5">
                    <span className="bg-brand-blue h-2 w-2 shrink-0 rounded-xs" aria-hidden="true" />
                    <div className="font-display text-lg leading-snug font-medium tracking-tight text-white uppercase">
                      {item.label}
                    </div>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-white/90">{item.detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Desktop/Tablet Notched Panel (md+) */}
        <div
          className={`@container relative hidden w-full md:block ${isStats ? 'aspect-[810/678] lg:w-[42%]' : 'aspect-[1098/678] lg:w-[57.2%]'}`}
        >
          <svg
            viewBox={isStats ? '0 0 810 678' : '0 0 1098 678'}
            preserveAspectRatio="none"
            className={`absolute inset-0 h-full w-full ${isStats ? 'text-[#0756c9]' : 'text-[#0cb5b2]'}`}
            fill="currentColor"
            aria-hidden="true"
          >
            <path d={isStats ? HOME_NOTCH_PATH : COURSES_NOTCH_PATH} />
          </svg>

          {isStats ? (
            <>
              <div className="absolute top-[7%] left-[6.5%] w-[64%] max-w-[64%] text-left">
                <p className="font-display text-[clamp(1rem,3.45cqw,2.25rem)] leading-[1.18] font-normal tracking-tight text-white/85">
                  Trong thời đại AI, kỹ năng mềm giúp bạn biến công nghệ thành lợi thế — giao tiếp rõ ràng,
                  tư duy phản biện và hợp tác để tạo ra giá trị khác biệt.
                </p>
              </div>
              <div className="absolute bottom-[7%] left-[7%] h-[43%] w-[69%] overflow-hidden rounded-[2.7cqw]">
                <img
                  src="/question-answer-soft-skills.png"
                  alt="Sinh viên thảo luận và đặt câu hỏi trong hoạt động kỹ năng mềm"
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover object-center"
                />
              </div>
            </>
          ) : (
            (items || []).map((item, i) => (
              <div key={item.label} className={`absolute ${COURSES_POSITIONS[i]}`}>
                <div className="flex items-center gap-[1.5cqw]">
                  <span className="bg-brand-blue h-[0.91cqw] w-[0.91cqw] shrink-0" aria-hidden="true" />
                  <div className="font-display text-[clamp(1.125rem,4cqw,2.75rem)] leading-[0.98] font-normal tracking-tight whitespace-nowrap text-white uppercase">
                    {item.label}
                  </div>
                </div>
                <div className="mt-[1.5cqw] text-[clamp(0.8125rem,1.85cqw,1.25rem)] leading-snug text-white/80">
                  {item.detail}
                </div>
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
                    className="flex aspect-square w-[6.5cqw] items-center justify-center rounded-full border-2 border-[#16b6b5] bg-white"
                  >
                    <SparkleCross className="text-[#16b6b5] w-[3.6cqw]" />
                  </span>
                ))}
              </div>
              <SparkleCross className="text-white pointer-events-none absolute right-[6.3%] bottom-[5.9%] w-[12.4%]" />
            </>
          )}
        </div>
      </div>
    </section>
  );
}
