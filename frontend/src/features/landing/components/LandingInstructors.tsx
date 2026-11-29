import { useLandingI18n } from '../i18n';

export function LandingInstructors() {
  const { t } = useLandingI18n();

  return (
    <section id="instructors" className="relative overflow-hidden bg-white px-6 py-24 sm:px-10 lg:px-20">
      <div className="relative mx-auto max-w-[1200px]">
        {/* Header */}
        <div className="mb-16 text-center">
          <h2 className="font-display text-4xl leading-none font-black tracking-tight uppercase sm:text-5xl md:text-6xl">
            <span className="text-[#0cb5b2]">{t('home:instructors.headingPart1')}</span>{' '}
            <span className="text-[#0055dd]">{t('home:instructors.headingPart2')}</span>
          </h2>
          <p className="mt-4 text-lg font-medium text-gray-800">{t('home:instructors.subheading')}</p>
        </div>

        {/* Card */}
        <div className="flex justify-center px-2 pb-8 sm:pb-0">
          <div className="group/card relative flex w-[280px] cursor-pointer flex-col transition-transform hover:-translate-y-2">
            {/* Image Container */}
            <div className="relative w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#69d2d0] via-[#168ee5] to-[#1454c7] p-2 shadow-[0_14px_32px_rgba(0,86,210,0.2)]">
              <img
                src="/team-truong-thanh-son.jpg"
                alt={t('home:instructors.items.alfred.name')}
                className="aspect-[4/5] h-full w-full rounded-lg object-cover object-[center_22%] mix-blend-multiply"
              />
            </div>

            {/* Text Content */}
            <div className="mt-4 flex flex-col px-1">
              <h3 className="font-display text-lg font-bold text-gray-900 transition-colors group-hover/card:text-[#0055dd]">
                {t('home:instructors.items.alfred.name')}
              </h3>
              <p className="font-display mt-1 text-[13px] leading-tight font-semibold text-gray-500">
                {t('home:instructors.items.alfred.role')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
