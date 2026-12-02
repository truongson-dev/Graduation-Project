export function AboutTeam() {
  return (
    <section className="relative overflow-hidden bg-[#0cb5b2] px-6 py-20 text-white sm:px-10 sm:py-28">
      <div className="pointer-events-none absolute -left-20 top-10 size-72 rounded-full border border-white/15" aria-hidden />
      <div className="pointer-events-none absolute -right-24 bottom-0 size-96 rounded-full border border-white/15" aria-hidden />
      <div className="relative mx-auto max-w-[1200px]">
        <div className="grid items-center gap-10 rounded-[32px] bg-white/10 p-6 backdrop-blur-sm sm:p-10 lg:grid-cols-[280px_minmax(0,1fr)]">
          <div className="mx-auto w-full max-w-[280px] overflow-hidden rounded-[28px] bg-white/90 shadow-[0_20px_45px_-28px_rgba(0,55,70,.55)]">
            <img src="/team/co-phi-van.avif" alt="Nguyễn Phi Vân" className="aspect-[4/5] h-full w-full object-cover" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-white/70">LỜI CẢM ƠN</p>
            <h2 className="font-display mt-4 text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">Cảm ơn nguồn tài liệu từ cô Nguyễn Phi Vân</h2>
            <p className="mt-5 text-lg font-semibold text-white/90">Franchise Expert, Entrepreneur &amp; Angel Investor</p>
            <p className="mt-1 text-sm font-medium text-white/70">Chuyên gia nhượng quyền, Doanh nhân &amp; Nhà đầu tư thiên thần</p>
            <p className="mt-6 max-w-3xl text-base leading-7 text-white/85 sm:text-lg sm:leading-8">Nguyễn Phi Vân là chuyên gia nhượng quyền quốc tế, doanh nhân, nhà đầu tư thiên thần và tác giả với hơn hai thập kỷ kinh nghiệm phát triển thương hiệu, bán lẻ và kinh doanh tại nhiều thị trường.</p>
            <p className="mt-4 max-w-3xl text-base leading-7 text-white/85 sm:text-lg sm:leading-8">Những chia sẻ của cô về năng lực tương lai và tư duy hội nhập là nguồn cảm hứng quý giá để SoftSkill AI xây dựng nội dung học tập thực tế, giúp người trẻ Việt Nam tự tin phát triển và vươn ra thế giới.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
