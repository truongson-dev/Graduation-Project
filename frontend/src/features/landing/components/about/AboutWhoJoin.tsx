import { useLandingI18n } from '../../i18n';

type Audience = { title: string; desc: string };

const SQUARES = [
  {
    position: 'left-[73.6%] top-[8.1%] h-[26.5%]',
    tone: 'from-[#5ee0e8] to-[#a9c5ff]',
    ink: 'text-white',
  },
  {
    position: 'left-[58.1%] top-[38%] h-[26.3%]',
    tone: 'from-[#10b5b0] to-[#a8c3fb]',
    ink: 'text-white',
  },
  {
    position: 'left-[27.3%] top-[29.8%] h-[26.3%]',
    tone: 'from-[#f5e12e] to-[#9fe3d9]',
    ink: 'text-black',
  },
  {
    position: 'left-[50.4%] top-[68%] h-[26.3%]',
    tone: 'from-[#0050e0] to-[#a8c3fb]',
    ink: 'text-white',
  },
  {
    position: 'left-[19.6%] top-[68%] h-[26.3%]',
    tone: 'from-[#5ee0e8] to-[#a9c5ff]',
    ink: 'text-white',
  },
  {
    position: 'left-[81.3%] top-[68%] h-[26.3%]',
    tone: 'from-[#f5e12e] to-[#9fe3d9]',
    ink: 'text-white',
  },
];

const ARROW_INK = [
  'text-white',
  'text-white',
  'text-black',
  'text-white',
  'text-white',
  'text-black',
];

const BACKDROPS = [
  'left-0 top-[33%] h-[51%] w-[8.4%]',
  'left-[8.4%] top-[56%] h-[16%] w-[40.6%]',
  'left-[83.2%] top-[12%] h-[41.6%] w-[16.8%]',
  'left-[66.1%] top-[53.7%] h-[14.3%] w-[25.3%]',
];

function ArrowDownLeft({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      className={className}
      aria-hidden
    >
      <path d="M19 5 5 19M5 8v11h11" />
    </svg>
  );
}

export function AboutWhoJoin() {
  const { t } = useLandingI18n();
  const items = (t('about.whoJoin.items') || []) as Audience[];

  return (
    <section className="overflow-hidden px-6 py-16 lg:px-0">
      {/* Mobile */}
      <div className="mx-auto max-w-[1100px] lg:hidden">
        <h2 className="font-display text-5xl leading-[1.1] font-medium">
          {t('about.whoJoin.lead')}
          <br />
          <span className="whitespace-pre-line">{t('about.whoJoin.tail')}</span>
        </h2>
        <div className="mt-10 space-y-8">
          {items.map((item, i) => (
            <div key={item.title} className="flex gap-4">
              <span
                className={`h-20 w-20 shrink-0 bg-gradient-to-b ${SQUARES[i % SQUARES.length].tone}`}
              />
              <div>
                <h3 className="font-display text-ink-1 text-lg font-medium whitespace-pre-line">
                  {item.title}
                </h3>
                <p className="text-ink-3 mt-2 text-sm">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Desktop */}
      <div className="@container relative mx-auto hidden aspect-[1038/615] w-full max-w-[1600px] lg:block">
        {BACKDROPS.map((b) => (
          <div key={b} className={`absolute bg-[#dff8fa] ${b}`} aria-hidden />
        ))}
        <h2 className="font-display text-ink-1 absolute top-[6.5%] left-[11.8%] text-[4.2cqw] leading-[1.2] font-medium">
          {t('about.whoJoin.lead')}
          <br />
          <span className="whitespace-pre-line">{t('about.whoJoin.tail')}</span>
        </h2>
        {items.map((item, i) => {
          const square = SQUARES[i];
          if (!square) return null;
          return (
            <div key={item.title} className={`absolute w-[14.45%] ${square.position}`}>
              <div
                className={`h-full w-full bg-gradient-to-b p-[1.1cqw] text-right ${square.tone}`}
              >
                <h3
                  className={`font-display text-[1.6cqw] leading-tight font-medium whitespace-pre-line ${square.ink}`}
                >
                  {item.title}
                </h3>
                <ArrowDownLeft
                  className={`absolute bottom-[1.4cqw] left-[1.4cqw] h-[2.1cqw] w-[2.1cqw] ${ARROW_INK[i]}`}
                />
              </div>
              <p className="text-ink-2 absolute right-full bottom-0 mr-[1%] w-[100%] text-right text-[1cqw] leading-snug">
                {item.desc}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
