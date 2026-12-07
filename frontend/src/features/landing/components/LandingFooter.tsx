import { useLandingI18n } from '../i18n';
import { LandingContactForm } from './LandingContactForm';

export function LandingFooter() {
  const { t, lang } = useLandingI18n();
  const year = new Date().getFullYear();

  return (
    <footer className="text-black">
      <div className="relative overflow-hidden bg-white">
        <img
          src="/figma/soft-skills-footer-banner.png"
          alt={
            lang === 'en'
              ? 'SoftSkill AI learners practicing communication and presentation skills'
              : 'Học viên SoftSkill AI rèn luyện kỹ năng giao tiếp và thuyết trình'
          }
          className="aspect-[1930/560] w-full object-cover object-[center_26%]"
        />
      </div>

      <LandingContactForm />

      <div className="bg-[linear-gradient(180deg,rgba(12,181,178,0)_0%,rgba(12,181,178,1)_100%)]">
        <div className="px-[clamp(1rem,calc(0.5rem+6vw),14rem)] pt-12 pb-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            <div className="flex flex-col">
              <span className="font-display text-xl font-semibold tracking-tight">
                {t('home:footer.brand')}
              </span>
              <p className="mt-3 max-w-[230px] text-sm whitespace-pre-line text-black/80">
                {t('common:footer.address')}
              </p>
              <a href="#" className="mt-auto inline-flex min-h-[44px] items-center pt-4 text-sm hover:underline">
                {t('home:footer.terms')}
              </a>
            </div>

            <div className="flex flex-col">
              <h4 className="text-xl font-semibold tracking-tight">
                {t('common:footer.training')}
              </h4>
              <ul className="mt-2 space-y-0.5 text-sm">
                <li>
                  <a href="#" className="inline-flex min-h-[44px] items-center hover:underline">{t('common:nav.home')}</a>
                </li>
                <li>
                  <a href="#courses" className="inline-flex min-h-[44px] items-center hover:underline">{t('common:nav.courses')}</a>
                </li>
                <li>
                  <a href="#outcomes" className="inline-flex min-h-[44px] items-center hover:underline">{t('common:nav.competitions')}</a>
                </li>
              </ul>
              <a
                href="https://dfl24.com/privacy-policy"
                target="_blank"
                rel="noreferrer"
                className="mt-auto inline-flex min-h-[44px] items-center pt-4 text-sm hover:underline"
              >
                {t('home:footer.privacy')}
              </a>
            </div>

            <div className="flex flex-col items-start gap-1 lg:pt-1 sm:items-end">
              <h4 className="text-xl font-semibold tracking-tight">
                {t('common:footer.contact')}
              </h4>
              <a href="mailto:support@softskill.ai" className="inline-flex min-h-[44px] items-center text-sm hover:underline">
                support@softskill.ai
              </a>
              <div className="flex gap-4 text-sm">
                <a href="https://www.linkedin.com/in/son-truong-thanh/" target="_blank" rel="noreferrer" className="inline-flex min-h-[44px] items-center hover:underline">
                  LinkedIn ↗
                </a>
                <a
                  href="https://www.facebook.com/truong.thanh.son.98218?locale=vi_VN"
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[44px] items-center hover:underline"
                >
                  Facebook ↗
                </a>
              </div>
            </div>
          </div>
        </div>

        <div aria-hidden="true" className="font-display overflow-hidden whitespace-nowrap text-[clamp(3.25rem,18vw,16rem)] font-semibold leading-[0.72] tracking-[-0.08em] text-white/35">
          SOFTSKILL AI
        </div>
      </div>

      <div className="bg-ink-1 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-sm font-light text-white">
        {t('home:footer.copyright', { year })}
      </div>
    </footer>
  );
}
