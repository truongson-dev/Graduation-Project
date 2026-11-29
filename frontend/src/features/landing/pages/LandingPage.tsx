import { useEffect } from 'react';
import { I18nProvider } from '../i18n';
import { LandingNavbar } from '../components/LandingNavbar';
import { LandingHero } from '../components/LandingHero';
import { LandingShowcase } from '../components/LandingShowcase';
import { LandingCoursesGrid } from '../components/LandingCoursesGrid';
import { LandingInstructors } from '../components/LandingInstructors';
import { LandingOutcomes } from '../components/LandingOutcomes';
import { LandingTestimonials } from '../components/LandingTestimonials';
import { LandingFaq } from '../components/LandingFaq';
import { LandingContactForm } from '../components/LandingContactForm';
import { LandingFooter } from '../components/LandingFooter';
import { ScrollToTopButton } from '../components/ScrollToTopButton';

export function LandingPage() {
  useEffect(() => {
    document.title = 'SoftSkill AI — Rèn luyện kỹ năng mềm';
  }, []);

  return (
    <I18nProvider>
      <div className="bg-paper text-ink-2 flex min-h-screen flex-col font-sans antialiased selection:bg-[#0cb5b2]/20 selection:text-black">
        {/* Sticky floating pill navbar */}
        <LandingNavbar />

        {/* Main Content Sections */}
        <main className="flex-1">
          <LandingHero />
          <LandingShowcase />
          <LandingCoursesGrid />
          <LandingInstructors />
          <LandingOutcomes />
          <LandingTestimonials />
          <LandingFaq />
          <LandingContactForm />
        </main>

        {/* Global Footer */}
        <LandingFooter />

        {/* Scroll To Top Action */}
        <ScrollToTopButton />
      </div>
    </I18nProvider>
  );
}

export default LandingPage;
