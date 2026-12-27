import { Dialog } from '@base-ui/react/dialog';
import { ArrowRight, ChevronLeft } from 'lucide-react';
import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';

const steps = [
  {
    target: '/home',
    title: 'Trang chủ',
    description:
      'Chào mừng bạn đến với SoftSkill AI! Tại đây, bạn xem nhiệm vụ hôm nay, tiến độ học tập và tiếp tục bài học còn dang dở.',
    destination: '/home',
  },
  {
    target: '/courses',
    title: 'Khóa học',
    description:
      'Khám phá các khóa học kỹ năng mềm, đăng ký khóa phù hợp và học theo từng bài trong lộ trình của bạn.',
    destination: '/courses',
  },
  {
    target: '/practice/setup',
    title: 'Luyện tập với AI',
    description:
      'Chọn thuyết trình hoặc phản biện. Bạn có thể tập nói, rèn lập luận và nhận phản hồi sau khi thực hành.',
    destination: '/practice/setup',
  },
  {
    target: '/achievements',
    title: 'Thành tích',
    description:
      'Theo dõi điểm XP, chuỗi ngày học và thứ hạng trong giải đấu của bạn. Hoàn thành nhiệm vụ để tích lũy thành tích.',
    destination: '/achievements',
  },
  {
    target: '/community',
    title: 'Cộng đồng',
    description:
      'Chia sẻ trải nghiệm học tập, thảo luận cùng học viên khác, theo dõi thành viên và lưu những bài viết hữu ích.',
    destination: '/community',
  },
  {
    target: 'assistant',
    title: 'Trợ lý AI',
    description:
      'Nhấn vào biểu tượng trợ lý ở góc màn hình để đặt câu hỏi về kỹ năng, bài học hoặc tìm gợi ý luyện tập.',
  },
  {
    target: 'account',
    title: 'Tài khoản của bạn',
    description:
      'Xem hồ sơ, cập nhật thông tin cá nhân, cài đặt và mở lại hướng dẫn này bất cứ lúc nào từ menu tài khoản.',
    destination: '/profile',
  },
] as const;

const GUIDE_VERSION = 'v1';
const GAP = 16;
const EDGE = 12;
const PANEL_WIDTH = 360;

type Rectangle = { left: number; top: number; width: number; height: number };
type GuideLayout = {
  spotlight: Rectangle | null;
  panel: Rectangle;
};

const StudentGuideContext = createContext<(() => void) | null>(null);

export function useStudentGuide() {
  return useContext(StudentGuideContext);
}

function completedKey(userId: number) {
  return `softskill_student_guide_${GUIDE_VERSION}_${userId}`;
}

function hasCompletedGuide(userId: number) {
  try {
    return localStorage.getItem(completedKey(userId)) === '1';
  } catch {
    return false;
  }
}

function markGuideCompleted(userId: number) {
  try {
    localStorage.setItem(completedKey(userId), '1');
  } catch {
    // The current session still respects dismissal when storage is unavailable.
  }
}

function findVisibleTarget(target: string) {
  const visible = Array.from(
    document.querySelectorAll<HTMLElement>(`[data-student-guide="${target}"]`),
  ).filter((element) => {
    const rect = element.getBoundingClientRect();
    return (
      rect.width > 0 &&
      rect.height > 0 &&
      rect.right > 0 &&
      rect.bottom > 0 &&
      rect.left < window.innerWidth &&
      rect.top < window.innerHeight &&
      getComputedStyle(element).visibility !== 'hidden'
    );
  });

  return (
    (target === 'account' ? visible.find((element) => element.closest('header')) : undefined) ??
    visible[0]
  );
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.max(minimum, Math.min(value, Math.max(minimum, maximum)));
}

