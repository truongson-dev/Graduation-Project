import { useCallback, useEffect, useRef, useState } from 'react';

type ThanksCard = {
  image: string;
  alt: string;
  name: string;
  text: string;
  imageClassName: string;
};

const THANKS_CARDS: ThanksCard[] = [
  {
    image: '/team/co-phi-van.png',
    alt: 'Cô Nguyễn Phi Vân',
    name: 'Cô Nguyễn Phi Vân',
    text: 'Chúng em xin gửi lời cảm ơn chân thành đến cô vì những chia sẻ sâu sắc, nguồn cảm hứng mạnh mẽ và góc nhìn quý giá về bộ kỹ năng tương lai. Những bài học và câu chuyện của cô đã giúp chúng em hiểu rõ hơn giá trị của tư duy mở và sự tự tin để xây dựng SoftSkill AI.',
    imageClassName: 'object-cover object-top',
  },
  {
    image: '/team/thanks/dnc-faculty.png',
    alt: 'Đội ngũ giảng viên Khoa Công nghệ thông tin DNC',
    name: 'Khoa Công nghệ thông tin DNC',
    text: 'Chúng em xin tri ân quý thầy cô Khoa Công nghệ thông tin đã luôn tận tình giảng dạy, truyền đạt nền tảng kiến thức vững chắc và định hướng nghề nghiệp trong suốt quãng thời gian học tập. Sự đồng hành của thầy cô là điểm tựa quan trọng giúp chúng em hoàn thiện sản phẩm tốt nghiệp này.',
    imageClassName: 'object-cover object-[center_58%]',
  },
  {
    image: '/team/thanks/pnv-graduation.png',
    alt: 'Cộng đồng Passerelles Numériques Việt Nam',
    name: 'Passerelles Numériques',
    text: 'Chúng em biết ơn Passerelles Numériques đã mở ra một môi trường học tập nhân văn, nơi chúng em không chỉ được trau dồi chuyên môn công nghệ mà còn được rèn luyện kỹ năng mềm mỗi ngày. Nhờ những cơ hội và sự nâng đỡ từ cộng đồng PNV, chúng em có thêm bản lĩnh để bước vào hành trình mới.',
    imageClassName: 'object-cover object-center',
  },
  {
    image: '/team/thanks/dang-quy-linh.png',
    alt: 'Cô Đăng Quý Linh',
    name: 'Cô Đăng Quý Linh',
    text: 'Chúng em xin gửi lời cảm ơn sâu sắc đến cô vì sự tận tâm đồng hành, kiên nhẫn lắng nghe và những góp ý chi tiết trong từng giai đoạn thực hiện đồ án tốt nghiệp. Nhờ những định hướng kịp thời và sự tin tưởng của cô, SoftSkill AI đã từng bước hoàn thiện cả về nội dung lẫn trải nghiệm.',
    imageClassName: 'object-cover object-[center_75%]',
  },
  {
    image: '/team/thanks/chien-pnv.png',
    alt: 'Chị Chiến, mentor PNV',
    name: 'Chị Chiến',
    text: 'Chúng em cảm ơn chị đã luôn sẵn sàng lắng nghe, chia sẻ kinh nghiệm thực tế và tiếp thêm động lực cho chúng em mỗi khi gặp khó khăn. Sự nhiệt huyết và những lời khuyên chân thành của chị đã giúp chúng em tự tin hơn và giữ vững tinh thần đến ngày hoàn thành dự án.',
    imageClassName: 'object-cover object-[18%_35%]',
  },
];

const TOTAL_CARDS = THANKS_CARDS.length;

function getCircularOffset(index: number, activeIndex: number): number {
  let offset = index - activeIndex;
  if (offset > TOTAL_CARDS / 2) offset -= TOTAL_CARDS;
  if (offset < -TOTAL_CARDS / 2) offset += TOTAL_CARDS;
  return offset;
}

