import { useLandingI18n } from '../../i18n';
import { SparkleLarge } from '../LandingIcons';

export function AboutMarquee() {
  const { tList } = useLandingI18n();
  const phrases = tList<string>('about.marquee');
  const loop = [...phrases, ...phrases, ...phrases, ...phrases];

  return (
    <section className="relative py-10">
      <div
        className="bg-aqua-400 absolute top-6 right-0 h-7 w-[41%] [clip-path:polygon(0_100%,100%_0,100%_100%)]"
        aria-hidden
      />
      <div
        className="bg-aqua-400 absolute bottom-0 left-0 h-9 w-[53%] [clip-path:polygon(0_0,100%_0,0_100%)]"
        aria-hidden
      />
      <div className="relative overflow-hidden bg-gradient-to-r from-[#e5f6f5] via-brand-50 to-white py-6">
        <ul className="animate-marquee flex w-max items-center gap-8 whitespace-nowrap">
          {loop.map((phrase, i) => (
            <li key={i} className="font-display text-ink-1 flex items-center gap-8 text-lg">
              <SparkleLarge className="text-aqua-400 h-5 w-5" />
              {phrase}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
