import { useLandingI18n } from '../../i18n';

export function AboutClosing() {
  const { t } = useLandingI18n();

  return (
    <section className="bg-aqua-200 px-6 py-24 text-center sm:py-32">
      <p className="font-display mx-auto max-w-[760px] text-3xl leading-snug font-normal whitespace-pre-line text-brand-950 sm:text-4xl">
        {t('about.closing.lead')}
        <span className="text-brand-600">{t('about.closing.a1')}</span>
        {t('about.closing.mid')}
        <span className="text-brand-600">{t('about.closing.a2')}</span>
        {t('about.closing.tail')}
      </p>
    </section>
  );
}