export function AboutTeam() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const pointerStartXRef = useRef<number | null>(null);
  const didDragRef = useRef(false);
  const wheelCooldownRef = useRef(0);

  const activeCard = THANKS_CARDS[activeIndex];

  const stepIndex = useCallback((delta: number) => {
    setActiveIndex((prev) => (prev + delta + TOTAL_CARDS) % TOTAL_CARDS);
  }, []);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % TOTAL_CARDS);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [isPaused]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerStartXRef.current = e.clientX;
    didDragRef.current = false;
    setIsPaused(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartXRef.current === null) return;
    const deltaX = e.clientX - pointerStartXRef.current;
    if (Math.abs(deltaX) > 6) {
      if (!didDragRef.current) {
        didDragRef.current = true;
        setIsDragging(true);
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.setPointerCapture(e.pointerId);
        }
      }
      setDragOffset(Math.max(-140, Math.min(140, deltaX)));
    }
  };

  const finishDrag = (clientX?: number) => {
    if (pointerStartXRef.current === null) return;
    const deltaX = clientX !== undefined ? clientX - pointerStartXRef.current : dragOffset;
    pointerStartXRef.current = null;
    setIsDragging(false);
    setDragOffset(0);
    setIsPaused(false);

    if (deltaX < -38) {
      stepIndex(1);
    } else if (deltaX > 38) {
      stepIndex(-1);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 18) return;
    const now = Date.now();
    if (now - wheelCooldownRef.current < 360) return;
    wheelCooldownRef.current = now;
    stepIndex(e.deltaX > 0 ? 1 : -1);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepIndex(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepIndex(-1);
    }
  };

  return (
    <section
      className="relative isolate z-0 overflow-hidden bg-gradient-to-b from-aqua-200 to-aqua-300 px-4 py-12 text-brand-950 sm:px-8 sm:py-16"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div
        className="pointer-events-none absolute -left-24 top-10 size-72 rounded-full border border-brand-600/15"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute -right-28 bottom-4 size-96 rounded-full border border-brand-600/15"
        aria-hidden
      />

      <div className="relative mx-auto max-w-[1040px]">
        <div
          key={activeCard.name}
          aria-live="polite"
          className="mx-auto max-w-[60ch] text-center transition-opacity duration-300"
        >
          <h2 className="font-display text-xl leading-tight font-semibold text-brand-950 sm:text-2xl lg:text-[26px]">
            Cảm ơn {activeCard.name}
          </h2>
          <p className="mt-2.5 text-xs leading-relaxed text-brand-800 sm:text-sm">
            {activeCard.text}
          </p>
        </div>

        {/* Overlapping 3D coverflow photo carousel (swipe / drag / click side cards, no arrows) */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="Hình ảnh những người đã đồng hành"
          tabIndex={0}
          onKeyDown={handleKeyDown}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(e) => finishDrag(e.clientX)}
          onPointerCancel={() => finishDrag()}
          onWheel={handleWheel}
          className="relative mx-auto mt-6 flex h-[215px] w-full cursor-grab items-center justify-center touch-pan-y select-none focus:outline-none active:cursor-grabbing sm:mt-7 sm:h-[265px] lg:h-[305px]"
        >
          {THANKS_CARDS.map((card, index) => {
            const offset = getCircularOffset(index, activeIndex);
            const absOffset = Math.abs(offset);
            const isCenter = offset === 0;

            const xFactor = offset === 0 ? 0 : absOffset === 1 ? offset : Math.sign(offset) * 1.76;
            const scale = isCenter ? 1 : absOffset === 1 ? 0.84 : 0.68;
            const zIndex = isCenter ? 30 : absOffset === 1 ? 20 : 10;
            const brightness = isCenter ? 1 : absOffset === 1 ? 0.92 : 0.82;
            const dragShift = dragOffset * (isCenter ? 0.45 : 0.22);

            return (
              <div
                key={card.image}
                onClick={() => {
                  if (!didDragRef.current && offset !== 0) {
                    setActiveIndex(index);
                  }
                }}
                style={
                  {
                    '--x-factor': xFactor,
                    '--drag-shift': `${dragShift}px`,
                    '--card-scale': scale,
                    zIndex,
                    filter: `brightness(${brightness})`,
                    transform:
                      'translateX(calc(var(--x-factor) * var(--step-x) + var(--drag-shift))) scale(var(--card-scale))',
                  } as React.CSSProperties
                }
                className={`absolute h-[210px] w-[170px] overflow-hidden rounded-[18px] bg-white shadow-[0_20px_44px_-12px_rgba(23,53,52,0.45)] transition-[transform,filter,box-shadow] ease-[cubic-bezier(0.22,1,0.36,1)] [--step-x:62px] sm:h-[260px] sm:w-[210px] sm:rounded-[20px] sm:[--step-x:108px] lg:h-[300px] lg:w-[245px] lg:rounded-[22px] lg:[--step-x:138px] ${
                  isDragging ? 'duration-0' : 'duration-500'
                } ${
                  isCenter
                    ? 'ring-2 ring-white/45'
                    : 'cursor-pointer ring-1 ring-white/25 hover:brightness-100'
                }`}
              >
                <img
                  src={card.image}
                  alt={card.alt}
                  draggable={false}
                  className={`h-full w-full select-none ${card.imageClassName}`}
                />
              </div>
            );
          })}
        </div>

        {/* Subtle progress dots to reflect the active slide without arrow buttons */}
        <div className="mt-4 flex items-center justify-center gap-2" aria-label="Chọn thẻ cảm ơn">
          {THANKS_CARDS.map((card, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={card.name}
                type="button"
                aria-label={`Xem lời cảm ơn ${card.name}`}
                aria-current={isActive ? 'true' : undefined}
                onClick={() => setActiveIndex(index)}
                className={`h-2 rounded-full transition-all duration-300 focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:outline-none ${
                  isActive ? 'w-7 bg-brand-600' : 'w-2 bg-brand-600/35 hover:bg-brand-600/70'
                }`}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
