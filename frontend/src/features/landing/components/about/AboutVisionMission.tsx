import { useLandingI18n } from '../../i18n';
import { ArrowsDown } from '../LandingIcons';

type BlockProps = { title: string; desc: string; className?: string };

function Block({ title, desc, className = '' }: BlockProps) {
  return (
    <div className={`flex gap-[3.4cqw] text-white lg:gap-[3.4cqw] ${className}`}>
      <span
        className="to-primary w-[6px] shrink-0 bg-gradient-to-b from-white lg:w-[0.6cqw]"
        aria-hidden
      />
      <div className="flex flex-col justify-between gap-8 lg:gap-0">
        <h2 className="font-display text-5xl leading-none font-medium text-white lg:text-[3.9cqw]">
          {title}
        </h2>
        <p className="text-sm leading-snug whitespace-pre-line text-white lg:text-[1.05cqw]">
          {desc}
        </p>
      </div>
    </div>
  );
}

export function AboutVisionMission() {
  const { t } = useLandingI18n();

  return (
    <section className="@container relative w-full overflow-hidden bg-white">
      {/* Mobile */}
      <div className="space-y-px lg:hidden">
        <div className="bg-brand-blue px-6 py-12">
          <ArrowsDown className="text-primary mb-6 h-8 w-7" />
          <Block title={t('about.vision.title')} desc={t('about.vision.desc')} />
        </div>
        <div className="bg-brand-blue px-6 py-12">
          <ArrowsDown className="text-primary mb-6 h-8 w-7" />
          <Block title={t('about.mission.title')} desc={t('about.mission.desc')} />
        </div>
      </div>

      {/* Desktop */}
      <div className="relative hidden aspect-[1038/455] lg:block">
        <div className="bg-brand-blue absolute top-[4.4%] left-0 h-[77.4%] w-[49.4%]" />
        <div className="bg-brand-blue absolute top-[15.8%] left-[49.4%] h-[77.4%] w-[50.6%]" />

        <ArrowsDown className="text-primary absolute top-[10.5%] left-[11.8%] h-[2.5cqw] w-[2.3cqw]" />
        <ArrowsDown className="text-primary absolute top-[25.5%] left-[62.7%] h-[2.5cqw] w-[2.3cqw]" />

        <Block
          title={t('about.vision.title')}
          desc={t('about.vision.desc')}
          className="absolute top-[21.8%] left-[11.85%] h-[37.6%] w-[30%]"
        />
        <Block
          title={t('about.mission.title')}
          desc={t('about.mission.desc')}
          className="absolute top-[37.8%] left-[62.8%] h-[37.4%] w-[30%]"
        />
      </div>
    </section>
  );
}
