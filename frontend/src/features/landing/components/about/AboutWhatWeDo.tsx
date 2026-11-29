import { useLandingI18n } from '../../i18n';
import { SparkleLarge } from '../LandingIcons';

type Card = { title: string; desc: string };

const CARD_BG = [
  'from-[#74cfe8] via-[#a6dcef] to-white',
  'from-[#8fe0d8] via-[#b9ece7] to-white',
  'from-[#f8eb94] via-[#f4efb8] to-white',
  'from-[#9fd0ee] via-[#c3dcf2] to-white',
];

function WhatCard({ card, i, className }: { card: Card; i: number; className?: string }) {
  if (!card) return null;
  return (
    <article
      className={`flex flex-col justify-between rounded-[20px] border-2 border-white/70 bg-gradient-to-b p-5 shadow-[0_0_24px_rgba(255,255,255,0.8)] lg:pt-[4.3cqw] lg:pr-[3cqw] lg:pb-[5.5cqw] lg:pl-[3.3cqw] ${CARD_BG[i]} ${className ?? ''}`}
    >
      <h3 className="font-display text-ink-1 text-lg leading-snug font-medium whitespace-pre-line lg:text-[1.55cqw]">
        {card.title}
      </h3>
      <p className="text-ink-2 ml-auto text-right text-sm leading-snug lg:text-[1.02cqw]">
        {card.desc}
      </p>
    </article>
  );
}

export function AboutWhatWeDo() {
  const { t } = useLandingI18n();
  const cards = (t('about.whatWeDo.cards') || []) as Card[];

  return (
    <section className="relative overflow-hidden bg-[radial-gradient(ellipse_at_50%_35%,#fbfbe0_0%,#c9f1f2_50%,#ffffff_100%)] px-6 pt-28 pb-56">
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-white to-transparent"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-64 bg-gradient-to-t from-white to-transparent"
        aria-hidden
      />
      <SparkleLarge className="text-primary/30 pointer-events-none absolute top-[6%] right-[26%] h-[200px] w-[200px] blur-[6px]" />

      <div className="@container relative mx-auto max-w-[1294px]">
        <h2 className="font-display text-center text-5xl font-medium tracking-tight text-[#475a5a] sm:text-7xl lg:text-[9.6cqw] lg:leading-none">
          {t('about.whatWeDo.title')}
        </h2>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:hidden">
          {cards.map((card, i) => (
            <WhatCard key={card.title} card={card} i={i} className="min-h-[260px]" />
          ))}
        </div>

        {cards.length >= 4 && (
          <div className="relative mt-[1.4cqw] hidden aspect-[1294/330] lg:block">
            <WhatCard card={cards[0]} i={0} className="absolute top-0 left-[4%] h-[90%] w-[22%]" />
            <div
              className="absolute top-[-8%] left-[25.5%] h-[100%] w-[23%] -rotate-[10deg] rounded-[20px] border-2 border-white/70 bg-white/30"
              aria-hidden
            />
            <WhatCard
              card={cards[1]}
              i={1}
              className="absolute top-[8%] left-[26.5%] h-[100%] w-[23%] rotate-[6deg]"
            />
            <WhatCard card={cards[2]} i={2} className="absolute top-0 left-[50.7%] h-[90%] w-[22%]" />
            <WhatCard card={cards[3]} i={3} className="absolute top-0 left-[74%] h-[90%] w-[22%]" />
          </div>
        )}
      </div>
    </section>
  );
}
