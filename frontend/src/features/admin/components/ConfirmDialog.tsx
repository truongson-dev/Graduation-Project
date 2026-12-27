import { useEffect, type ReactNode } from 'react';
import { AlertTriangle, HelpCircle, Loader2 } from 'lucide-react';

export interface ConfirmDialogProps {
  isOpen?: boolean;
  open?: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description?: ReactNode;
  message?: ReactNode;
  confirmLabel?: string;
  confirmText?: string;
  cancelLabel?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'primary';
  isLoading?: boolean;
  loading?: boolean;
}

export function ConfirmDialog({
  isOpen,
  open,
  onClose,
  onConfirm,
  title,
  description,
  message,
  confirmLabel,
  confirmText,
  cancelLabel,
  cancelText,
  variant = 'danger',
  isLoading,
  loading,
}: ConfirmDialogProps) {
  const visible = isOpen ?? open ?? false;
  const inProgress = isLoading ?? loading ?? false;
  const finalDesc = description ?? message;
  const finalConfirmText = confirmLabel ?? confirmText ?? 'Xác nhận';
  const finalCancelText = cancelLabel ?? cancelText ?? 'Hủy';

  useEffect(() => {
    if (!visible) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !inProgress) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [visible, inProgress, onClose]);

  if (!visible) return null;

  const variantStyles = {
    danger: {
      iconBg: 'bg-rose-100 text-rose-600',
      Icon: AlertTriangle,
      confirmBtn: 'bg-rose-600 hover:bg-rose-700 text-white focus:ring-rose-200',
    },
    warning: {
      iconBg: 'bg-amber-100 text-amber-600',
      Icon: AlertTriangle,
      confirmBtn: 'bg-amber-600 hover:bg-amber-700 text-white focus:ring-amber-200',
    },
    primary: {
      iconBg: 'bg-blue-100 text-blue-600',
      Icon: HelpCircle,
      confirmBtn: 'bg-primary hover:bg-primary-2 text-primary-foreground focus:ring-blue-200',
    },
  }[variant];

  const { iconBg, Icon, confirmBtn } = variantStyles;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in duration-200"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
    >
      <div
        className="fixed inset-0 -z-10"
        onClick={() => {
          if (!inProgress) onClose();
        }}
        aria-hidden="true"
      />

      <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl sm:p-7">
        <div className="flex items-start gap-4">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBg}`}
          >
            <Icon className="size-6" />
          </div>
          <div className="flex-1">
            <h3
              id="confirm-dialog-title"
              className="text-base font-extrabold text-slate-900 sm:text-lg"
            >
              {title}
            </h3>
            {finalDesc && (
              <div className="mt-2 text-xs leading-relaxed text-slate-500 sm:text-sm">
                {finalDesc}
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            disabled={inProgress}
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors"
          >
            {finalCancelText}
          </button>
          <button
            type="button"
            disabled={inProgress}
            onClick={() => onConfirm()}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold shadow-xs disabled:opacity-50 transition-colors ${confirmBtn}`}
          >
            {inProgress && <Loader2 className="size-3.5 animate-spin" />}
            {finalConfirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
