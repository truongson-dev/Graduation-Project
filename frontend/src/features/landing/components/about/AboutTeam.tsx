const MEMBERS = [
  { name: 'Trương Thành Sơn', role: 'Product Designer & Founder', image: '/team/member-1.png', bio: 'Định hướng trải nghiệm học tập gần gũi và hiệu quả cho người học.' },
  { name: 'Nguyễn Minh Trí', role: 'Learning Experience Lead', image: '/team/member-2.png', bio: 'Biến kỹ năng mềm thành những bài học ngắn, dễ luyện tập mỗi ngày.' },
  { name: 'Lê Thảo Vy', role: 'Content & Community', image: '/team/member-3.png', bio: 'Kết nối nội dung, người học và những tình huống thực tế.' },
];

export function AboutTeam() {
  return (
    <section className="relative overflow-hidden bg-[#0cb5b2] px-6 py-20 text-white sm:px-10 sm:py-28">
      <div className="pointer-events-none absolute -left-20 top-10 size-72 rounded-full border border-white/15" aria-hidden />
      <div className="pointer-events-none absolute -right-24 bottom-0 size-96 rounded-full border border-white/15" aria-hidden />
      <div className="relative mx-auto max-w-[1200px]">
        <div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.22em] text-white/70">SOFTSKILL AI</p><h2 className="font-display mt-4 text-5xl font-semibold leading-none tracking-tight sm:text-7xl">Đội ngũ của chúng tôi</h2><p className="mt-6 text-lg leading-8 text-white/85">Những người cùng tin rằng kỹ năng mềm có thể được luyện tập mỗi ngày, bằng cách đơn giản, thực tế và đầy cảm hứng.</p></div>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {MEMBERS.map((member, index) => <article key={member.name} className={`relative overflow-hidden rounded-[28px] ${index === 1 ? 'bg-white' : 'bg-white/90'} text-[#163762] shadow-[0_20px_45px_-28px_rgba(0,55,70,.55)]`}><div className="flex h-[300px] items-end justify-center bg-gradient-to-b from-[#12c3bd] via-[#9debe7] to-white"><img src={member.image} alt={member.name} className="h-full w-full object-contain object-bottom" /></div><div className="p-5"><p className="text-xs font-bold uppercase tracking-[0.14em] text-[#087f7c]">{member.role}</p><h3 className="mt-2 text-2xl font-semibold">{member.name}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{member.bio}</p></div></article>)}
        </div>
      </div>
    </section>
  );
}
