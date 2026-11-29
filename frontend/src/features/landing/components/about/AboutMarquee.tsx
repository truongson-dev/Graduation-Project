import { useLandingI18n } from '../../i18n';
import { SparkleLarge } from '../LandingIcons';

export function AboutMarquee() {
  const { t } = useLandingI18n();
  const phrases = (t('about.marquee') || []) as string[];
  const loop = [...phrases, ...phrases, ...phrases, ...phrases];

  return (
    <section className="relative py-10">
      <div
        className="bg-brand-blue absolute top-6 right-0 h-7 w-[41%] [clip-path:polygon(0_100%,100%_0,100%_100%)]"
        aria-hidden
      />
      <div
        className="bg-brand-blue absolute bottom-0 left-0 h-9 w-[53%] [clip-path:polygon(0_0,100%_0,0_100%)]"
        aria-hidden
      />
      <div className="relative overflow-hidden bg-gradient-to-r from-[#d3f6f8] via-[#e6fafb] to-white py-6">
        <ul className="animate-marquee flex w-max items-center gap-8 whitespace-nowrap">
          {loop.map((phrase, i) => (
            <li key={i} className="font-display text-ink-1 flex items-center gap-8 text-lg">
              <SparkleLarge className="text-brand-blue h-5 w-5" />
              {phrase}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
