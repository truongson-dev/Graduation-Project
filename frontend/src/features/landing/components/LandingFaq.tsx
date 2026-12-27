import { useState } from 'react';
import { useLandingI18n } from '../i18n';

export type FaqItem = { question: string; answer: string };

type FaqProps = {
  items?: FaqItem[];
  intro?: string;
};

export function LandingFaq({ items: customItems, intro }: FaqProps = {}) {
  const { t, tList } = useLandingI18n();
  const items = Array.isArray(customItems) ? customItems : tList<FaqItem>('courses:detail.faqItems');
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section
      id="faq"
      className="mx-auto max-w-[1060px] px-[clamp(1rem,calc(0.667rem+1.667vw),2rem)] py-[clamp(3.5rem,7vw,6rem)]"
    >
      <h2 className="font-display text-ink-1 text-balance text-center text-[clamp(1.875rem,calc(1.3rem+2.5vw),3rem)] font-medium tracking-tight">
        {t('courses:detail.faq')}
      </h2>
      <p className="text-ink-3 mt-3 text-pretty text-center text-[clamp(1rem,calc(0.94rem+0.25vw),1.125rem)] leading-relaxed">
        {intro ?? t('courses:detail.faqIntro')}
      </p>

      <div className="divide-line mt-10 divide-y">
        {items.map((item, i) => {
          const isRowOpen = open === i;
          return (
            <div key={i} className="py-1">
              <button
                type="button"
                onClick={() => setOpen(isRowOpen ? null : i)}
                aria-expanded={isRowOpen}
                className="flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-4 py-4 text-start"
              >
                <span className="text-ink-1 text-[clamp(1.0625rem,calc(0.95rem+0.6vw),1.375rem)] leading-snug font-light">
                  {item.question}
                </span>
                <span
                  aria-hidden="true"
                  className="text-ink-2 inline-flex size-10 shrink-0 items-center justify-center text-2xl font-light"
                >
                  {isRowOpen ? '×' : '+'}
                </span>
              </button>
              {isRowOpen && <p className="text-ink-2 pb-5 text-pretty leading-relaxed">{item.answer}</p>}
            </div>
          );
        })}
      </div>

      <div className="mt-10 flex justify-center">
        <a
          href="#contact"
          className="border-line text-ink-2 hover-fine:hover:border-ink-1 hover-fine:hover:text-ink-1 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border px-6 py-3 text-sm font-medium transition-colors active:scale-[0.98] forced-colors:border-[ButtonText]"
        >
          <span>{t('home:faq.stillQuestions')}</span>
          <span aria-hidden="true" className="rtl:rotate-180">→</span>
        </a>
      </div>
    </section>
  );
}
