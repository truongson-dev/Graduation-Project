import { useLandingI18n } from '../../i18n';
import { ArrowsDown } from '../LandingIcons';

type Principle = { title: string; desc: string };

const CARD_STYLES = [
  'pt-[4.6cqw] left-[13.9%] top-[24.3%] h-[25.4%] w-[48.8%] -rotate-[0.5deg] from-white via-[#d9f6f6] to-[#a2eaea]',
  'z-10 pt-[5.3cqw] left-[23.6%] top-[43.6%] h-[26.9%] w-[49%] rotate-[1.5deg] from-white to-[#eef2ff] shadow-[0_18px_40px_-14px_rgba(80,110,200,0.35)]',
  'pt-[8cqw] left-[37.5%] top-[64%] h-[27.7%] w-[48.8%] -rotate-[2deg] from-[#e5ecfb] to-[#f3f6fd] shadow-[0_18px_40px_-14px_rgba(80,110,200,0.3)]',
];

export function AboutPrinciples() {
  const { t } = useLandingI18n();
  const items = (t('about.principles.items') || []) as Principle[];

  const heading = (
    <h2 className="font-display text-ink-1 text-center text-4xl font-medium lg:text-[4cqw] lg:leading-none">
      {t('about.principles.lead')}
      <span className="text-primary">{t('about.principles.accent')}</span>
    </h2>
  );

  return (
    <section className="mx-auto max-w-[940px] px-6 py-16">
      {/* Mobile */}
      <div className="lg:hidden">
        {heading}
        <div className="mt-10 space-y-4">
          <img src="/figma/about-principle-1.png" alt="" className="w-full rounded-2xl" />
          {items.map((item) => (
            <article
              key={item.title}
              className="rounded-3xl bg-gradient-to-b from-white to-[#e5f5fa] p-6 shadow-md"
            >
              <h3 className="font-display text-ink-1 text-lg font-medium">{item.title}</h3>
              <p className="text-ink-3 mt-3 text-sm">{item.desc}</p>
            </article>
          ))}
          <img src="/figma/about-principle-2.png" alt="" className="w-full rounded-2xl" />
        </div>
      </div>

      {/* Desktop */}
      <div className="@container relative hidden aspect-[940/700] lg:block">
        <div className="absolute top-[1%] left-0 w-full">{heading}</div>
        {items.map((item, i) => (
          <article
            key={item.title}
            className={`absolute flex flex-col justify-between rounded-[2.4cqw] bg-gradient-to-b pr-[5cqw] pb-[5cqw] pl-[4.4cqw] ${CARD_STYLES[i]}`}
          >
            <h3 className="font-display text-ink-1 text-[1.8cqw] leading-none font-medium">
              {item.title}
            </h3>
            <p className="text-ink-3 ml-auto w-[72%] text-right text-[1.44cqw] leading-[1.3]">
              {item.desc}
            </p>
          </article>
        ))}
        <img
          src="/figma/about-principle-1.png"
          alt=""
          className="absolute top-[26.9%] left-[61.3%] z-20 aspect-[236/134] w-[25.1%] rotate-[4deg] rounded-[1.4cqw] object-cover shadow-[0_0_40px_rgba(255,230,140,0.7)]"
        />
        <img
          src="/figma/about-principle-2.png"
          alt=""
          className="absolute top-[68.3%] left-[14.4%] z-20 aspect-[229/136] w-[24.4%] -rotate-[4deg] rounded-[1.4cqw] object-cover shadow-[0_8px_30px_rgba(80,110,200,0.25)]"
        />
        <ArrowsDown className="text-primary absolute top-[96%] left-[50%] h-[4.2cqw] w-[3.7cqw] -translate-x-1/2" />
      </div>
    </section>
  );
}
