import { useLandingI18n } from '../../i18n';

const PILL_POSITIONS = [
  'left-[11.9%] bottom-[23.3cqw] -rotate-[15deg]',
  'left-[26.8%] bottom-[24cqw]',
  'left-[40.5%] bottom-[16.6cqw] -rotate-[15deg]',
  'left-[52.9%] bottom-[18.4cqw] rotate-[10deg]',
  'left-[66.2%] bottom-[22.9cqw] rotate-[45deg]',
  'left-[78.3%] bottom-[19.2cqw] -rotate-[15deg]',
];

export function AboutHero() {
  const { t } = useLandingI18n();
  const pills = (t('about.hero.pills') || []) as string[];

  return (
    <section className="@container relative -mt-[72px] aspect-[1038/434] min-h-[360px] w-full overflow-hidden bg-gradient-to-b from-[#55b9cc] via-[#2a84c6] to-[#0045bb]">
      {pills.map((pill, i) => (
        <span
          key={pill}
          className={`font-display absolute rounded-[1.8cqw] border-2 border-white/50 px-[1.6cqw] py-[1cqw] text-[2.5cqw] leading-none text-white/70 ${PILL_POSITIONS[i]}`}
        >
          {pill}
        </span>
      ))}
      <h1 className="font-display absolute bottom-[-9.7cqw] left-[4.6cqw] bg-[linear-gradient(to_bottom,rgba(255,255,255,0.85)_0%,rgba(255,255,255,0.05)_68%)] bg-clip-text text-[37.7cqw] leading-none font-medium tracking-tight whitespace-nowrap text-transparent">
        {t('about.hero.title')}
      </h1>
    </section>
  );
}
