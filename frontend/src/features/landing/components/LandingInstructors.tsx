import { useLandingI18n } from '../i18n';

const MEMBERS = [
  {
    image: '/team/member-1.png',
    name: 'Nguyễn Đức Định',
    role: 'Frontend Developer',
    portrait: 'h-[128%] -bottom-[25%] -translate-x-1/2',
  },
  {
    image: '/team/member-2.png',
    name: 'Trương Thanh Sơn',
    role: 'Fullstack Leader',
    portrait: 'h-[151%] -bottom-[35%] -translate-x-[53.5%]',
  },
  {
    image: '/team/member-3.png',
    name: 'Y Thu Trang',
    role: 'Tester',
    portrait: 'h-[128%] -bottom-[25%] -translate-x-[48%]',
  },
  {
    image: '/team/vo-hoang-nam.png',
    name: 'Võ Hoàng Nam',
    role: 'Backend Developer',
    collegeOnly: true,
    portrait: 'h-[105%] bottom-0 -translate-x-1/2',
  },
];

export function LandingInstructors() {
  const { t, lang } = useLandingI18n();
  const bio = lang === 'vi'
    ? 'Trường Cao đẳng Đà Nẵng & tổ chức Passerelles Numériques Việt Nam.'
    : 'Da Nang College & Passerelles Numériques Vietnam.';

  return (
    <section
      id="instructors"
      aria-labelledby="instructors-heading"
      className="scroll-mt-24 bg-white px-5 py-12 sm:px-8 lg:px-12 lg:py-16"
    >
      <div className="mx-auto max-w-[1200px]">
        <h2 id="instructors-heading" className="font-display mx-auto max-w-3xl text-balance text-center text-[clamp(2rem,calc(1.2rem+4vw),3.75rem)] font-medium leading-tight tracking-tight text-ink-1">
          {t('home:instructors.headingPart1')} {t('home:instructors.headingPart2')}
        </h2>

        <div className="mx-auto mt-8 grid max-w-[340px] grid-cols-1 gap-5 min-[480px]:max-w-[720px] min-[480px]:grid-cols-2 lg:mt-10 lg:max-w-none lg:grid-cols-4">
          {MEMBERS.map((member) => (
            <article key={member.name} className="relative isolate flex min-w-0 flex-col [filter:drop-shadow(0_8px_14px_rgba(7,82,79,0.12))]">
              <div className="relative aspect-[10/9] w-full">
                <div aria-hidden="true" className="absolute inset-x-0 bottom-0 top-[53%] bg-white" />
                <div aria-hidden="true" className="absolute bottom-0 left-1/2 right-0 top-[39%] rounded-tr-2xl bg-white" />
                <div className="absolute inset-y-0 left-0 w-[91%] overflow-hidden rounded-tl-[52%] rounded-br-[52%] bg-gradient-to-br from-aqua-50 via-aqua-200 to-brand-300">
                  <div className="absolute inset-y-0 left-[7%] right-0 overflow-hidden rounded-tl-[52%] rounded-br-[52%] bg-gradient-to-br from-aqua-100 via-brand-300 to-aqua-300">
                    <img
                      src={member.image}
                      alt={member.name}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className={`absolute left-1/2 w-auto max-w-none object-contain ${member.portrait}`}
                    />
                  </div>
                </div>
              </div>
              <div className="flex flex-1 flex-col rounded-br-2xl bg-white px-4 pb-4 pt-3.5 text-ink-1">
                <h3 className="font-display text-lg font-semibold leading-tight tracking-tight text-brand-700 xl:text-xl">
                  {member.name}
                </h3>
                <p className="mt-1 text-sm font-medium text-brand-600">{member.role}</p>
                <p className="mt-2 text-[13px] leading-snug text-ink-2">
                  {member.collegeOnly ? (lang === 'vi' ? 'Trường Cao đẳng Đà Nẵng.' : 'Da Nang College.') : bio}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
