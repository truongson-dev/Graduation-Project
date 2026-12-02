import { useLandingI18n } from '../../i18n';
import { SparkleThin } from '../LandingIcons';

type WhyItem = { title: string; desc: string };

const ITEM_POSITIONS = [
  'left-[20.7%] top-[44.2%]',
  'left-[50%] top-[58.6%]',
  'left-[80.8%] top-[44.4%]',
];

export function AboutWhy() {
  const { t } = useLandingI18n();
  const items = (t('about.why.items') || []) as WhyItem[];

  return (
    <section className="relative overflow-hidden">
      <svg
        viewBox="0 0 1293 797"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 mx-auto hidden h-full w-full max-w-[1293px] overflow-visible lg:block"
        fill="none"
        aria-hidden
      >
        <path
          d="M-1400 -90L-10 292C300 360 520 500 680 495C900 490 1050 330 1303 315L2700 140"
          stroke="#dcf7fb"
          strokeWidth="9"
        />
      </svg>

      <div className="@container relative mx-auto max-w-[1293px] px-6 py-16 lg:aspect-[1293/797] lg:py-0">
        <div className="relative text-center lg:absolute lg:inset-x-0 lg:top-[10%]">
          <h2 className="font-display text-ink-1 text-4xl leading-[1.15] font-medium tracking-tight lg:text-[4.3cqw]">
            {t('about.why.lead')}
            <span className="text-primary">{t('about.why.accent')}</span>
            <br />
            <span className="text-brand-blue">{t('about.why.line2')}</span>
          </h2>
          <p className="text-ink-1 mt-8 text-base font-medium lg:mt-[2.6cqw] lg:text-[1.3cqw]">
            {t('about.why.subtitle')}
          </p>
        </div>

        {/* Mobile: stacked */}
        <div className="relative mt-12 space-y-10 text-center lg:hidden">
          {items.map((item) => (
            <div key={item.title} className="flex flex-col items-center gap-3">
              <SparkleThin className="text-brand-blue h-10 w-10" />
              <h3 className="font-display text-ink-1 text-xl font-medium whitespace-pre-line">
                {item.title}
              </h3>
              <p className="text-ink-3 text-sm">{item.desc}</p>
            </div>
          ))}
        </div>

        {/* Desktop */}
        {items.map((item, i) => (
          <div
            key={item.title}
            className={`absolute hidden w-[19.5%] -translate-x-1/2 flex-col items-center text-center lg:flex ${ITEM_POSITIONS[i]}`}
          >
            <SparkleThin className="text-brand-blue h-[4cqw] w-[4cqw]" />
            <h3 className="font-display text-ink-1 mt-[3cqw] text-[1.6cqw] leading-snug font-medium whitespace-pre-line">
              {item.title}
            </h3>
            <p className="text-ink-3 mt-[1.6cqw] text-[1cqw] leading-snug">{item.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
