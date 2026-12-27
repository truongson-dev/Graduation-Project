import { useEffect } from 'react';
import { I18nProvider, useLandingI18n } from '../i18n';
import { LandingNavbar } from '../components/LandingNavbar';
import { LandingFooter } from '../components/LandingFooter';
import { ScrollToTopButton } from '../components/ScrollToTopButton';
import { LandingFaq, type FaqItem } from '../components/LandingFaq';
import { AboutHero } from '../components/about/AboutHero';
import { AboutIntro } from '../components/about/AboutIntro';
import { AboutWhy } from '../components/about/AboutWhy';
import { AboutMarquee } from '../components/about/AboutMarquee';
import { AboutWhatWeDo } from '../components/about/AboutWhatWeDo';
import { AboutSetsApart } from '../components/about/AboutSetsApart';
import { AboutTeam } from '../components/about/AboutTeam';

function AboutContent() {
  const { t, tList } = useLandingI18n();
  return (
    <main className="flex-1">
      <AboutHero />
      <AboutIntro />
      <AboutTeam />
      <AboutWhy />
      <AboutMarquee />
      <AboutWhatWeDo />
      <AboutSetsApart />
      <LandingFaq items={tList<FaqItem>('about.faq.items')} intro={t('about.faq.intro')} />
    </main>
  );
}

export function AboutPage() {
  useEffect(() => {
    document.title = 'Giới thiệu — SoftSkill AI';
    window.scrollTo(0, 0);
  }, []);

  return (
    <I18nProvider>
      <div className="bg-paper text-ink-2 flex min-h-screen flex-col font-sans antialiased selection:bg-brand-600/20 selection:text-black">
        <LandingNavbar />
        <AboutContent />
        <LandingFooter />
        <ScrollToTopButton />
      </div>
    </I18nProvider>
  );
}

export default AboutPage;
