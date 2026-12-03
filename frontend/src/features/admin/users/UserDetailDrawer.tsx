import { useEffect } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  KeyRound,
  Loader2,
  Mail,
  Pencil,
  Presentation,
  Shield,
  User as UserIcon,
  X,
  XCircle,
} from 'lucide-react';
import { useAdminUserDetail, type AdminUser } from '../api/adminUsers';

export interface UserDetailDrawerProps {
  isOpen: boolean;
  userId: number | null;
  onClose: () => void;
  onEdit?: (user: AdminUser) => void;
  onResetPassword?: (user: AdminUser) => void;
}

export function UserDetailDrawer({
  isOpen,
  userId,
  onClose,
  onEdit,
  onResetPassword,
}: UserDetailDrawerProps) {
  const { data: detailData, isPending, isError } = useAdminUserDetail(isOpen ? userId : null);
  const user = detailData?.data;

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const initials =
    user?.name
      ?.split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .slice(-2)
      .join('')
      .toUpperCase() || 'U';

  const analytics = user?.analytics;

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-detail-title"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="fixed inset-y-0 right-0 flex max-w-full pl-10">
        <aside className="w-screen max-w-md bg-white shadow-2xl transition-transform ease-in-out">
          <div className="flex h-full flex-col divide-y divide-slate-100">
            {/* Header */}
            <div className="flex items-center justify-between bg-slate-50 px-6 py-5">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
                  <UserIcon className="size-4" />
                </span>
                <h2 id="user-detail-title" className="text-base font-extrabold text-slate-800">
                  Thông tin học viên
                </h2>
              </div>
              <button
                type="button"
                aria-label="Đóng bảng chi tiết"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {isPending && (
                <div className="flex h-64 flex-col items-center justify-center gap-2 text-slate-400">
                  <Loader2 className="size-8 animate-spin text-blue-600" />
                  <p className="text-xs">Đang tải thông tin chi tiết...</p>
                </div>
              )}

              {isError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-center text-xs text-rose-600">
                  Không thể tải thông tin người dùng. Vui lòng thử lại.
                </div>
              )}

              {user && (
                <>
                  {/* Identity Card */}
                  <div className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                    {user.avatar_url ? (
                      <img
                        src={user.avatar_url}
                        alt={user.name}
                        className="h-14 w-14 rounded-2xl object-cover ring-2 ring-white shadow-xs"
                      />
                    ) : (
                      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-lg font-black text-white shadow-xs">
                        {initials}
                      </span>
                    )}

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-base font-extrabold text-slate-900">
                        {user.name}
                      </h3>
                      <p className="truncate text-xs text-slate-500">{user.email}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {user.roles.map((role) => (
                          <span
                            key={role}
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              role === 'admin'
                                ? 'bg-rose-50 text-rose-700'
                                : role === 'instructor'
                                  ? 'bg-purple-50 text-purple-700'
                                  : 'bg-blue-50 text-blue-700'
                            }`}
                          >
                            {role}
                          </span>
                        ))}
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            user.status === 'active'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {user.status === 'active' ? 'Đang hoạt động' : 'Đã khóa'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Learning Analytics KPIs */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Chỉ số học tập & luyện tập
                    </h4>
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-slate-100 bg-blue-50/50 p-3.5">
                        <div className="flex items-center justify-between text-blue-600">
                          <span className="text-[11px] font-bold text-slate-600">
                            Phiên hoàn thành
                          </span>
                          <Presentation className="size-4" />
                        </div>
                        <p className="mt-2 text-2xl font-black text-slate-900">
                          {analytics?.total_sessions ?? 0}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">bài thuyết trình</p>
                      </div>

                      <div className="rounded-xl border border-slate-100 bg-emerald-50/50 p-3.5">
                        <div className="flex items-center justify-between text-emerald-600">
                          <span className="text-[11px] font-bold text-slate-600">
                            Điểm trung bình
                          </span>
                          <Award className="size-4" />
                        </div>
                        <p className="mt-2 text-2xl font-black text-slate-900">
                          {analytics?.average_score
                            ? Number(analytics.average_score).toFixed(1)
                            : '0.0'}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">thang điểm 100</p>
                      </div>

                      <div className="rounded-xl border border-slate-100 bg-violet-50/50 p-3.5">
                        <div className="flex items-center justify-between text-violet-600">
                          <span className="text-[11px] font-bold text-slate-600">Bài học đạt</span>
                          <BookOpen className="size-4" />
                        </div>
                        <p className="mt-2 text-2xl font-black text-slate-900">
                          {analytics?.completed_lessons ?? 0}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">bài học vượt qua</p>
                      </div>

                      <div className="rounded-xl border border-slate-100 bg-amber-50/50 p-3.5">
                        <div className="flex items-center justify-between text-amber-600">
                          <span className="text-[11px] font-bold text-slate-600">Chuỗi ngày</span>
                          <Flame className="size-4" />
                        </div>
                        <p className="mt-2 text-2xl font-black text-slate-900">
                          {analytics?.current_streak ?? 0}
                        </p>
                        <p className="mt-0.5 text-[10px] text-slate-400">ngày liên tiếp</p>
                      </div>
                    </div>
                  </div>

                  {/* Account Information */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Chi tiết tài khoản
                    </h4>
                    <div className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-100 bg-white">
                      <div className="flex items-center justify-between p-3 text-xs">
                        <span className="flex items-center gap-2 text-slate-500">
                          <Shield className="size-3.5 text-slate-400" /> ID người dùng
                        </span>
                        <span className="font-mono font-bold text-slate-700">#{user.id}</span>
                      </div>
                      <div className="flex items-center justify-between p-3 text-xs">
                        <span className="flex items-center gap-2 text-slate-500">
                          <Mail className="size-3.5 text-slate-400" /> Xác thực email
                        </span>
                        <span className="flex items-center gap-1 font-semibold">
                          {user.email_verified_at ? (
                            <>
                              <CheckCircle2 className="size-3.5 text-emerald-500" />
                              <span className="text-emerald-700">Đã xác thực</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="size-3.5 text-amber-500" />
                              <span className="text-amber-700">Chưa xác thực</span>
                            </>
                          )}
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-3 text-xs">
                        <span className="flex items-center gap-2 text-slate-500">
                          <Calendar className="size-3.5 text-slate-400" /> Ngày tham gia
                        </span>
                        <span className="font-medium text-slate-700">
                          {user.created_at
                            ? new Date(user.created_at).toLocaleDateString('vi-VN')
                            : '—'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between p-3 text-xs">
                        <span className="flex items-center gap-2 text-slate-500">
                          <Clock className="size-3.5 text-slate-400" /> Cập nhật gần nhất
                        </span>
                        <span className="font-medium text-slate-700">
                          {user.updated_at
                            ? new Date(user.updated_at).toLocaleDateString('vi-VN')
                            : '—'}
                        </span>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Footer Actions */}
            {user && (
              <div className="bg-slate-50 p-4 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetPassword?.(user);
                  }}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  <KeyRound className="size-3.5 text-amber-500" />
                  <span>Đổi mật khẩu</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onEdit?.(user);
                  }}
                  className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs hover:bg-blue-700 transition-colors"
                >
                  <Pencil className="size-3.5" />
                  <span>Sửa thông tin</span>
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
