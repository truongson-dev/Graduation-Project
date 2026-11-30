import { useEffect } from 'react';
import { I18nProvider, useLandingI18n } from '../i18n';
import { LandingNavbar } from '../components/LandingNavbar';
import { LandingFooter } from '../components/LandingFooter';
import { ScrollToTopButton } from '../components/ScrollToTopButton';
import { LandingFaq } from '../components/LandingFaq';
import { LandingContactForm } from '../components/LandingContactForm';
import { AboutHero } from '../components/about/AboutHero';
import { AboutIntro } from '../components/about/AboutIntro';
import { AboutWhy } from '../components/about/AboutWhy';
import { AboutVisionMission } from '../components/about/AboutVisionMission';
import { AboutMarquee } from '../components/about/AboutMarquee';
import { AboutWhatWeDo } from '../components/about/AboutWhatWeDo';
import { AboutWhoJoin } from '../components/about/AboutWhoJoin';
import { AboutSetsApart } from '../components/about/AboutSetsApart';
import { AboutGain } from '../components/about/AboutGain';
import { AboutRoadmap } from '../components/about/AboutRoadmap';
import { AboutPrinciples } from '../components/about/AboutPrinciples';
import { AboutClosing } from '../components/about/AboutClosing';
import { AboutTeam } from '../components/about/AboutTeam';

function AboutContent() {
  const { t } = useLandingI18n();
  return (
    <main className="flex-1">
      <AboutHero />
      <AboutIntro />
      <AboutTeam />
      <AboutWhy />
      <AboutVisionMission />
      <AboutMarquee />
      <AboutWhatWeDo />
      <AboutWhoJoin />
      <AboutSetsApart />
      <AboutGain />
      <AboutRoadmap />
      <AboutPrinciples />
      <AboutClosing />
      <LandingFaq items={t('about.faq.items')} intro={t('about.faq.intro')} />
      <LandingContactForm />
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
      <div className="bg-paper text-ink-2 flex min-h-screen flex-col font-sans antialiased selection:bg-[#0cb5b2]/20 selection:text-black">
        <LandingNavbar />
        <AboutContent />
        <LandingFooter />
        <ScrollToTopButton />
      </div>
    </I18nProvider>
  );
}

export default AboutPage;
