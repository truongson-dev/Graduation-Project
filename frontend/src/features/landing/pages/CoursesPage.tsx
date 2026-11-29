import { useEffect } from 'react';
import { I18nProvider } from '../i18n';
import { LandingNavbar } from '../components/LandingNavbar';
import { HeroCourses } from '../components/HeroCourses';
import { LandingCoursesGrid } from '../components/LandingCoursesGrid';
import { LandingShowcase } from '../components/LandingShowcase';
import { LandingTestimonials } from '../components/LandingTestimonials';
import { LandingFaq } from '../components/LandingFaq';
import { LandingContactForm } from '../components/LandingContactForm';
import { LandingFooter } from '../components/LandingFooter';
import { ScrollToTopButton } from '../components/ScrollToTopButton';

export function CoursesPage() {
  useEffect(() => {
    document.title = 'Khoá học kỹ năng mềm — SoftSkill AI';
    window.scrollTo(0, 0);
  }, []);

  return (
    <I18nProvider>
      <div className="bg-paper text-ink-2 flex min-h-screen flex-col font-sans antialiased selection:bg-[#0cb5b2]/20 selection:text-black">
        <LandingNavbar />
        <main className="flex-1">
          <HeroCourses />
          <LandingCoursesGrid mode="full" />
          <LandingShowcase variant="principles" />
          <LandingTestimonials />
          <LandingFaq />
          <LandingContactForm />
        </main>
        <LandingFooter />
        <ScrollToTopButton />
      </div>
    </I18nProvider>
  );
}

export default CoursesPage;
