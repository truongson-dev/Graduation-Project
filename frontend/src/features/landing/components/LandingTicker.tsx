import { useEffect, useRef, useState } from 'react';
import { useLandingI18n } from '../i18n';

const COURSE_NAME = 'Blockchain Transforming Business';
const INITIAL_REGISTRATIONS = 1758;
const APPEAR_DELAY_MS = 3000;
const ROTATE_INTERVAL_MS = 5000;
const TICKER_TOP_VAR = '--ticker-top';

type Registrant = {
  avatar: string;
  name: string;
  role: string;
  isHonorificFemale?: boolean;
};

const REGISTRANTS: Registrant[] = [
  {
    avatar: '👩🏻',
    name: 'Nguyễn Minh Anh',
    role: 'Marketing Manager',
    isHonorificFemale: true,
  },
  { avatar: '👨🏻', name: 'Phạm Đức Minh', role: 'Fintech Consultant' },
  { avatar: '👩🏻', name: 'Lê Khánh Linh', role: 'Banking Professional' },
  { avatar: '👨🏻', name: 'Trần Hoàng Nam', role: 'Founder' },
  { avatar: '👩🏻', name: 'Võ Ngọc Hân', role: 'Business Development Manager' },
  { avatar: '👨🏻', name: 'Đặng Quang Huy', role: 'Investment Analyst' },
  { avatar: '👩🏻', name: 'Phan Mai Chi', role: 'Product Manager' },
  { avatar: '👨🏻', name: 'Nguyễn Thành Đạt', role: 'Technology Consultant' },
  { avatar: '👩🏻', name: 'Trương Mai Anh', role: 'Finance Executive' },
  { avatar: '👨🏻', name: 'Lê Minh Khang', role: 'Entrepreneur' },
];

type Rotation = {
  activeIndex: number;
  leavingIndex: number | null;
  swapCount: number;
};

type Props = {
  bottomClassName?: string;
};

export function LandingTicker({ bottomClassName = 'bottom-3 sm:bottom-5' }: Props) {
  const { t } = useLandingI18n();
  const [{ activeIndex, leavingIndex, swapCount }, setRotation] = useState<Rotation>({
    activeIndex: 0,
    leavingIndex: null,
    swapCount: 0,
  });
  const [isVisible, setIsVisible] = useState(false);
  const cardRef = useRef<HTMLElement>(null);
  const registrationCount = INITIAL_REGISTRATIONS + swapCount;

  useEffect(() => {
    const id = window.setTimeout(() => setIsVisible(true), APPEAR_DELAY_MS);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!isVisible) return;
    const id = window.setInterval(() => {
      setRotation(({ activeIndex: prev, swapCount: prevSwapCount }) => ({
        activeIndex: (prev + 1) % REGISTRANTS.length,
        leavingIndex: prev,
        swapCount: prevSwapCount + 1,
      }));
    }, ROTATE_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [isVisible]);

  useEffect(() => {
    const card = cardRef.current;
    const root = document.documentElement;
    if (!card) return;

    const publish = () => {
      const top = card.offsetHeight + parseFloat(getComputedStyle(card).bottom);
      root.style.setProperty(TICKER_TOP_VAR, `${top}px`);
    };
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(card);
    window.addEventListener('resize', publish);
    card.addEventListener('transitionend', publish);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', publish);
      card.removeEventListener('transitionend', publish);
      root.style.removeProperty(TICKER_TOP_VAR);
    };
  }, [isVisible, bottomClassName]);

  if (!isVisible) return null;

  const renderRow = (index: number, isLeaving: boolean) => {
    const registrant = REGISTRANTS[index];
    const displayName = registrant.isHonorificFemale
      ? `${t('common:registrationTicker.honorificFemale')} ${registrant.name}`
      : registrant.name;

    return (
      <div
        key={`${index}-${isLeaving ? 'out' : 'in'}`}
        aria-hidden={isLeaving}
        onAnimationEnd={
          isLeaving ? () => setRotation((r) => ({ ...r, leavingIndex: null })) : undefined
        }
        className={`flex items-center gap-2.5 [grid-area:1/1] sm:gap-3 ${
          isLeaving
            ? 'motion-safe:animate-ticker-out motion-reduce:hidden'
            : leavingIndex === null
              ? ''
              : 'motion-safe:animate-ticker-in'
        }`}
      >
        <span
          aria-hidden
          className="bg-primary/10 ring-primary/20 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-lg ring-1 sm:h-10 sm:w-10 sm:text-xl"
        >
          {registrant.avatar}
        </span>
        <div className="min-w-0">
          <p className="text-ink-1 truncate text-sm leading-snug font-semibold sm:text-[15px]">
            {displayName}
          </p>
          <p className="text-xs leading-snug sm:text-[13px]">
            <span className="text-ink-2 hidden sm:inline">{registrant.role}</span>
            <span className="text-ink-3 hidden sm:inline"> · </span>
            <span className="text-primary-2 font-medium whitespace-nowrap">
              {t('common:registrationTicker.justNow')}
            </span>
          </p>
        </div>
      </div>
    );
  };

  return (
    <aside
      ref={cardRef}
      aria-label={t('common:registrationTicker.summary', {
        count: registrationCount,
        course: COURSE_NAME,
      })}
      className={`motion-safe:animate-ticker-enter pointer-events-none fixed inset-x-3 z-40 overflow-hidden rounded-2xl bg-gradient-to-br from-white/95 via-white/90 to-[#e6f8f7]/90 shadow-[0_18px_40px_-18px_rgba(12,181,178,0.55)] ring-1 ring-white/70 backdrop-blur-xl transition-[bottom] duration-300 sm:right-auto sm:left-6 sm:w-[380px] sm:rounded-3xl ${bottomClassName}`}
    >
      <div
        aria-hidden
        className="bg-primary/25 pointer-events-none absolute -top-10 -left-10 h-24 w-24 rounded-full blur-2xl sm:h-32 sm:w-32"
      />

      <div className="relative px-3 py-2.5 sm:px-4 sm:py-3">
        <p className="text-ink-2 flex items-start gap-2 text-xs sm:text-[13px]">
          <span className="relative mt-1 flex h-2 w-2 shrink-0 sm:mt-1.5">
            <span className="absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75 motion-safe:animate-ping" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
          </span>
          <span className="min-w-0 text-balance">
            <span
              key={registrationCount}
              className="text-ink-1 motion-safe:animate-ticker-bump inline-block font-semibold tabular-nums"
            >
              {registrationCount}
            </span>{' '}
            {t('common:registrationTicker.summaryPrefix')}{' '}
            <span className="text-primary-2 block truncate font-semibold">{COURSE_NAME}</span>
          </span>
        </p>

        <div className="mt-2 grid overflow-hidden sm:mt-2.5">
          {leavingIndex !== null && renderRow(leavingIndex, true)}
          {renderRow(activeIndex, false)}
        </div>
      </div>

      <div aria-hidden className="bg-primary/10 absolute inset-x-0 bottom-0 h-0.5">
        <div
          key={swapCount}
          className="from-primary to-cyan motion-safe:animate-ticker-progress h-full origin-left bg-gradient-to-r motion-reduce:hidden"
        />
      </div>
    </aside>
  );
}
