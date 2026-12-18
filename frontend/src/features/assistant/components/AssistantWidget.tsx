import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router';
import { Sparkles, X } from 'lucide-react';
import { useMe } from '@/features/auth/api/auth';
import { AssistantPanel } from './AssistantPanel';

function isHiddenRoute(pathname: string): boolean {
  return pathname.startsWith('/practice/live') || pathname.startsWith('/admin');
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
  const userName = user?.name;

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
        <AssistantPanel
          userId={userId}
          userName={userName}
          onClose={closeAssistant}
          onNavigate={handleNavigate}
        />
      ) : null}

      {!open && showGreeting ? (
        <div className="fixed right-4 bottom-[calc(150px+env(safe-area-inset-bottom))] z-[55] flex max-w-[230px] items-start gap-2 rounded-2xl rounded-br-md border border-blue-100 bg-white px-3 py-2.5 shadow-xl shadow-slate-900/10 md:right-6 md:bottom-[92px]">
          <button
            type="button"
            onClick={openAssistant}
            className="cursor-pointer text-left text-[11.5px] font-semibold leading-snug text-slate-700 hover:text-blue-800"
          >
            Cần mình giúp gì không? Mình có thể giải thích bài học và xem thống kê thuyết trình cùng bạn.
          </button>
          <button
            type="button"
            onClick={dismissGreeting}
            aria-label="Ẩn lời chào"
            className="mt-0.5 shrink-0 cursor-pointer rounded-md p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="size-3.5" />
          </button>
        </div>
      ) : null}

      <button
        ref={fabRef}
        type="button"
        onClick={openAssistant}
        aria-label="Mở trợ lý AI"
        aria-haspopup="dialog"
        aria-expanded={open}
        title="Hỏi trợ lý AI"
        className={`fixed right-4 bottom-[calc(84px+env(safe-area-inset-bottom))] z-50 size-14 cursor-pointer items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-xl shadow-blue-700/30 transition-all hover:scale-105 hover:from-blue-700 hover:to-blue-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/25 active:scale-95 md:right-6 md:bottom-6 md:size-[60px] ${
          open ? 'hidden' : 'flex'
        }`}
      >
        <Sparkles className="size-6" />
      </button>
    </>,
    document.body,
  );
}
