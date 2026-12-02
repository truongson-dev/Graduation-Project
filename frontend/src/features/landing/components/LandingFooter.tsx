import { useLandingI18n } from '../i18n';

export function LandingFooter() {
  const { t } = useLandingI18n();
  const year = new Date().getFullYear();

  return (
    <footer className="text-black">
      <div className="relative overflow-hidden">
        <img
          src="/vn-students-classroom.png"
          alt="Sinh viên Việt Nam học tập cùng nhau"
          className="aspect-[1930/462] w-full object-cover object-center brightness-[0.72]"
        />
        <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-r from-black/55 via-black/25 to-black/50 px-6 text-center">
          <p className="font-display max-w-3xl text-2xl font-semibold text-white sm:text-4xl">
            Tự tin giao tiếp. Thuyết trình cuốn hút. Sẵn sàng bứt phá.
          </p>
        </div>
      </div>

      <div className="bg-[linear-gradient(180deg,rgba(12,181,178,0)_0%,rgba(12,181,178,1)_100%)]">
        <div className="px-[clamp(1.5rem,12vw,230px)] pt-12 pb-8">
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-3">
            <div className="flex flex-col">
              <span className="font-display text-xl font-semibold tracking-tight">
                {t('home:footer.brand')}
              </span>
              <p className="mt-3 max-w-[230px] text-sm whitespace-pre-line text-black/80">
                {t('common:footer.address')}
              </p>
              <a href="mailto:support@softskill.ai" className="mt-2 inline-block text-sm hover:underline">
                support@softskill.ai
              </a>
              <a href="#" className="mt-auto pt-6 text-sm hover:underline">
                {t('home:footer.terms')}
              </a>
            </div>

            <div className="flex flex-col">
              <h4 className="text-xl font-semibold tracking-tight">
                {t('common:footer.training')}
              </h4>
              <ul className="mt-3 space-y-1.5 text-sm">
                <li>
                  <a href="#" className="hover:underline">{t('common:nav.home')}</a>
                </li>
                <li>
                  <a href="#courses" className="hover:underline">{t('common:nav.courses')}</a>
                </li>
                <li>
                  <a href="#outcomes" className="hover:underline">{t('common:nav.competitions')}</a>
                </li>
              </ul>
              <a
                href="https://dfl24.com/privacy-policy"
                target="_blank"
                rel="noreferrer"
                className="mt-auto pt-6 text-sm hover:underline"
              >
                {t('home:footer.privacy')}
              </a>
            </div>

            <div className="flex flex-col items-start sm:items-end gap-2 lg:pt-1">
              <div className="flex gap-4 text-sm">
                <a href="https://www.linkedin.com/in/son-truong-thanh/" target="_blank" rel="noreferrer" className="hover:underline">
                  LinkedIn ↗
                </a>
                <a
                  href="https://www.facebook.com/truong.thanh.son.98218?locale=vi_VN"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:underline"
                >
                  Facebook ↗
                </a>
              </div>
            </div>
          </div>
        </div>

        <div aria-hidden className="font-display overflow-hidden whitespace-nowrap text-[clamp(5rem,18vw,16rem)] font-semibold leading-[0.72] tracking-[-0.08em] text-white/35">
          SOFTSKILL AI
        </div>
      </div>

      <div className="bg-ink-1 py-4 text-center text-sm font-light text-white">
        {t('home:footer.copyright', { year })}
      </div>
    </footer>
  );
}
