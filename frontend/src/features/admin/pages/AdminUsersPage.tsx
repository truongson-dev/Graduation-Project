import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  KeyRound,
  Lock,
  Pencil,
  Plus,
  ShieldAlert,
  Unlock,
  UserX,
} from 'lucide-react';
import { useMe } from '@/features/auth/api/auth';
import { getApiError } from '@/core/api/client';
import {
  useAdminUsers,
  useUpdateAdminUserStatus,
  type AdminUser,
} from '../api/adminUsers';
import { AdminShell } from '../components/AdminShell';
import { AdminToolbar } from '../components/AdminToolbar';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PaginationBar } from '../components/PaginationBar';
import { ResetPasswordModal } from '../users/ResetPasswordModal';
import { UserDetailDrawer } from '../users/UserDetailDrawer';
import { UserFormModal } from '../users/UserFormModal';

export function AdminUsersPage() {
  const currentAdmin = useMe().data;
  const updateStatus = useUpdateAdminUserStatus();

  // Filter & Pagination States
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [page, setPage] = useState(1);

  // Modal / Drawer States
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);

  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetTargetUser, setResetTargetUser] = useState<AdminUser | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerUserId, setDrawerUserId] = useState<number | null>(null);

  const [confirmStatusOpen, setConfirmStatusOpen] = useState(false);
  const [statusTargetUser, setStatusTargetUser] = useState<AdminUser | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Query users
  const queryParams = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      status: statusFilter || undefined,
      role: roleFilter || undefined,
      page,
      per_page: 15,
    }),
    [debouncedSearch, statusFilter, roleFilter, page]
  );

  const { data: usersData, isPending, isError } = useAdminUsers(queryParams);
  const users = usersData?.data ?? [];
  const meta = usersData?.meta;

  const handleOpenCreateModal = () => {
    setEditingUser(null);
    setFormModalOpen(true);
  };

  const handleOpenEditModal = (user: AdminUser) => {
    setEditingUser(user);
    setFormModalOpen(true);
  };

  const handleOpenResetModal = (user: AdminUser) => {
    setResetTargetUser(user);
    setResetModalOpen(true);
  };

  const handleOpenDrawer = (user: AdminUser) => {
    setDrawerUserId(user.id);
    setDrawerOpen(true);
  };

  const handleToggleStatusClick = (user: AdminUser) => {
    setActionError(null);
    if (currentAdmin?.id === user.id && user.status === 'active') {
      setActionError('Bạn không thể tự khóa tài khoản Admin đang đăng nhập.');
      return;
    }
    setStatusTargetUser(user);
    setConfirmStatusOpen(true);
  };

  const handleConfirmStatusChange = async () => {
    if (!statusTargetUser) return;
    const nextStatus = statusTargetUser.status === 'active' ? 'suspended' : 'active';

    try {
      await updateStatus.mutateAsync({
        id: statusTargetUser.id,
        status: nextStatus,
      });
      setConfirmStatusOpen(false);
      setStatusTargetUser(null);
    } catch (err) {
      const errInfo = getApiError(err, 'Không thể cập nhật trạng thái tài khoản.');
      setActionError(errInfo.message);
      setConfirmStatusOpen(false);
    }
  };

  return (
    <AdminShell
      title="Quản lý người dùng"
      description="Quản lý tài khoản, gán vai trò truy cập và kiểm soát trạng thái học viên."
      action={
        <button
          type="button"
          onClick={handleOpenCreateModal}
          className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700 transition-colors"
        >
          <Plus className="size-4" />
          <span>Thêm người dùng</span>
        </button>
      }
    >
      {actionError && (
        <div className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700 shadow-xs animate-in fade-in">
          <div className="flex items-center gap-2">
            <AlertTriangle className="size-4 shrink-0 text-rose-600" />
            <span>{actionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-xs font-bold text-rose-600 hover:underline"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Toolbar with Search, Status, and Role filters */}
      <AdminToolbar
        placeholder="Tìm kiếm người dùng theo tên hoặc email..."
        value={searchInput}
        onChange={setSearchInput}
        filters={
          <>
            <select
              aria-label="Lọc vai trò"
              value={roleFilter}
              onChange={(e) => {
                setRoleFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none focus:border-blue-500"
            >
              <option value="">Tất cả vai trò</option>
              <option value="student">Sinh viên (student)</option>
              <option value="instructor">Giảng viên (instructor)</option>
              <option value="admin">Quản trị viên (admin)</option>
            </select>

            <select
              aria-label="Lọc trạng thái"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none focus:border-blue-500"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="active">Đang hoạt động</option>
              <option value="suspended">Đã khóa</option>
            </select>
          </>
        }
      />

      {/* Users Directory Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-400 border-b border-slate-100">
              <tr>
                <th className="px-5 py-3.5">Người dùng</th>
                <th className="px-5 py-3.5">Vai trò</th>
                <th className="px-5 py-3.5">Trạng thái</th>
                <th className="px-5 py-3.5">Ngày tham gia</th>
                <th className="px-5 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((user) => {
                const isSelf = currentAdmin?.id === user.id;
                const initials =
                  user.name
                    ?.split(' ')
                    .filter(Boolean)
                    .map((p) => p[0])
                    .slice(-2)
                    .join('')
                    .toUpperCase() || 'U';

                return (
                  <tr key={user.id} className="hover:bg-slate-50/80 transition-colors">
                    {/* User info */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {user.avatar_url ? (
                          <img
                            src={user.avatar_url}
                            alt={user.name}
                            className="h-9 w-9 rounded-xl object-cover ring-1 ring-slate-200"
                          />
                        ) : (
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 text-xs font-black text-blue-700">
                            {initials}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-bold text-slate-800">
                            {user.name}
                            {isSelf && (
                              <span className="ml-2 rounded-md bg-blue-50 px-1.5 py-0.5 text-[9px] font-bold text-blue-600">
                                Bạn
                              </span>
                            )}
                          </p>
                          <p className="truncate text-[11px] text-slate-400">{user.email}</p>
                        </div>
                      </div>
                    </td>

                    {/* Roles */}
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {user.roles?.map((role) => (
                          <span
                            key={role}
                            className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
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
                      </div>
                    </td>

                    {/* Status */}
                    <td className="px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          user.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {user.status === 'active' ? (
                          <>
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            Đang hoạt động
                          </>
                        ) : (
                          <>
                            <span className="size-1.5 rounded-full bg-rose-500" />
                            Đã khóa
                          </>
                        )}
                      </span>
                    </td>

                    {/* Joined date */}
                    <td className="px-5 py-3.5 text-slate-500">
                      {user.created_at
                        ? new Date(user.created_at).toLocaleDateString('vi-VN')
                        : '—'}
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        {/* View Details Drawer */}
                        <button
                          type="button"
                          aria-label={`Xem chi tiết ${user.name}`}
                          title="Xem chi tiết học tập"
                          onClick={() => handleOpenDrawer(user)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-600 transition-colors"
                        >
                          <Eye className="size-4" />
                        </button>

                        {/* Edit User */}
                        <button
                          type="button"
                          aria-label={`Chỉnh sửa ${user.name}`}
                          title="Chỉnh sửa thông tin"
                          onClick={() => handleOpenEditModal(user)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
                        >
                          <Pencil className="size-4" />
                        </button>

                        {/* Reset Password */}
                        <button
                          type="button"
                          aria-label={`Đặt lại mật khẩu cho ${user.name}`}
                          title="Đặt lại mật khẩu"
                          onClick={() => handleOpenResetModal(user)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-amber-50 hover:text-amber-600 transition-colors"
                        >
                          <KeyRound className="size-4" />
                        </button>

                        {/* Toggle Status / Suspend */}
                        {isSelf ? (
                          <button
                            type="button"
                            disabled
                            aria-label="Không thể tự khóa tài khoản Admin"
                            title="Không thể tự khóa tài khoản Admin"
                            className="cursor-not-allowed rounded-lg p-1.5 text-slate-300 transition-colors"
                          >
                            <ShieldAlert className="size-4" />
                          </button>
                        ) : (
                          <button
                            type="button"
                            aria-label={
                              user.status === 'active'
                                ? `Khóa tài khoản ${user.name}`
                                : `Mở khóa tài khoản ${user.name}`
                            }
                            title={user.status === 'active' ? 'Khóa tài khoản' : 'Mở khóa tài khoản'}
                            onClick={() => handleToggleStatusClick(user)}
                            className={`rounded-lg p-1.5 transition-colors ${
                              user.status === 'active'
                                ? 'text-slate-400 hover:bg-rose-50 hover:text-rose-600'
                                : 'text-emerald-600 hover:bg-emerald-50'
                            }`}
                          >
                            {user.status === 'active' ? (
                              <Lock className="size-4" />
                            ) : (
                              <Unlock className="size-4" />
                            )}
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}

              {!isPending && users.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center text-xs text-slate-400">
                    <UserX className="mx-auto mb-2 size-8 text-slate-300" />
                    Chưa có người dùng phù hợp.
                  </td>
                </tr>
              )}

              {isPending && (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center text-xs text-slate-400">
                    Đang tải dữ liệu...
                  </td>
                </tr>
              )}

              {isError && (
                <tr>
                  <td colSpan={5} className="px-5 py-16 text-center text-xs text-rose-600">
                    Không thể tải danh sách người dùng. Vui lòng thử lại sau.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination */}
      {meta && (
        <PaginationBar
          meta={meta}
          currentPage={page}
          totalPages={meta.last_page}
          onPageChange={setPage}
        />
      )}

      {/* Modals & Drawers */}
      <UserFormModal
        isOpen={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setEditingUser(null);
        }}
        user={editingUser}
      />

      <ResetPasswordModal
        isOpen={resetModalOpen}
        onClose={() => {
          setResetModalOpen(false);
          setResetTargetUser(null);
        }}
        user={resetTargetUser}
      />

      <UserDetailDrawer
        isOpen={drawerOpen}
        userId={drawerUserId}
        onClose={() => {
          setDrawerOpen(false);
          setDrawerUserId(null);
        }}
        onEdit={(u) => {
          setDrawerOpen(false);
          handleOpenEditModal(u);
        }}
        onResetPassword={(u) => {
          setDrawerOpen(false);
          handleOpenResetModal(u);
        }}
      />

      {/* Suspend / Activate Confirm Dialog */}
      <ConfirmDialog
        isOpen={confirmStatusOpen}
        onClose={() => {
          setConfirmStatusOpen(false);
          setStatusTargetUser(null);
        }}
        onConfirm={handleConfirmStatusChange}
        title={
          statusTargetUser?.status === 'active'
            ? 'Khóa tài khoản người dùng'
            : 'Mở khóa tài khoản người dùng'
        }
        description={
          statusTargetUser?.status === 'active'
            ? `Bạn có chắc chắn muốn khóa tài khoản "${statusTargetUser?.name}" (${statusTargetUser?.email})? Người dùng sẽ không thể đăng nhập vào hệ thống.`
            : `Bạn có muốn mở khóa tài khoản "${statusTargetUser?.name}" để họ tiếp tục sử dụng hệ thống?`
        }
        confirmLabel={
          statusTargetUser?.status === 'active' ? 'Khóa tài khoản' : 'Mở khóa'
        }
        variant={statusTargetUser?.status === 'active' ? 'danger' : 'primary'}
        isLoading={updateStatus.isPending}
      />
    </AdminShell>
  );
}
