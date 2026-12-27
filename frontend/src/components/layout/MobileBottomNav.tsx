import { GoldTrophyIcon } from './AppIcon';
import { Link, useLocation } from 'react-router';
import { Home, BookOpen, Mic, MessageSquare } from 'lucide-react';
import { useIsMobile } from '@/hooks/use-mobile';

interface MobileBottomNavProps {
  active?: string;
}

const navTabs = [
  { label: 'Trang chủ', to: '/home', icon: Home },
  { label: 'Khóa học', to: '/courses', icon: BookOpen },
  { label: 'Luyện AI', to: '/practice/setup', icon: Mic },
  { label: 'Cộng đồng', to: '/community', icon: MessageSquare },
];

export function MobileBottomNav({ active }: MobileBottomNavProps) {
  const isMobile = useIsMobile(1024);
  const location = useLocation();
  const currentPath = active || location.pathname;
  const activePath =
    currentPath === '/practice/review' || currentPath.startsWith('/practice/review/')
      ? '/practice/setup'
      : currentPath;

  if (!isMobile) {
    return null;
  }

  const isCurrent = (path: string) => activePath === path || activePath.startsWith(`${path}/`);
  const activeIndex = navTabs.findIndex((tab) => isCurrent(tab.to));
  const achievementsActive = isCurrent('/achievements');
  const selectionIndex = achievementsActive ? navTabs.length - 1 : Math.max(activeIndex, 0);

  return (
    <nav
      aria-label="Thanh điều hướng dưới"
      data-testid="mobile-bottom-nav"
      className="mobile-glass-dock pointer-events-none fixed inset-x-0 z-40 lg:hidden"
    >
      <div className="pointer-events-auto mx-auto flex w-[calc(100%-20px)] max-w-[460px] items-center gap-2">
        <div className="mobile-glass-dock-surface relative grid h-[62px] min-w-0 flex-1 grid-cols-4 rounded-full p-[5px]">
          <div
            className="mobile-glass-dock-selection"
            aria-hidden="true"
            style={{
              transform: `translateX(${selectionIndex * 100}%)`,
              opacity: activeIndex === -1 ? 0 : 1,
            }}
          />
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = isCurrent(tab.to);

            return (
              <Link
                key={tab.to}
                to={tab.to}
                aria-label={`Chuyển đến ${tab.label}`}
                data-student-guide={tab.to}
                aria-current={isActive ? 'page' : undefined}
                className={`relative z-10 flex min-h-12 min-w-0 touch-manipulation select-none flex-col items-center justify-center gap-1 rounded-full px-0.5 transition-colors active:scale-95 focus-visible:outline-2 focus-visible:outline-brand-600 motion-reduce:transition-none ${isActive ? 'font-semibold text-brand-700' : 'font-medium text-slate-500 hover:text-brand-700'}`}
              >
                <Icon
                  className="size-[21px] shrink-0"
                  aria-hidden="true"
                  strokeWidth={isActive ? 2.25 : 1.75}
                />
                <span className="max-w-full truncate text-[9px] leading-tight min-[360px]:text-[10px] sm:text-[11px]">
                  {tab.label}
                </span>
              </Link>
            );
          })}
        </div>

        <Link
          to="/achievements"
          aria-label="Chuyển đến Thành tích"
          data-student-guide="/achievements"
          aria-current={achievementsActive ? 'page' : undefined}
          className="mobile-glass-dock-surface mobile-glass-dock-achievements relative flex size-[62px] shrink-0 touch-manipulation select-none items-center justify-center rounded-full transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-brand-600 motion-reduce:transition-none"
        >
          <GoldTrophyIcon className="relative z-10 block size-10" />
        </Link>
      </div>
    </nav>
  );
}
