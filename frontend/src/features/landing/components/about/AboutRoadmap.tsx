import { useLandingI18n } from '../../i18n';

const LABEL_POSITIONS = [
  'left-[8.7%] top-[51.7%]',
  'left-[27.2%] top-[36.3%]',
  'left-[48.4%] top-[26.4%]',
  'left-[69.5%] top-[23.1%]',
  'left-[86.8%] top-[21.2%]',
];

export function AboutRoadmap() {
  const { t } = useLandingI18n();
  const steps = (t('about.roadmap.steps') || []) as string[];

  const heading = (
    <h2 className="font-display text-ink-1 text-center text-4xl font-medium lg:text-[4.1cqw] lg:leading-none">
      <span className="text-brand-blue">{t('about.roadmap.lead')}</span>
      {t('about.roadmap.tail')}
    </h2>
  );

  return (
    <section className="mx-auto max-w-[1100px] px-6 py-16">
      {/* Mobile */}
      <div className="lg:hidden">
        {heading}
        <p className="text-ink-2 mx-auto mt-6 max-w-[540px] text-center text-xs leading-relaxed">
          {t('about.roadmap.subtitle')}
        </p>
        <ol className="mt-12 space-y-6">
          {steps.map((step, i) => (
            <li key={step} className="flex items-center gap-4">
              <span className="font-display text-ink-1 flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#e1fbf9] to-[#9fc6f2] text-xl">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="text-ink-1 text-sm font-medium whitespace-pre-line">{step}</span>
            </li>
          ))}
        </ol>
      </div>

      {/* Desktop */}
      <div className="@container relative hidden aspect-[3785/3207] lg:block">
        <img
          src="/figma/about-roadmap.png"
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full"
        />
        <div className="absolute top-[0.8%] left-0 w-full">{heading}</div>
        <p className="text-ink-1 absolute top-[8.6%] left-1/2 w-[48%] -translate-x-1/2 text-center text-[1.25cqw] leading-snug">
          {t('about.roadmap.subtitle')}
        </p>
        {steps.map((step, i) => (
          <p
            key={step}
            className={`text-ink-1 absolute text-[1.6cqw] leading-[1.2] font-medium whitespace-pre-line ${LABEL_POSITIONS[i]}`}
          >
            {step}
          </p>
        ))}
      </div>
    </section>
  );
}
