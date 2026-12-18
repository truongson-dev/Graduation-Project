import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { MoreHorizontal } from 'lucide-react';
import { cn } from '@/core/utils/cn';

export interface CommunityActionMenuItem {
  key: string;
  label: ReactNode;
  icon?: ReactNode;
  onSelect: () => void;
  tone?: 'default' | 'danger';
  disabled?: boolean;
}

export interface CommunityActionMenuProps {
  items: CommunityActionMenuItem[];
  triggerLabel: string;
  triggerClassName?: string;
  triggerContent?: ReactNode;
  menuClassName?: string;
  align?: 'start' | 'end';
}

interface MenuAnchor {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

interface MenuPosition {
  top: number;
  left: number;
}

/**
 * Lightweight, portal-based action menu for community cards/comments.
 * Uses native button clicks and explicit open state so the menu always reacts
 * to pointer/touch/keyboard clicks across browsers and embedded webviews.
 */
export function CommunityActionMenu({
  items,
  triggerLabel,
  triggerClassName,
  triggerContent,
  menuClassName,
  align = 'end',
}: CommunityActionMenuProps) {
  const [open, setOpen] = useState(false);
  const [anchor, setAnchor] = useState<MenuAnchor | null>(null);
  const [position, setPosition] = useState<MenuPosition | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const closeMenu = useCallback((restoreFocus = false) => {
    setOpen(false);
    setAnchor(null);
    setPosition(null);
    if (restoreFocus) {
      triggerRef.current?.focus();
    }
  }, []);

  const openMenu = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    setAnchor({
      top: rect.top,
      bottom: rect.bottom,
      left: rect.left,
      right: rect.right,
    });
    setPosition(null);
    setOpen(true);
  }, []);

  useLayoutEffect(() => {
    if (!open || !anchor) return;
    const menu = menuRef.current;
    if (!menu) return;

    const width = menu.offsetWidth || 192;
    const height = menu.offsetHeight || 160;
    const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 768;

    let left = align === 'end' ? anchor.right - width : anchor.left;
    left = Math.max(8, Math.min(left, viewportWidth - width - 8));

    let top = anchor.bottom + 4;
    if (top + height > viewportHeight - 8) {
      top = Math.max(8, anchor.top - height - 4);
    }

    setPosition({ top, left });
  }, [open, anchor, align]);

  useEffect(() => {
    if (!open) return;

    const handleOutsidePress = (event: MouseEvent | PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) {
        return;
      }
      closeMenu();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        closeMenu(true);
      }
    };

    const handleViewportChange = () => closeMenu();

    document.addEventListener('pointerdown', handleOutsidePress, true);
    document.addEventListener('mousedown', handleOutsidePress, true);
    document.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('resize', handleViewportChange);
    window.addEventListener('scroll', handleViewportChange, true);

    return () => {
      document.removeEventListener('pointerdown', handleOutsidePress, true);
      document.removeEventListener('mousedown', handleOutsidePress, true);
      document.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange, true);
    };
  }, [open, closeMenu]);

  const initialLeft = anchor
    ? align === 'end'
      ? Math.max(8, anchor.right - 192)
      : anchor.left
    : 0;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={triggerLabel}
        title={triggerLabel}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={(event) => {
          event.stopPropagation();
          if (open) {
            closeMenu();
          } else {
            openMenu();
          }
        }}
        className={cn(
          'inline-flex touch-manipulation cursor-pointer items-center justify-center border-0 bg-transparent p-0',
          triggerClassName,
        )}
      >
        {triggerContent ?? <MoreHorizontal className="size-4" />}
      </button>

      {open &&
        anchor &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label={triggerLabel}
            style={{
              position: 'fixed',
              top: position?.top ?? anchor.bottom + 4,
              left: position?.left ?? initialLeft,
              visibility: position ? 'visible' : 'hidden',
            }}
            className={cn(
              'z-[100] w-48 rounded-xl border border-slate-200 bg-white p-1 shadow-lg',
              menuClassName,
            )}
            onPointerDown={(event) => event.stopPropagation()}
            onMouseDown={(event) => event.stopPropagation()}
          >
            {items.map((item) => (
              <button
                key={item.key}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={(event) => {
                  event.stopPropagation();
                  if (item.disabled) return;
                  closeMenu();
                  item.onSelect();
                }}
                className={cn(
                  'flex w-full cursor-pointer items-center gap-2 rounded-lg border-0 bg-transparent px-2 py-1.5 text-left text-xs disabled:cursor-not-allowed disabled:opacity-50',
                  item.tone === 'danger'
                    ? 'text-rose-600 hover:bg-rose-50 focus:bg-rose-50 focus:text-rose-700'
                    : 'text-slate-700 hover:bg-slate-50 focus:bg-slate-50 focus:text-slate-900',
                )}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </div>,
          document.body,
        )}
    </>
  );
}
