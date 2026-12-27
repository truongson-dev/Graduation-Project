import { useEffect, useState } from 'react';
import { Loader2, UserCheck, UserPlus, X } from 'lucide-react';
import { getApiError } from '@/core/api/client';
import {
  useCreateAdminUser,
  useUpdateAdminUser,
  type AdminUser,
  type AdminUserRole,
} from '../api/adminUsers';

export interface UserFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  user?: AdminUser | null;
  onSuccess?: () => void;
}

export function UserFormModal({ isOpen, onClose, user, onSuccess }: UserFormModalProps) {
  const isEdit = Boolean(user);
  const createUser = useCreateAdminUser();
  const updateUser = useUpdateAdminUser();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AdminUserRole>('student');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      if (user) {
        setName(user.name || '');
        setEmail(user.email || '');
        setPassword('');
        const userRole = (user.roles?.[0] as AdminUserRole) || 'student';
        setRole(['student', 'moderator', 'admin'].includes(userRole) ? userRole : 'student');
      } else {
        setName('');
        setEmail('');
        setPassword('');
        setRole('student');
      }
      setErrorMessage(null);
    }
  }, [isOpen, user]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !createUser.isPending && !updateUser.isPending) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, createUser.isPending, updateUser.isPending]);

  if (!isOpen) return null;

  const isSubmitting = createUser.isPending || updateUser.isPending;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!name.trim()) {
      setErrorMessage('Vui lòng nhập họ và tên.');
      return;
    }
    if (!email.trim()) {
      setErrorMessage('Vui lòng nhập địa chỉ email.');
      return;
    }
    if (!isEdit && !password.trim()) {
      setErrorMessage('Vui lòng nhập mật khẩu khởi tạo.');
      return;
    }
    if (!isEdit && password.length < 8) {
      setErrorMessage('Mật khẩu khởi tạo phải có ít nhất 8 ký tự.');
      return;
    }

    try {
      if (isEdit && user) {
        await updateUser.mutateAsync({
          id: user.id,
          name: name.trim(),
          email: email.trim(),
          role,
        });
      } else {
        await createUser.mutateAsync({
          name: name.trim(),
          email: email.trim(),
          password,
          role,
        });
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      const errInfo = getApiError(err, 'Không thể lưu thông tin người dùng.');
      setErrorMessage(errInfo.message);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-form-modal-title"
    >
      <div
        className="fixed inset-0 -z-10"
        onClick={() => {
          if (!isSubmitting) onClose();
        }}
        aria-hidden="true"
      />

      <div className="w-full max-w-lg rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <span
              className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                isEdit ? 'bg-indigo-50 text-indigo-600' : 'bg-blue-50 text-blue-600'
              }`}
            >
              {isEdit ? <UserCheck className="size-5" /> : <UserPlus className="size-5" />}
            </span>
            <div>
              <h3
                id="user-form-modal-title"
                className="text-base font-extrabold text-slate-900 sm:text-lg"
              >
                {isEdit ? 'Chỉnh sửa người dùng' : 'Thêm người dùng mới'}
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                {isEdit
                  ? 'Cập nhật thông tin tài khoản và vai trò truy cập.'
                  : 'Tạo tài khoản mới và gán vai trò truy cập hệ thống.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Đóng cửa sổ"
            onClick={onClose}
            disabled={isSubmitting}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
          >
            <X className="size-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {errorMessage && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
              {errorMessage}
            </div>
          )}

          <div>
            <label htmlFor="user-name" className="block text-xs font-bold text-slate-700">
              Họ và tên <span className="text-rose-500">*</span>
            </label>
            <input
              id="user-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Nguyễn Văn An"
              required
              disabled={isSubmitting}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 transition-all"
            />
          </div>

          <div>
            <label htmlFor="user-email" className="block text-xs font-bold text-slate-700">
              Email <span className="text-rose-500">*</span>
            </label>
            <input
              id="user-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@skillbridge.vn"
              required
              disabled={isSubmitting}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 transition-all"
            />
          </div>

          {!isEdit && (
            <div>
              <label htmlFor="user-password" className="block text-xs font-bold text-slate-700">
                Mật khẩu khởi tạo <span className="text-rose-500">*</span>
              </label>
              <input
                id="user-password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tối thiểu 8 ký tự"
                required
                disabled={isSubmitting}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 transition-all"
              />
            </div>
          )}

          <div>
            <label htmlFor="user-role" className="block text-xs font-bold text-slate-700">
              Vai trò người dùng <span className="text-rose-500">*</span>
            </label>
            <select
              id="user-role"
              value={role}
              onChange={(e) => setRole(e.target.value as AdminUserRole)}
              disabled={isSubmitting}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-800 outline-none focus:border-blue-500 focus:bg-white focus:ring-2 focus:ring-blue-100 transition-all"
            >
              <option value="student">Sinh viên (student)</option>
              <option value="moderator">Kiểm duyệt viên (moderator)</option>
              <option value="admin">Quản trị viên (admin)</option>
            </select>
            <p className="mt-1 text-xs text-slate-400">
              {role === 'admin'
                ? 'Có quyền quản trị toàn diện hệ thống.'
                : role === 'moderator'
                  ? 'Có quyền quản lý nội dung khóa học và kiểm duyệt.'
                  : 'Quyền học viên thông thường, tham gia học và luyện tập.'}
            </p>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50 transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2 text-xs font-bold text-primary-foreground shadow-xs hover:bg-primary-2 disabled:opacity-50 transition-colors"
            >
              {isSubmitting && <Loader2 className="size-3.5 animate-spin" />}
              {isEdit ? 'Lưu thay đổi' : 'Tạo người dùng'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
