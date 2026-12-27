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
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Scroll to top"
      className={`fixed end-4 z-50 flex h-11 w-11 items-center justify-center rounded-full border border-transparent bg-primary text-primary-foreground shadow-lg transition-[bottom,background-color,transform] duration-300 hover-fine:hover:bg-primary-2 active:scale-95 sm:end-8 ${bottomClassName === 'bottom-5' ? 'bottom-[max(1.25rem,env(safe-area-inset-bottom))]' : bottomClassName} forced-colors:border-[ButtonText]`}
    >
      ↑
    </button>
  );
}
