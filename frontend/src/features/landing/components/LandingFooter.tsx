import { Link } from 'react-router';
import { ArrowUpRight } from 'lucide-react';
import { useLandingI18n } from '../i18n';
import { LandingContactForm } from './LandingContactForm';

export function LandingFooter() {
  const { t, lang } = useLandingI18n();
  const year = new Date().getFullYear();

  return (
    <footer className="text-ink-1">
      <LandingContactForm />

      <div className="relative overflow-hidden bg-white">
        <img
          src="/figma/soft-skills-footer-banner-wide.webp"
          width={1930}
          height={560}
          alt={
            lang === 'en'
              ? 'SoftSkill AI learners practicing communication and presentation skills'
              : 'Học viên SoftSkill AI rèn luyện kỹ năng giao tiếp và thuyết trình'
          }
          loading="lazy"
          decoding="async"
          className="block h-auto w-full"
        />
      </div>

      <div className="overflow-hidden bg-gradient-to-b from-aqua-50 to-aqua-400">
        <div className="mx-auto w-full max-w-[1240px] px-5 pb-8 pt-12 sm:px-10 lg:w-[78%] lg:px-0 lg:pb-14 lg:pt-16">
          <div className="grid grid-cols-1 gap-x-8 gap-y-9 sm:grid-cols-[1fr_1fr] lg:grid-cols-[1fr_1fr_1.3fr]">
            <div className="flex min-w-0 flex-col">
              <Link to="/" className="font-display w-fit text-lg font-semibold tracking-tight hover:text-brand-blue">
                {t('home:footer.brand')}
              </Link>
              <p className="mt-3 max-w-[240px] whitespace-pre-line text-sm leading-relaxed text-ink-2">
                {t('common:footer.address')}
              </p>
            </div>

            <nav aria-label={t('common:footer.training')} className="min-w-0">
              <h2 className="text-lg font-semibold tracking-tight">{t('common:footer.training')}</h2>
              <ul className="mt-2 space-y-1 text-sm">
                <li>
                  <Link to="/" className="inline-flex min-h-9 items-center hover:underline">{t('common:nav.home')}</Link>
                </li>
                <li>
                  <Link to="/catalog" className="inline-flex min-h-9 items-center hover:underline">{t('common:nav.courses')}</Link>
                </li>
                <li>
                  <Link to="/achievements" className="inline-flex min-h-9 items-center hover:underline">{t('common:nav.achievements')}</Link>
                </li>
              </ul>
            </nav>

            <div className="flex min-w-0 flex-col items-start lg:items-end">
              <h2 className="text-lg font-semibold tracking-tight">{t('common:footer.contact')}</h2>
              <a href="mailto:support@softskill.ai" className="mt-2 inline-flex min-h-9 items-center text-sm hover:underline">
                support@softskill.ai
              </a>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm lg:justify-end">
                <a href="https://www.linkedin.com/in/son-truong-thanh/" target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1 hover:underline">
                  LinkedIn <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
                <a
                  href="https://www.facebook.com/truong.thanh.son.98218?locale=vi_VN"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-9 items-center gap-1 hover:underline"
                >
                  Facebook <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-1 text-sm sm:grid-cols-2 lg:mt-10 lg:grid-cols-[1fr_1fr_1.3fr]">
            <a href="#" className="inline-flex min-h-9 w-fit items-center hover:underline">
              {t('home:footer.terms')}
            </a>
            <a
              href="https://dfl24.com/privacy-policy"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-9 w-fit items-center hover:underline"
            >
              {t('home:footer.privacy')}
            </a>
          </div>
        </div>

        <div aria-hidden="true" className="footer-wordmark font-display">SOFTSKILL AI</div>
      </div>

      <div className="bg-ink-1 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-xs font-light leading-relaxed text-white sm:text-sm">
        {t('home:footer.copyright', { year })}
      </div>
    </footer>
  );
}
