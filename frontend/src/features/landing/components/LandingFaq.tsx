import { useState } from 'react';
import { useLandingI18n } from '../i18n';

type FaqItem = { question: string; answer: string };

type FaqProps = {
  items?: FaqItem[];
  intro?: string;
};

export function LandingFaq({ items: customItems, intro }: FaqProps = {}) {
  const { t } = useLandingI18n();
  const items: FaqItem[] = customItems || t('courses:detail.faqItems') || [];
  const hasFilters = customItems === undefined;
  const filters: string[] = hasFilters ? (t('home:faq.filters') || []) : [];
  const [activeFilter, setActiveFilter] = useState(0);
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="mx-auto max-w-[1060px] px-6 py-16 sm:py-24">
      <h2 className="font-display text-ink-1 text-center text-4xl font-medium tracking-tight sm:text-5xl">
        {t('courses:detail.faq')}
      </h2>
      <p className="text-ink-3 mt-3 text-center text-lg">{intro ?? t('courses:detail.faqIntro')}</p>

      {hasFilters && (
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {(filters || []).map((f, i) => (
            <button
              key={f}
              type="button"
              onClick={() => setActiveFilter(i)}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                i === activeFilter ? 'border-ink-1 text-ink-1' : 'border-line text-ink-3 hover:border-ink-2'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      )}

      <div className="divide-line mt-10 divide-y">
        {(items || []).map((item, i) => {
          const isRowOpen = open === i;
          return (
            <div key={i} className="py-2">
              <button
                type="button"
                onClick={() => setOpen(isRowOpen ? null : i)}
                aria-expanded={isRowOpen}
                className="flex w-full items-center justify-between gap-6 py-5 text-left"
              >
                <span className="text-ink-1 text-xl font-light sm:text-2xl">{item.question}</span>
                <span aria-hidden className="text-ink-2 text-2xl font-light">
                  {isRowOpen ? '×' : '+'}
                </span>
              </button>
              {isRowOpen && <p className="text-ink-2 pb-5 leading-relaxed">{item.answer}</p>}
            </div>
          );
        })}
      </div>

      <div className="mt-10 flex justify-center">
        <a
          href="#contact"
          className="border-line text-ink-2 hover:border-ink-1 hover:text-ink-1 inline-flex items-center gap-2 rounded-full border px-6 py-3 text-sm font-medium transition-colors"
        >
          {t('home:faq.stillQuestions')} <span aria-hidden>→</span>
        </a>
      </div>
    </section>
  );
}