function measureLayout(target: HTMLElement | undefined, panelHeight: number): GuideLayout {
  const viewportWidth = document.documentElement.clientWidth;
  const viewportHeight = window.innerHeight;
  const width = Math.min(PANEL_WIDTH, viewportWidth - EDGE * 2);
  const height = Math.min(panelHeight, viewportHeight - EDGE * 2);
  const center = {
    left: (viewportWidth - width) / 2,
    top: (viewportHeight - height) / 2,
    width,
    height,
  };

  if (!target) return { spotlight: null, panel: center };

  const rect = target.getBoundingClientRect();
  const left = Math.max(0, rect.left - 5);
  const top = Math.max(0, rect.top - 5);
  const right = Math.min(viewportWidth, rect.right + 5);
  const bottom = Math.min(viewportHeight, rect.bottom + 5);
  const spotlight = { left, top, width: right - left, height: bottom - top };

  // Prefer a panel alongside desktop navigation, and above the bottom dock on mobile.
  const verticalCenter = clamp(
    top + spotlight.height / 2 - height / 2,
    EDGE,
    viewportHeight - height - EDGE,
  );
  const horizontalCenter = clamp(
    left + spotlight.width / 2 - width / 2,
    EDGE,
    viewportWidth - width - EDGE,
  );
  let panel = center;

  if (viewportWidth >= 768 && right + GAP + width <= viewportWidth - EDGE) {
    panel = { ...center, left: right + GAP, top: verticalCenter };
  } else if (viewportWidth >= 768 && left - GAP - width >= EDGE) {
    panel = { ...center, left: left - GAP - width, top: verticalCenter };
  } else if (top - GAP - height >= EDGE) {
    panel = { ...center, left: horizontalCenter, top: top - GAP - height };
  } else if (bottom + GAP + height <= viewportHeight - EDGE) {
    panel = { ...center, left: horizontalCenter, top: bottom + GAP };
  } else {
    // On a very short screen, retain a reachable, scrollable panel.
    panel = {
      ...center,
      left: horizontalCenter,
      top: clamp(bottom + GAP, EDGE, viewportHeight - height - EDGE),
    };
  }

  return { spotlight, panel };
}

