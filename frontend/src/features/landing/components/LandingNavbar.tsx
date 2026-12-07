import { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useLandingI18n } from '../i18n';
import { useLogout, useMe } from '@/features/auth/api/auth';
import { UserAvatar } from '@/components/layout/UserAvatar';

export function LandingNavbar() {
  const { t, lang, setLang } = useLandingI18n();
  const { pathname } = useLocation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const user = useMe().data;
  const logout = useLogout();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSettled: () => navigate('/', { replace: true }),
    });
  };

  const isOverDarkHero =
    (pathname === '/catalog' || pathname === '/about') && !isScrolled;

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinkClass = (path: string) =>
    `rounded-full px-4 py-2 text-sm font-medium transition-colors ${
      isOverDarkHero
        ? pathname === path
          ? 'text-white'
          : 'text-white/70 hover:text-white'
        : pathname === path
          ? 'text-ink-1'
          : 'text-ink-2 hover:text-ink-1'
    }`;

  const mobileLinkClass = (path: string) =>
    `flex min-h-[44px] items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
      pathname === path
        ? 'bg-paper-2 text-ink-1'
        : 'text-ink-2 hover-fine:hover:bg-paper-2 hover-fine:hover:text-ink-1'
    }`;

  return (
    <header className="sticky top-0 z-30 pt-[max(0.75rem,env(safe-area-inset-top))] ps-[max(1rem,env(safe-area-inset-left))] pe-[max(1rem,env(safe-area-inset-right))]">
      <div
        className={`relative mx-auto flex items-center gap-2 sm:gap-4 rounded-full transition-all duration-300 ease-out ${
          isScrolled
            ? 'border-line/60 max-w-[1060px] border bg-white/80 px-3 py-1.5 sm:px-4 sm:py-2 shadow-[0_12px_34px_-14px_rgba(12,181,178,0.45)] backdrop-blur-xl'
            : 'max-w-[1560px] border border-transparent px-1.5 py-1 sm:px-2'
        }`}
      >
        <div className="flex flex-1 justify-start">
          <Link to="/" aria-label={t('common:brand')} className="shrink-0">
            <span
              className={`inline-flex items-center gap-2 text-lg font-bold tracking-tight transition-colors duration-300 ${
                isOverDarkHero ? 'text-white' : 'text-[#0055dd]'
              }`}
            >
              <span aria-hidden className="text-xl text-[#0cb5b2]">✦</span>
              SoftSkill AI
            </span>
          </Link>
        </div>

        <nav
          aria-label="Primary"
          className={`hidden items-center gap-1 rounded-full border transition-all duration-300 md:flex ${
            isScrolled
              ? 'border-transparent'
              : isOverDarkHero
                ? 'border-white/20 bg-white/10 px-2 py-1'
                : 'border-ink-1/15 bg-white/40 px-2 py-1'
          }`}
        >
          <Link to="/" className={navLinkClass('/')}>
            {t('common:nav.home')}
          </Link>

          <Link to="/catalog" className={navLinkClass('/catalog')}>
            {t('common:nav.courses')}
          </Link>

          <Link to="/achievements" className={navLinkClass('/achievements')}>
            {t('common:nav.achievements')}
          </Link>

          <Link to="/community" className={navLinkClass('/community')}>
            {t('common:nav.community')}
          </Link>

          <Link to="/about" className={navLinkClass('/about')}>
            {t('common:nav.about')}
          </Link>

        </nav>

        <div className="flex flex-1 items-center justify-end gap-1.5 sm:gap-3">
          <div className="flex items-center gap-0.5 text-sm font-medium">
            <button
              type="button"
              onClick={() => setLang('en')}
              aria-label="English"
              className={`inline-flex min-h-[44px] min-w-[34px] items-center justify-center rounded-lg px-1 transition-colors ${
                isOverDarkHero
                  ? lang === 'en'
                    ? 'text-white font-bold'
                    : 'text-white/60 hover-fine:hover:text-white'
                  : lang === 'en'
                    ? 'text-ink-1 font-bold'
                    : 'text-ink-3 hover-fine:hover:text-ink-1'
              }`}
            >
              EN
            </button>
            <span aria-hidden="true" className={isOverDarkHero ? 'text-white/50' : 'text-ink-3'}>/</span>
            <button
              type="button"
              onClick={() => setLang('vi')}
              aria-label="Tiếng Việt"
              className={`inline-flex min-h-[44px] min-w-[34px] items-center justify-center rounded-lg px-1 transition-colors ${
                isOverDarkHero
                  ? lang === 'vi'
                    ? 'text-white font-bold'
                    : 'text-white/60 hover-fine:hover:text-white'
                  : lang === 'vi'
                    ? 'text-ink-1 font-bold'
                    : 'text-ink-3 hover-fine:hover:text-ink-1'
              }`}
            >
              VI
            </button>
          </div>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                to="/profile"
                aria-label="Cá nhân"
                title="Cá nhân"
                className="inline-flex size-11 shrink-0 items-center justify-center rounded-full p-1 text-white"
              >
                <UserAvatar
                  avatarUrl={user.avatar_url}
                  name={user.name}
                  size="h-8 w-8"
                  color="bg-white/20 text-white"
                />
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={logout.isPending}
                className="border-primary text-primary hover-fine:hover:bg-primary hover-fine:hover:text-white hidden min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition-colors disabled:opacity-60 sm:inline-flex forced-colors:border-[ButtonText]"
              >
                {logout.isPending ? 'Đang đăng xuất…' : 'Đăng xuất'}
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="hidden min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-transparent bg-[#0055dd] px-4 py-2 text-sm font-medium text-white transition-colors hover-fine:hover:bg-[#0046b8] active:scale-[0.98] min-[420px]:inline-flex forced-colors:border-[ButtonText]"
            >
              <span>Đăng nhập</span>
              <span aria-hidden="true" className="rtl:rotate-180">→</span>
            </Link>
          )}

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((v) => !v)}
            aria-expanded={isMobileMenuOpen}
            aria-label={t('common:nav.menu')}
            className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full p-2 transition-colors md:hidden ${
              isOverDarkHero ? 'text-white' : 'text-ink-1'
            }`}
          >
            <svg
              viewBox="0 0 20 16"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.8}
              className="h-5 w-5"
            >
              {isMobileMenuOpen ? (
                <path d="M1 1L19 15M19 1L1 15" strokeLinecap="round" />
              ) : (
                <path d="M1 2H19M1 8H19M1 14H19" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>

        {isMobileMenuOpen && (
          <div className="border-line/60 absolute inset-x-0 top-full mt-2 max-h-[calc(100svh-5.5rem)] overflow-y-auto overscroll-contain rounded-3xl border bg-white p-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-lg md:hidden">
            <nav aria-label="Mobile primary" className="flex flex-col gap-0.5">
              <Link
                to="/"
                onClick={() => setIsMobileMenuOpen(false)}
                className={mobileLinkClass('/')}
              >
                {t('common:nav.home')}
              </Link>
              <Link
                to="/catalog"
                onClick={() => setIsMobileMenuOpen(false)}
                className={mobileLinkClass('/catalog')}
              >
                {t('common:nav.courses')}
              </Link>
              <Link
                to="/achievements"
                onClick={() => setIsMobileMenuOpen(false)}
                className={mobileLinkClass('/achievements')}
              >
                {t('common:nav.achievements')}
              </Link>
              <Link
                to="/community"
                onClick={() => setIsMobileMenuOpen(false)}
                className={mobileLinkClass('/community')}
              >
                {t('common:nav.community')}
              </Link>
              <Link
                to="/about"
                onClick={() => setIsMobileMenuOpen(false)}
                className={mobileLinkClass('/about')}
              >
                {t('common:nav.about')}
              </Link>
              {user ? (
                <>
                  <Link
                    to="/profile"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="mt-1 block rounded-xl bg-[#0055dd] px-4 py-2.5 text-center text-sm font-medium text-white transition-colors hover:bg-[#0055dd]"
                  >
                    Cá nhân ({user.name?.split(' ').pop()})
                  </Link>
                  <button
                    type="button"
                    onClick={() => { setIsMobileMenuOpen(false); handleLogout(); }}
                    disabled={logout.isPending}
                    className="border-primary text-primary hover:bg-primary mt-1 block w-full rounded-xl border px-4 py-2.5 text-center text-sm font-medium transition-colors hover:text-white disabled:opacity-60"
                  >
                    Đăng xuất
                  </button>
                </>
              ) : (
                <Link
                  to="/auth"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="mt-1 block rounded-xl bg-[#0055dd] px-4 py-2.5 text-center text-sm font-medium text-white transition-colors hover:bg-[#0055dd]"
                >
                  Đăng nhập / Đăng ký
                </Link>
              )}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
