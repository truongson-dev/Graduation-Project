import { useLandingI18n } from '../i18n';

export function LandingInstructors() {
  const { t } = useLandingI18n();

  const members = [
    {
      image: '/team/member-1.png',
      name: 'Nguyễn Đức Định',
      role: 'Frontend Developer',
      bio: 'Trường Cao đẳng Đà Nẵng & tổ chức Passerelles Numériques Việt Nam.',
    },
    {
      image: '/team/member-2.png',
      name: 'Trương Thanh Sơn',
      role: 'Fullstack Leader',
      bio: 'Trường Cao đẳng Đà Nẵng & tổ chức Passerelles Numériques Việt Nam.',
    },
    {
      image: '/team/member-3.png',
      name: 'Y Thu Trang',
      role: 'Tester',
      bio: 'Trường Cao đẳng Đà Nẵng & tổ chức Passerelles Numériques Việt Nam.',
    },
    {
      image: '/team/vo-hoang-nam.png',
      name: 'Võ Hoàng Nam',
      role: 'Backend Developer',
      bio: 'Trường Cao đẳng Đà Nẵng & tổ chức Passerelles Numériques Việt Nam.',
    },
  ];

  return (
    <section id="instructors" className="relative overflow-hidden bg-[#1447e6] px-6 py-20 text-white sm:px-10 lg:px-20 lg:py-24">
      <div className="pointer-events-none absolute -left-24 top-20 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-[#0b2a80]/35 blur-3xl" />
      <div className="relative mx-auto max-w-[1200px]">
        <div className="mb-12 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display max-w-3xl text-4xl leading-[0.95] font-black tracking-tight uppercase sm:text-5xl md:text-6xl">
              {t('home:instructors.headingPart1')} {t('home:instructors.headingPart2')}
            </h2>
          </div>
        </div>

        <div className="grid items-stretch gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {members.map((member, index) => (
            <article
              key={member.name}
              className="relative flex h-full flex-col overflow-hidden rounded-[1.5rem] border border-white/55 bg-white p-2.5 text-[#0b1f52] shadow-[0_18px_45px_rgba(8,24,64,0.22)]"
            >
              <div className="relative flex aspect-[4/4.7] items-end justify-center overflow-hidden rounded-[1.15rem] bg-gradient-to-b from-[#78a0ff] via-[#dbe5ff] to-white">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_15%,rgba(255,255,255,.8),transparent_45%)]" />
                <img src={member.image} alt={member.name} className="relative h-[96%] w-full object-contain object-bottom" />
              </div>
              <div className="flex flex-1 flex-col px-2.5 pb-3.5 pt-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-[#1447e6]">0{index + 1}</p>
                <h3 className="font-display text-xl font-bold tracking-tight">{member.name}</h3>
                <p className="mt-1 text-sm font-semibold text-[#1447e6]">{member.role}</p>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{member.bio}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
