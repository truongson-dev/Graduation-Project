import { useEffect, useState } from 'react';

type Props = {
  bottomClassName?: string;
};

export function ScrollToTopButton({ bottomClassName = 'bottom-5' }: Props) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    function onScroll() {
      setIsVisible(window.scrollY > 300);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!isVisible) return null;

  return (
    <button
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Scroll to top"
      className={`fixed right-[28px] z-50 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white shadow-lg transition-[bottom,background-color] duration-300 hover:bg-primary-2 sm:right-[68px] ${bottomClassName}`}
    >
      ↑
    </button>
  );
}