function GuideDialog({
  index,
  onNext,
  onPrevious,
  onDismiss,
}: {
  index: number;
  onNext: () => void;
  onPrevious: () => void;
  onDismiss: () => void;
}) {
  const step = steps[index];
  const last = index === steps.length - 1;
  const location = useLocation();
  const navigate = useNavigate();
  const popupRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const [layout, setLayout] = useState<GuideLayout | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: a route change can replace the active navigation element.
  useLayoutEffect(() => {
    let frame = 0;
    let observedTarget: HTMLElement | undefined;
    const resizeObserver =
      typeof ResizeObserver === 'function' ? new ResizeObserver(scheduleMeasure) : null;

    function measure() {
      const target = findVisibleTarget(step.target);
      if (target !== observedTarget) {
        if (observedTarget) resizeObserver?.unobserve(observedTarget);
        if (target) resizeObserver?.observe(target);
        observedTarget = target;
      }
      const height = popupRef.current?.offsetHeight || 270;
      setLayout(measureLayout(target, height));
    }

    function scheduleMeasure() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    }

    const observer = new MutationObserver(scheduleMeasure);
    observer.observe(document.body, { childList: true, subtree: true });
    if (popupRef.current) resizeObserver?.observe(popupRef.current);
    window.addEventListener('resize', scheduleMeasure);
    window.addEventListener('scroll', scheduleMeasure, true);
    scheduleMeasure();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', scheduleMeasure);
      window.removeEventListener('scroll', scheduleMeasure, true);
    };
  }, [step.target, location.pathname]);

  const destination = 'destination' in step ? step.destination : null;

  return (
    <Dialog.Root open modal disablePointerDismissal onOpenChange={(open) => !open && onDismiss()}>
      <Dialog.Portal>
        <Dialog.Backdrop
          className="fixed inset-0 z-[80]"
          style={{ background: layout?.spotlight ? 'transparent' : 'rgba(15, 23, 42, 0.60)' }}
        />
        {layout?.spotlight && (
          <div
            aria-hidden="true"
            data-guide-spotlight={step.target}
            className="pointer-events-none fixed z-[81] rounded-xl border-2 border-white ring-2 ring-brand-400"
            style={{
              ...layout.spotlight,
              boxShadow: '0 0 0 200vmax rgba(15, 23, 42, 0.60)',
            }}
          />
        )}
        <Dialog.Popup
          ref={popupRef}
          initialFocus={nextRef}
          className={`fixed z-[82] max-h-[calc(100dvh-24px)] overflow-y-auto rounded-2xl bg-white p-5 text-slate-900 shadow-2xl outline-none ${layout ? '' : 'left-1/2 top-1/2 w-[calc(100%-24px)] max-w-[360px] -translate-x-1/2 -translate-y-1/2'}`}
          style={
            layout
              ? {
                  left: layout.panel.left,
                  top: layout.panel.top,
                  width: layout.panel.width,
                }
              : undefined
          }
        >
          <div className="mb-4 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold tabular-nums text-brand-800">
              Hướng dẫn {index + 1}/{steps.length}
            </span>
            <button
              type="button"
              onClick={onDismiss}
              className="min-h-8 rounded-md px-1.5 text-xs font-medium text-slate-600 hover:text-brand-800 focus-visible:outline-2 focus-visible:outline-brand-600"
            >
              Bỏ qua
            </button>
          </div>
          <div
            role="progressbar"
            aria-label="Tiến độ hướng dẫn"
            aria-valuemin={0}
            aria-valuemax={steps.length}
            aria-valuenow={index + 1}
            className="mb-5 h-1.5 overflow-hidden rounded-full bg-brand-100"
          >
            <div
              className="h-full rounded-full bg-primary motion-safe:transition-[width] motion-safe:duration-200"
              style={{ width: `${((index + 1) / steps.length) * 100}%` }}
            />
          </div>
          <div aria-live="polite">
            <Dialog.Title className="font-display text-xl font-semibold tracking-tight text-slate-900">
              {step.title}
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-sm leading-relaxed text-slate-600">
              {step.description}
            </Dialog.Description>
          </div>

          {destination && location.pathname !== destination && (
            <button
              type="button"
              onClick={() => navigate(destination)}
              className="mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-md text-sm font-semibold text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-brand-600"
            >
              Xem trang <ArrowRight aria-hidden="true" className="size-3.5" />
            </button>
          )}

          <div className="mt-5 flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={index === 0}
              onClick={onPrevious}
              className="h-10 gap-1 text-slate-600"
            >
              <ChevronLeft aria-hidden="true" className="size-4" /> Quay lại
            </Button>
            <Button
              ref={nextRef}
              type="button"
              onClick={onNext}
              className="h-10 min-w-28 gap-1.5 rounded-full bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary-2"
            >
              {last ? 'Hoàn tất' : 'Tiếp theo'}
              {!last && <ArrowRight aria-hidden="true" className="size-4" />}
            </Button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function StudentGuideProvider({
  userId,
  children,
}: {
  userId?: number;
  children: ReactNode;
}) {
  const location = useLocation();
  const [index, setIndex] = useState<number | null>(null);
  const checked = useRef(false);

  useEffect(() => {
    // Do not interrupt a debate session entered directly from a saved link.
    if (checked.current || userId === undefined || location.pathname === '/practice/setup/debate')
      return;

    if (hasCompletedGuide(userId)) {
      checked.current = true;
      return;
    }

    function startWhenReady() {
      if (
        checked.current ||
        document.querySelector('#main-content [aria-label="Đang tải trang..."][aria-busy="true"]')
      )
        return;
      checked.current = true;
      observer.disconnect();
      setIndex(0);
    }

    const observer = new MutationObserver(startWhenReady);
    observer.observe(document.body, { childList: true, subtree: true });
    startWhenReady();

    return () => observer.disconnect();
  }, [userId, location.pathname]);

  function openGuide() {
    checked.current = true;
    setIndex(0);
  }

  function dismissGuide() {
    if (userId !== undefined) markGuideCompleted(userId);
    setIndex(null);
  }

  return (
    <StudentGuideContext.Provider value={openGuide}>
      {children}
      {index !== null && (
        <GuideDialog
          index={index}
          onPrevious={() => setIndex(Math.max(0, index - 1))}
          onNext={() => (index === steps.length - 1 ? dismissGuide() : setIndex(index + 1))}
          onDismiss={dismissGuide}
        />
      )}
    </StudentGuideContext.Provider>
  );
}
