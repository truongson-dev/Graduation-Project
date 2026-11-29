import { useLandingI18n } from '../../i18n';

type Differentiator = { title: string; desc: string };

const DOTS = [
  { cx: 509, cy: 34, fill: '#3a6fc8' },
  { cx: 794, cy: 144, fill: '#3ec9c4' },
  { cx: 920, cy: 355, fill: '#3a6fc8' },
  { cx: 95, cy: 355, fill: '#3a6fc8' },
  { cx: 225, cy: 144, fill: '#3ec9c4' },
];

const TEXT_POSITIONS = [
  'left-[50.9%] top-[13%] w-[22%] -translate-x-1/2 text-center',
  'right-[19.3%] top-[33.1%] w-[22%] text-right',
  'right-[10.8%] top-[64.6%] w-[20%] text-right',
  'left-[12.1%] top-[64.6%] w-[20%] text-left',
  'left-[22%] top-[31.5%] w-[15%] text-left',
];

export function AboutSetsApart() {
  const { t } = useLandingI18n();
  const items = (t('about.setsApart.items') || []) as Differentiator[];

  return (
    <section className="mx-auto max-w-[1083px] px-6 py-16">
      {/* Mobile */}
      <div className="lg:hidden">
        <h2 className="font-display text-center text-4xl font-medium text-[#5c6666]">
          {t('about.setsApart.title')}
        </h2>
        <ul className="mt-10 space-y-8">
          {items.map((item) => (
            <li key={item.title} className="border-brand-blue border-l-4 pl-4">
              <h3 className="font-display text-ink-1 text-lg font-medium whitespace-pre-line">
                {item.title}
              </h3>
              <p className="text-ink-3 mt-2 text-sm">{item.desc}</p>
            </li>
          ))}
        </ul>
      </div>

      {/* Desktop */}
      <div className="@container relative hidden aspect-[1000/540] lg:block">
        <div
          className="absolute inset-x-[-5%] top-[62%] bottom-[-18%] bg-[radial-gradient(ellipse_closest-side_at_40%_50%,#dff5f4_0%,rgba(223,245,244,0.5)_55%,transparent_100%)]"
          aria-hidden
        />
        <svg
          viewBox="0 0 1000 540"
          className="absolute inset-0 h-full w-full"
          fill="none"
          aria-hidden
        >
          <defs>
            <linearGradient id="arc-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#0a46c0" />
              <stop offset="1" stopColor="#a9c3f0" />
            </linearGradient>
          </defs>
          <path d="M82 461A427 427 0 0 1 937 461" stroke="#3a7fd0" strokeWidth="3.5" />
          <path d="M376 461A130 130 0 0 1 636 461Z" fill="url(#arc-fill)" />
          {DOTS.map((d) => (
            <circle
              key={`${d.cx}-${d.cy}`}
              cx={d.cx}
              cy={d.cy}
              r="12"
              fill={d.fill}
              fillOpacity="0.85"
            />
          ))}
        </svg>
        {items.map((item, i) => (
          <div key={item.title} className={`absolute ${TEXT_POSITIONS[i]}`}>
            <h3 className="font-display text-ink-1 text-[1.7cqw] leading-snug font-medium whitespace-pre-line">
              {item.title}
            </h3>
            <p className="text-ink-3 mt-[0.6cqw] text-[1cqw] leading-snug">{item.desc}</p>
          </div>
        ))}
        <h2 className="font-display absolute top-[89.5%] left-0 w-full text-center text-[3.6cqw] leading-none font-medium text-[#5c6666]">
          {t('about.setsApart.title')}
        </h2>
      </div>
    </section>
  );
}
