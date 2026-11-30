import { useLandingI18n } from '../../i18n';
import { ArrowsDown, SparkleLarge } from '../LandingIcons';

type InfoCard = { title: string; desc: string };

const CARD_LAYOUT = [
  'left-[27.2%] top-[3.5%] h-[45%] w-[22.3%] border-primary bg-white',
  'left-[50.7%] top-[3.5%] h-[45%] w-[22.5%] border-brand-blue bg-brand-blue text-white [clip-path:polygon(0_0,52%_0,100%_49%,100%_100%,0_100%)]',
  'left-[27.2%] top-[51.2%] h-[45.3%] w-[22.3%] border-brand-blue bg-white',
  'left-[74.6%] top-[26.5%] h-[70%] w-[22.2%] border-primary bg-white',
];

export function AboutIntro() {
  const { t } = useLandingI18n();
  const cards = (t('about.aboutUs.cards') || []) as InfoCard[];
  const tail = t('about.quote.tail') || '';

  return (
    <>
      <section className="flex flex-col items-center bg-[#0cb5b2] px-6 pt-24 pb-24 text-center text-white sm:pt-32">
        <p className="font-display max-w-[560px] text-3xl leading-snug font-normal text-[#8a8a8a] sm:text-[32px]">
          <span className="text-primary">{t('about.quote.lead')}</span>
          {t('about.quote.a1')}
          {t('about.quote.m1')}
          {t('about.quote.a2')}
          {t('about.quote.m2')}
          {t('about.quote.a3')}
          {tail.slice(0, -1)}
          <span className="text-primary">{tail.slice(-1)}</span>
        </p>
        <ArrowsDown className="text-primary/50 mt-6 h-9 w-8" />
      </section>

      <section className="mx-auto max-w-[1302px] px-6 py-12">
        {/* Mobile: stacked */}
        <div className="space-y-4 lg:hidden">
          <h2 className="font-display border-ink-1 inline-block rounded-2xl border-2 px-6 py-3 text-2xl font-medium">
            <span className="text-brand-blue">{t('about.aboutUs.badgeAccent')}</span>
            {t('about.aboutUs.badgeTail')}
          </h2>
          <img
            src="/figma/about-us.png"
            alt=""
            className="aspect-square w-full rounded-3xl object-cover"
          />
          {cards.map((card, i) => (
            <article
              key={card.title}
              className={`flex min-h-[220px] flex-col justify-between rounded-[28px] border-[3px] p-6 ${
                i === 1
                  ? 'border-brand-blue bg-brand-blue text-white'
                  : i === 2
                    ? 'border-brand-blue bg-white'
                    : 'border-primary bg-white'
              }`}
            >
              <h3
                className={`font-display text-lg font-medium whitespace-pre-line ${
                  i === 1 ? 'text-white' : 'text-ink-1'
                }`}
              >
                {card.title}
              </h3>
              <p className={`text-sm ${i === 1 ? 'text-white' : 'text-ink-2'}`}>{card.desc}</p>
            </article>
          ))}
        </div>

        {/* Desktop */}
        <div className="@container relative hidden aspect-[1024/510] lg:block">
          <h2 className="font-display absolute top-[42%] left-[4.8%] text-[2.9cqw] leading-none font-medium text-[#8a8a8a]">
            {t('about.aboutUs.badgeAccent')}
            {t('about.aboutUs.badgeTail')}
          </h2>
          <img
            src="/figma/about-us.png"
            alt=""
            className="absolute top-[51%] left-[4.2%] h-[45.5%] w-[21.8%] rounded-[1.6cqw] object-cover"
          />
          {cards.map((card, i) => (
            <article
              key={card.title}
              className={`absolute flex flex-col justify-between rounded-[2cqw] border-[3px] p-[3cqw] ${CARD_LAYOUT[i]}`}
            >
              <h3
                className={`font-display text-[1.75cqw] leading-snug font-medium whitespace-pre-line ${
                  i === 1 ? 'text-white' : 'text-ink-1'
                }`}
              >
                {card.title}
              </h3>
              <p className={`text-[1.1cqw] leading-snug ${i === 1 ? 'text-white' : 'text-ink-2'}`}>
                {card.desc}
              </p>
            </article>
          ))}
          <SparkleLarge className="text-brand-blue absolute top-[5.5%] left-[69.3%] h-[3.2cqw] w-[3.2cqw]" />
          <p className="absolute top-[53%] left-[53.9%] w-[20%] text-[0.95cqw] leading-snug whitespace-pre-line text-[#6b6b6b]">
            {t('about.aboutUs.caption')}
          </p>
        </div>
      </section>
    </>
  );
}
