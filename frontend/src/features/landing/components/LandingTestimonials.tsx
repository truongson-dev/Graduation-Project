import { useEffect, useRef, useState } from 'react';
import { useLandingI18n } from '../i18n';
import { SparkleLarge } from './LandingIcons';

type Testimonial = { quote: string; author: string };

const CARDS = [
  'testimonial-card--blue lg:-rotate-[9deg] lg:translate-y-3 lg:[--testimonial-start-x:216%]',
  'testimonial-card--green lg:-rotate-[6deg] lg:-translate-y-10 lg:[--testimonial-start-x:108%]',
  'testimonial-card--mint lg:-translate-y-12',
  'testimonial-card--sky lg:rotate-[6deg] lg:-translate-y-7 lg:[--testimonial-start-x:-108%]',
  'testimonial-card--cream lg:rotate-[9deg] lg:translate-y-3 lg:[--testimonial-start-x:-216%]',
];

export function LandingTestimonials() {
  const { t, tList } = useLandingI18n();
  const items = tList<Testimonial>('home:testimonials.items');
  const railRef = useRef<HTMLDivElement>(null);
  const [motionState, setMotionState] = useState<'idle' | 'ready' | 'revealed'>('idle');

  useEffect(() => {
    const rail = railRef.current;
    if (!rail || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.25) setMotionState('revealed');
        else if (!entry.isIntersecting) setMotionState('ready');
      },
      { threshold: [0, 0.25] },
    );
    observer.observe(rail);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="testimonials" className="testimonial-section relative isolate overflow-hidden">
      <div aria-hidden="true" className="testimonial-glow pointer-events-none absolute inset-0" />
      <SparkleLarge className="pointer-events-none absolute -left-24 top-12 size-56 text-white/55 blur-[13px] lg:-left-44 lg:top-[8%] lg:size-[28rem]" />
      <SparkleLarge className="pointer-events-none absolute -right-24 bottom-4 size-56 text-white/55 blur-[13px] lg:-right-44 lg:bottom-[2%] lg:size-[27rem]" />

      <div className="relative mx-auto max-w-[1680px]">
        <h2 className="testimonial-heading font-display mx-auto text-balance text-center font-medium tracking-tight">
          <span>{t('home:testimonials.headingFirst')}</span>{' '}
          <span>{t('home:testimonials.headingSecond')}</span>
        </h2>

        <div
          ref={railRef}
          className="testimonial-rail relative z-10 flex snap-x snap-mandatory overflow-x-auto px-2 pb-5 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0"
        >
          {items.map((item, i) => (
            <figure
              key={i}
              style={{ animationDelay: motionState === 'revealed' ? `${Math.abs(2 - (i % CARDS.length)) * 65}ms` : undefined }}
              className={`testimonial-card flex w-[min(78vw,290px)] shrink-0 snap-start flex-col justify-between lg:min-w-0 lg:w-auto ${CARDS[i % CARDS.length]} ${motionState === 'revealed' ? 'testimonial-fan-in' : motionState === 'ready' ? 'testimonial-fan-ready' : ''}`}
            >
              <blockquote className="text-pretty leading-relaxed text-ink-2">
                &ldquo;{item.quote}&rdquo;
              </blockquote>
              <figcaption className="mt-5 text-xs font-medium leading-relaxed text-aqua-800 lg:mt-5">
                <span aria-hidden="true" className="mb-2 block h-px w-16 bg-aqua-800/65 lg:ms-auto lg:w-20" />
                {item.author}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
