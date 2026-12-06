import { useLandingI18n } from '../../i18n';

const PILL_POSITIONS = [
  'left-[8%] top-[25%] -rotate-[15deg]',
  'left-[24%] top-[17%] rotate-[8deg]',
  'left-[39%] top-[24%] -rotate-[12deg]',
  'left-[55%] top-[16%] rotate-[8deg]',
  'left-[70%] top-[23%] rotate-[35deg]',
  'left-[84%] top-[28%] -rotate-[15deg]',
];

export function AboutHero() {
  const { t } = useLandingI18n();
  const pills = (t('about.hero.pills') || []) as string[];

  return (
    <section className="@container relative -mt-[72px] min-h-screen w-full overflow-hidden bg-gradient-to-b from-[#55b9cc] via-[#2a84c6] to-[#0045bb]">
      {pills.map((pill, i) => (
        <span
          key={pill}
          className={`font-display absolute z-10 rounded-[1.8cqw] border-2 border-white/50 px-[1.3cqw] py-[0.8cqw] text-[2cqw] leading-none text-white/70 ${PILL_POSITIONS[i]}`}
        >
          {pill}
        </span>
      ))}
      <h1 className="font-display absolute top-1/2 left-1/2 max-w-[90%] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap bg-[linear-gradient(to_bottom,rgba(255,255,255,0.85)_0%,rgba(255,255,255,0.05)_68%)] bg-clip-text text-[24cqw] leading-none font-medium tracking-tight text-center text-transparent">
        {t('about.hero.title')}
      </h1>
    </section>
  );
}
