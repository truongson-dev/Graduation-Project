import { useLandingI18n } from '../i18n';
import { LandingStudentsStat } from './LandingStudentsStat';

export function LandingOutcomes() {
  const { t } = useLandingI18n();

  return (
    <section id="outcomes" className="flex flex-col">
      {/* Top Blue Section */}
      <div className="relative bg-[#3760a8] bg-[url('/figma/program-outcomes-bg.jpg')] bg-[length:600px_600px] px-6 py-24 text-center text-white sm:px-10 lg:px-20">
        <div className="mx-auto flex max-w-[900px] flex-col items-center">
          {/* Pill */}
          <div className="font-display mb-8 inline-flex items-center bg-white/20 px-4 py-1.5 text-[11px] font-medium tracking-wider text-white uppercase">
            {t('home:programOutcomes.pill')}
          </div>

          {/* Heading */}
          <div className="font-display mb-12 flex items-center justify-center gap-8 text-lg font-medium text-white sm:text-xl">
            <span>{t('home:programOutcomes.headingPart1')}</span>
            {/* Teal Star Image */}
            <img src="/star-teal.png" alt="Star" className="h-5 w-5 object-contain" />
            <span>{t('home:programOutcomes.headingPart2')}</span>
          </div>

          {/* Main Text */}
          <h2 className="font-display max-w-[580px] text-2xl leading-snug font-medium text-white sm:text-3xl sm:leading-tight lg:text-[32px] lg:leading-[1.25]">
            {t('home:programOutcomes.mainText')}
          </h2>

          {/* Down Arrows */}
          <div className="mt-20 flex flex-col items-center">
            <img src="/arrows-down.png" alt="Arrows Down" className="h-6 w-6 object-contain" />
          </div>
        </div>
      </div>

      {/* Bottom Light Section */}
      <div className="relative overflow-hidden bg-gradient-to-b from-[#e6fbfb] to-white px-6 py-24 sm:px-10 lg:px-20">
        <div className="relative z-10 mx-auto flex max-w-[900px] flex-col gap-8">
          {/* Decorative Stars */}
          <div className="absolute top-1/4 right-0 -mr-16 lg:-mr-32">
            <img
              src="/star-blue-small.png"
              alt="Star"
              className="h-[56px] w-[56px] object-contain opacity-80"
            />
          </div>
          <div className="absolute top-[34%] left-0 -ml-16 lg:-ml-32">
            <img
              src="/star-blue-large.png"
              alt="Star"
              className="h-[74px] w-[74px] object-contain opacity-80"
            />
          </div>

          {/* Card 1: Students */}
          <div
            className="mr-auto flex w-full max-w-[600px] flex-col rounded-xl px-6 py-6 transition-transform hover:-translate-y-1 sm:flex-row sm:items-center sm:gap-12"
            style={{
              background:
                'linear-gradient(180deg, rgba(12, 181, 178, 0.2) 0%, rgba(215, 253, 255, 0.2) 100%)',
              boxShadow: '0px 0px 60px 0px rgba(255, 255, 255, 1)',
              backdropFilter: 'blur(16.64px)',
            }}
          >
            <h3 className="font-display mb-4 text-xl font-bold text-gray-900 sm:mb-0 sm:w-[45%]">
              {t('home:programOutcomes.cards.students.title')}
            </h3>
            <p className="text-[15px] leading-relaxed font-medium text-gray-600 sm:w-[55%]">
              {t('home:programOutcomes.cards.students.desc')}
            </p>
          </div>

          {/* Card 2: Professionals */}
          <div
            className="mx-auto flex w-full max-w-[600px] flex-col rounded-xl px-6 py-6 transition-transform hover:-translate-y-1 sm:flex-row sm:items-center sm:gap-12"
            style={{
              background:
                'linear-gradient(180deg, rgba(0, 72, 188, 0.2) 0%, rgba(227, 225, 255, 0.2) 100%)',
              boxShadow: '0px 0px 60px 0px rgba(255, 255, 255, 1)',
              backdropFilter: 'blur(16.64px)',
            }}
          >
            <h3 className="font-display mb-4 text-xl font-bold text-gray-900 sm:mb-0 sm:w-[45%]">
              {t('home:programOutcomes.cards.professionals.title')}
            </h3>
            <p className="text-[15px] leading-relaxed font-medium text-gray-600 sm:w-[55%]">
              {t('home:programOutcomes.cards.professionals.desc')}
            </p>
          </div>

          {/* Card 3: CFOs - CEOs */}
          <div
            className="ml-auto flex w-full max-w-[600px] flex-col rounded-xl px-6 py-6 transition-transform hover:-translate-y-1 sm:flex-row sm:items-center sm:gap-12"
            style={{
              background:
                'linear-gradient(180deg, rgba(255, 223, 53, 0.2) 0%, rgba(255, 255, 255, 0.2) 100%)',
              boxShadow: '0px 0px 60px 0px rgba(255, 255, 255, 1)',
              backdropFilter: 'blur(16.64px)',
            }}
          >
            <h3 className="font-display mb-4 text-xl font-bold text-gray-900 sm:mb-0 sm:w-[45%]">
              {t('home:programOutcomes.cards.cfos.title')}
            </h3>
            <p className="text-[15px] leading-relaxed font-medium text-gray-700 sm:w-[55%]">
              {t('home:programOutcomes.cards.cfos.desc')}
            </p>
          </div>

          <LandingStudentsStat />
        </div>
      </div>
    </section>
  );
}
