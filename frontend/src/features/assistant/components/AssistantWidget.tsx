import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router';
import { X } from 'lucide-react';
import { useMe } from '@/features/auth/api/auth';
import { AssistantPanel } from './AssistantPanel';
import { AssistantOrb } from './AssistantOrb';

function isHiddenRoute(pathname: string): boolean {
  return (
    pathname.startsWith('/practice/live') ||
    pathname === '/practice/setup/debate' ||
    pathname.startsWith('/admin')
  );
}

function greetingStorageKey(userId: string | number): string {
  return `softskill_assistant_greeting_dismissed_${userId}`;
}

export function AssistantWidget() {
  const location = useLocation();
  const navigate = useNavigate();
  const me = useMe();
  const user = me.data;

  const [open, setOpen] = useState(false);
  const [showGreeting, setShowGreeting] = useState(false);
  const fabRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  const hidden = isHiddenRoute(location.pathname);
  const userId = user?.id;

  useEffect(() => {
    if (location.pathname !== '') {
      setOpen(false);
    }
  }, [location.pathname]);

  useEffect(() => {
    if (userId === undefined) {
      setShowGreeting(false);
      return;
    }

    try {
      setShowGreeting(window.localStorage.getItem(greetingStorageKey(userId)) !== '1');
    } catch {
      setShowGreeting(false);
    }
  }, [userId]);

  useEffect(() => {
    if (wasOpenRef.current && !open) {
      fabRef.current?.focus();
    }
    wasOpenRef.current = open;
  }, [open]);

  const dismissGreeting = useCallback(() => {
    setShowGreeting(false);

    if (userId === undefined) return;

    try {
      window.localStorage.setItem(greetingStorageKey(userId), '1');
    } catch {
      // Ignore storage errors.
    }
  }, [userId]);

  const openAssistant = useCallback(() => {
    dismissGreeting();
    setOpen(true);
  }, [dismissGreeting]);

  const closeAssistant = useCallback(() => {
    setOpen(false);
  }, []);

  const handleNavigate = useCallback(
    (url: string) => {
      if (!url.startsWith('/') || url.startsWith('//')) {
        return;
      }

      setOpen(false);
      navigate(url);
    },
    [navigate],
  );

  if (hidden || userId === undefined) {
    return null;
  }

  return createPortal(
    <>
      {open ? (
        <AssistantPanel userId={userId} onClose={closeAssistant} onNavigate={handleNavigate} />
      ) : null}

      <div
        className={`group fixed right-4 bottom-[calc(84px+env(safe-area-inset-bottom))] z-50 md:right-6 lg:bottom-6 ${open ? 'hidden' : 'block'}`}
      >
        <button
          ref={fabRef}
          type="button"
          onClick={openAssistant}
          aria-label="Mở trợ lý AI"
          data-student-guide="assistant"
          aria-haspopup="dialog"
          aria-expanded={open}
          title="Hỗ trợ học tập"
          className="assistant-orb-launcher grid size-14 cursor-pointer place-items-center rounded-full transition-transform duration-200 ease-out hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-brand-600 active:scale-95 motion-reduce:transform-none motion-reduce:transition-none"
        >
          <AssistantOrb />
        </button>

        {!open && showGreeting ? (
          <div className="absolute right-0 bottom-full hidden w-64 pb-2 lg:group-hover:block lg:group-focus-within:block">
            <div className="flex items-start gap-2 rounded-xl border border-border bg-card px-3 py-2.5 shadow-md">
              <button
                type="button"
                onClick={openAssistant}
                className="flex-1 cursor-pointer rounded-md text-left text-sm leading-snug text-foreground hover:text-brand-600 focus-visible:outline-2 focus-visible:outline-ring"
              >
                Cần hỗ trợ bài học hoặc xem kết quả thuyết trình?
              </button>
              <button
                type="button"
                onClick={dismissGreeting}
                aria-label="Ẩn lời chào"
                className="flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </>,
    document.body,
  );
}
