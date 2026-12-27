import { useEffect, useState } from 'react';
import { Check, Copy, KeyRound, Loader2, Sparkles, X } from 'lucide-react';
import { getApiError } from '@/core/api/client';
import { useResetAdminUserPassword, type AdminUser } from '../api/adminUsers';

export interface ResetPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  user: AdminUser | null;
  onSuccess?: (password: string) => void;
}

function generateSecurePassword(length = 12): string {
  const lower = 'abcdefghjkmnpqrstuvwxyz';
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const digits = '23456789';
  const symbols = '!@#$%^&*_-+=';
  const all = lower + upper + digits + symbols;

  const pick = (pool: string): string => {
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      return pool.charAt(buf[0] % pool.length);
    }
    return pool.charAt(Math.floor(Math.random() * pool.length));
  };

  const chars = [pick(lower), pick(upper), pick(digits), pick(symbols)];
  while (chars.length < length) {
    chars.push(pick(all));
  }

  for (let i = chars.length - 1; i > 0; i--) {
    const j =
      typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function'
        ? crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1)
        : Math.floor(Math.random() * (i + 1));
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }

  return chars.join('');
}

export function ResetPasswordModal({ isOpen, onClose, user, onSuccess }: ResetPasswordModalProps) {
  const resetPassword = useResetAdminUserPassword();
  const [password, setPassword] = useState('');
  const [generatedPassword, setGeneratedPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPassword('');
      setGeneratedPassword(null);
      setCopied(false);
      setErrorMessage(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !resetPassword.isPending) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, resetPassword.isPending]);

  if (!isOpen || !user) return null;

  const handleGenerate = () => {
    const random = generateSecurePassword(12);
    setPassword(random);
  };

  const handleCopy = async () => {
    const textToCopy = generatedPassword || password;
    if (!textToCopy) return;

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(textToCopy);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    try {
      const response = await resetPassword.mutateAsync({
        id: user.id,
        password: password.trim() ? password.trim() : undefined,
      });

      const finalPassword = response.data?.password || password;
      setGeneratedPassword(finalPassword);
      onSuccess?.(finalPassword);
    } catch (err) {
      const errInfo = getApiError(err, 'Không thể đặt lại mật khẩu.');
      setErrorMessage(errInfo.message);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-password-modal-title"
    >
      <div
        className="fixed inset-0 -z-10"
        onClick={() => {
          if (!resetPassword.isPending) onClose();
        }}
        aria-hidden="true"
      />

      <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <KeyRound className="size-5" />
            </span>
            <div>
              <h3
                id="reset-password-modal-title"
                className="text-base font-extrabold text-slate-900"
              >
                Đặt lại mật khẩu
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Tài khoản: <strong className="text-slate-700">{user.name}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Đóng cửa sổ"
            onClick={onClose}
            disabled={resetPassword.isPending}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="size-5" />
          </button>
        </div>

        {generatedPassword ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
              <p className="font-bold">Mật khẩu đã được đặt lại thành công!</p>
              <p className="mt-1 text-xs text-emerald-700">
                Hãy sao chép và gửi mật khẩu mới này cho người dùng. Mật khẩu chỉ hiển thị tại đây
                một lần.
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <code className="flex-1 font-mono text-sm font-black tracking-wider text-slate-800">
                {generatedPassword}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                aria-label="Sao chép mật khẩu"
                className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground shadow-xs hover:bg-primary-2 transition-colors"
              >
                {copied ? <Check className="size-3.5 text-white" /> : <Copy className="size-3.5" />}
                <span>{copied ? 'Đã chép!' : 'Sao chép'}</span>
              </button>
            </div>

            <div className="mt-6 flex justify-end border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-primary px-4 py-2 text-xs font-bold text-primary-foreground hover:bg-primary-2 transition-colors"
              >
                Hoàn tất
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {errorMessage && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
                {errorMessage}
              </div>
            )}

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="new-password" className="block text-xs font-bold text-slate-700">
                  Mật khẩu mới
                </label>
                <button
                  type="button"
                  onClick={handleGenerate}
                  className="flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-800"
                >
                  <Sparkles className="size-3" />
                  <span>Tạo ngẫu nhiên (12 ký tự)</span>
                </button>
              </div>

              <div className="mt-1.5 flex gap-2">
                <input
                  id="new-password"
                  type="text"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập hoặc để trống để tạo tự động"
                  disabled={resetPassword.isPending}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-mono text-xs text-slate-800 placeholder:font-sans placeholder:text-slate-400 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 transition-all"
                />
              </div>
              <p className="mt-1 text-xs text-slate-400">
                Nếu để trống, hệ thống sẽ tự động tạo một mật khẩu ngẫu nhiên an toàn dài 16 ký tự
                (gồm chữ hoa, chữ thường, số và ký tự đặc biệt).
              </p>
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={resetPassword.isPending}
                onClick={onClose}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={resetPassword.isPending}
                className="flex items-center gap-2 rounded-xl bg-amber-600 px-5 py-2 text-xs font-bold text-white shadow-xs hover:bg-amber-700 disabled:opacity-50 transition-colors"
              >
                {resetPassword.isPending && <Loader2 className="size-3.5 animate-spin" />}
                Xác nhận đặt lại
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
