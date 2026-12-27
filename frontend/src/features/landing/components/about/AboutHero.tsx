import { useLandingI18n } from '../../i18n';

const PILL_POSITIONS = [
  'left-[8%] top-[43%] -rotate-[15deg] sm:top-[35%]',
  'left-[24%] top-[35%] rotate-[8deg] sm:top-[27%]',
  'left-[39%] top-[42%] -rotate-[12deg] sm:top-[34%]',
  'left-[55%] top-[34%] rotate-[8deg] sm:top-[26%]',
  'left-[70%] top-[41%] rotate-[35deg] sm:top-[33%]',
  'left-[84%] top-[46%] -rotate-[15deg] sm:top-[38%]',
];

export function AboutHero() {
  const { t, tList } = useLandingI18n();
  const pills = tList<string>('about.hero.pills');

  return (
    <section className="@container relative -mt-[66px] min-h-svh w-full overflow-hidden bg-gradient-to-b from-aqua-200 via-aqua-300 to-aqua-400 lg:-mt-[68px]">
      {pills.map((pill, i) => (
        <span
          key={pill}
          className={`font-display absolute z-10 rounded-full border border-white/80 bg-white/45 px-[1.3cqw] py-[0.8cqw] text-[clamp(0.625rem,2cqw,1.5rem)] leading-none text-brand-800 ${PILL_POSITIONS[i]}`}
        >
          {pill}
        </span>
      ))}
      <h1 className="font-display absolute top-[66%] left-1/2 max-w-[94%] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap bg-[linear-gradient(to_bottom,rgba(255,255,255,0.98)_0%,rgba(255,255,255,0.18)_100%)] bg-clip-text text-[min(22cqw,49svh)] leading-none font-medium tracking-tight text-center text-transparent sm:top-[72%]">
        {t('about.hero.title')}
      </h1>
    </section>
  );
}
