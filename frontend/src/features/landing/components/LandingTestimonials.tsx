import { useState, useRef, useEffect } from 'react';
import { useLandingI18n } from '../i18n';
import { SparkleLarge } from './LandingIcons';

type Testimonial = { quote: string; author: string };

const CARDS = [
  {
    tint: 'to-[#0048bc]/25',
    rot: 'lg:-rotate-[9deg]',
    shift: 'lg:translate-y-6',
    groupedX: 'lg:translate-x-[210%]',
  },
  {
    tint: 'to-[#ffdf35]/25',
    rot: 'lg:-rotate-[6deg]',
    shift: 'lg:-translate-y-6',
    groupedX: 'lg:translate-x-[105%]',
  },
  { tint: 'to-[#0cb5b2]/25', rot: '', shift: 'lg:translate-y-6', groupedX: 'translate-x-0' },
  {
    tint: 'to-[#0055dd]/25',
    rot: 'lg:rotate-[6deg]',
    shift: 'lg:-translate-y-6',
    groupedX: 'lg:-translate-x-[105%]',
  },
  {
    tint: 'to-[#ffc035]/25',
    rot: 'lg:rotate-[9deg]',
    shift: 'lg:translate-y-6',
    groupedX: 'lg:-translate-x-[210%]',
  },
];

export function LandingTestimonials() {
  const { t } = useLandingI18n();
  const items: Testimonial[] = t('home:testimonials.items');
  const [isRevealed, setIsRevealed] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsRevealed(true);
        } else {
          setIsRevealed(false);
        }
      },
      { threshold: 0.4 },
    );
    if (sectionRef.current) observer.observe(sectionRef.current);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      id="testimonials"
      ref={sectionRef}
      className="relative overflow-x-clip bg-white px-[clamp(1rem,calc(0.667rem+1.667vw),2rem)] py-[clamp(4rem,8vw,8rem)]"
    >
      {/* Soft teal glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-80 [background:radial-gradient(45%_70%_at_18%_50%,#0cb5b2_0%,transparent_72%),radial-gradient(58%_85%_at_50%_50%,#5ce1e6_0%,transparent_72%),radial-gradient(45%_70%_at_82%_50%,#0cb5b2_0%,transparent_72%)]"
      />

      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-white to-transparent"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent"
      />

      {/* Faint white sparkles */}
      <SparkleLarge className="pointer-events-none absolute top-[10%] -left-28 h-[360px] w-[360px] text-white/50 blur-[8px]" />
      <SparkleLarge className="pointer-events-none absolute top-[46%] -right-28 h-[360px] w-[360px] text-white/50 blur-[8px]" />

      <div className="relative z-10">
        <h2 className="font-display mx-auto max-w-[1100px] text-balance bg-gradient-to-b from-white/0 to-white bg-clip-text text-center text-[clamp(2.25rem,calc(1rem+6.5vw),8.5rem)] leading-[0.95] font-medium tracking-tight text-transparent">
          {t('home:testimonials.heading')}
        </h2>

        <div className="mx-auto -mt-3 flex max-w-[1320px] snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-2 [-ms-overflow-style:none] [scrollbar-width:none] sm:-mt-6 sm:flex-wrap sm:items-center sm:justify-center sm:gap-5 sm:overflow-visible sm:px-0 sm:pb-0 lg:-mt-14 lg:flex-nowrap lg:gap-4 [&::-webkit-scrollbar]:hidden">
          {(items || []).map((item, i) => {
            const card = CARDS[i % CARDS.length];
            return (
              <figure
                key={i}
                className={`flex w-[min(78vw,272px)] shrink-0 snap-start flex-col rounded-[28px] sm:rounded-[32px] border border-white/40 bg-gradient-to-b from-white/25 ${card.tint} p-5 text-end shadow-[0_16px_40px_-20px_rgba(0,0,0,0.35)] backdrop-blur-sm transition-all duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none motion-reduce:transform-none sm:w-60 sm:snap-none lg:w-[18.5%] ${card.rot} ${isRevealed ? `${card.shift} translate-x-0` : `${card.groupedX} translate-y-0`}`}
              >
                <div className="flex flex-1 items-center justify-end">
                  <blockquote className="text-pretty text-sm leading-relaxed font-normal text-black lg:text-[13px] lg:font-light">
                    &ldquo;{item.quote}&rdquo;
                  </blockquote>
                </div>
                <div className="mt-6">
                  <div className="mb-2 ms-auto h-px w-16 bg-black/50" />
                  <figcaption className="text-xs text-black/65 lg:text-[11px]">{item.author}</figcaption>
                </div>
              </figure>
            );
          })}
        </div>
      </div>
    </section>
  );
}
