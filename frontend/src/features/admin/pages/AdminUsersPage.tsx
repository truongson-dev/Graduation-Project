import { useCallback, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Eye,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  MailWarning,
  MoreHorizontal,
  Pencil,
  Shield,
  ShieldAlert,
  Unlock,
  User,
  Users,
  UserX,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  DataTable,
  DataTableColumnHeader,
  createDataTableColumnHelper,
} from '@/components/ui/data-table';
import { useMe } from '@/features/auth/api/auth';
import { getApiError } from '@/core/api/client';
import { formatDateTimeVi, type ExportColumnDefinition } from '@/core/utils/export';
import { useAdminUsers, useUpdateAdminUserStatus, type AdminUser } from '../api/adminUsers';
import { AdminShell } from '../components/AdminShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ResetPasswordModal } from '../users/ResetPasswordModal';
import { UserDetailDrawer } from '../users/UserDetailDrawer';
import { UserFormModal } from '../users/UserFormModal';

export function AdminUsersPage() {
  const currentAdmin = useMe().data;
  const updateStatus = useUpdateAdminUserStatus();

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

  // Fetch users with generous page size for rich client-side interactive table
  const { data: usersData, isPending } = useAdminUsers({ per_page: 100 });
  const users = usersData?.data ?? [];
  const totalUsers = usersData?.meta?.total ?? users.length;

  // Compute live statistics for KPI cards
  const unverifiedCount = useMemo(() => users.filter((u) => !u.email_verified_at).length, [users]);
  const activeCount = useMemo(() => users.filter((u) => u.status === 'active').length, [users]);
  const suspendedCount = useMemo(
    () => users.filter((u) => u.status === 'suspended').length,
    [users],
  );

  const handleOpenEditModal = useCallback((user: AdminUser) => {
    setEditingUser(user);
    setFormModalOpen(true);
  }, []);

  const handleOpenResetModal = useCallback((user: AdminUser) => {
    setResetTargetUser(user);
    setResetModalOpen(true);
  }, []);

  const handleOpenDrawer = useCallback((user: AdminUser) => {
    setDrawerUserId(user.id);
    setDrawerOpen(true);
  }, []);

  const handleToggleStatusClick = useCallback(
    (user: AdminUser) => {
      setActionError(null);
      if (currentAdmin?.id === user.id && user.status === 'active') {
        setActionError('Bạn không thể tự khóa tài khoản Admin đang đăng nhập.');
        return;
      }
      setStatusTargetUser(user);
      setConfirmStatusOpen(true);
    },
    [currentAdmin?.id],
  );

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

  // Define columns following the enterprise standard in presentation history
  const userColumns = useMemo(() => {
    const columnHelper = createDataTableColumnHelper<AdminUser>();

    return columnHelper.columns([
      columnHelper.accessor('name', {
        id: 'name',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="NGƯỜI DÙNG" icon={User} />
        ),
        cell: ({ row }) => {
          const user = row.original;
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
            <div className="flex items-center gap-3 py-1">
              <Avatar className="size-9 ring-1 ring-slate-200 shrink-0">
                <AvatarImage src={user.avatar_url ?? undefined} alt={user.name} />
                <AvatarFallback className="bg-brand-100 text-xs font-black text-brand-700">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-brand-700 transition-colors">
                  {user.name}
                  {isSelf && (
                    <span className="ml-2 rounded-md bg-brand-50 px-1.5 py-0.5 text-[9px] font-bold text-brand-600">
                      Bạn
                    </span>
                  )}
                </p>
                <p className="truncate text-xs text-slate-400">{user.email}</p>
              </div>
            </div>
          );
        },
        filterFn: (row, _id, filterValue) => {
          if (!filterValue) return true;
          const q = String(filterValue).toLowerCase().trim();
          const name = String(row.original.name || '').toLowerCase();
          const email = String(row.original.email || '').toLowerCase();
          return name.includes(q) || email.includes(q);
        },
        meta: { title: 'Người dùng' },
      }),

      columnHelper.accessor((row) => row.roles?.join(', '), {
        id: 'role',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="VAI TRÒ"
            icon={Shield}
            className="justify-center"
          />
        ),
        cell: ({ row }) => {
          const roles = row.original.roles || [];
          return (
            <div className="flex items-center justify-center flex-wrap gap-1">
              {roles.map((role) => (
                <Badge
                  key={role}
                  variant="outline"
                  className={`px-2.5 py-0.5 text-xs font-bold ${
                    role === 'admin'
                      ? 'border-rose-200 bg-rose-50 text-rose-700'
                      : role === 'moderator'
                        ? 'border-purple-200 bg-purple-50 text-purple-700'
                        : 'border-brand-200 bg-brand-50 text-brand-700'
                  }`}
                >
                  {role === 'admin'
                    ? 'Quản trị viên'
                    : role === 'moderator'
                      ? 'Kiểm duyệt viên'
                      : 'Sinh viên'}
                </Badge>
              ))}
            </div>
          );
        },
        filterFn: (row, _id, filterValues: string[]) => {
          if (!filterValues || filterValues.length === 0) return true;
          return row.original.roles?.some((r) => filterValues.includes(r));
        },
        meta: { title: 'Vai trò' },
      }),

      columnHelper.accessor('status', {
        id: 'status',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="TRẠNG THÁI"
            icon={CheckCircle2}
            className="justify-center"
          />
        ),
        cell: ({ row }) => {
          const status = row.original.status;
          return (
            <div className="flex items-center justify-center text-center">
              {status === 'active' ? (
                <Badge
                  variant="outline"
                  className="border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-medium py-1 px-2.5 gap-1.5 shadow-2xs"
                >
                  <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
                  <span>Đang hoạt động</span>
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="border-rose-200 bg-rose-50 text-rose-700 text-xs font-medium py-1 px-2.5 gap-1.5 shadow-2xs"
                >
                  <span className="size-1.5 rounded-full bg-rose-500 shrink-0" />
                  <span>Đã khóa</span>
                </Badge>
              )}
            </div>
          );
        },
        filterFn: (row, _id, filterValues: string[]) => {
          if (!filterValues || filterValues.length === 0) return true;
          return filterValues.includes(row.original.status);
        },
        meta: { title: 'Trạng thái' },
      }),

      columnHelper.accessor((row) => (row.email_verified_at ? 'verified' : 'unverified'), {
        id: 'verification',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="XÁC MINH"
            icon={Mail}
            className="justify-center"
          />
        ),
        cell: ({ row }) => {
          const isVerified = Boolean(row.original.email_verified_at);
          return (
            <div className="flex items-center justify-center text-center">
              {isVerified ? (
                <Badge
                  variant="outline"
                  className="border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-medium py-1 px-2.5 gap-1.5 shadow-2xs"
                >
                  <CheckCircle2 className="size-3.5 text-emerald-600 shrink-0" />
                  <span>Đã xác minh</span>
                </Badge>
              ) : (
                <Badge
                  variant="outline"
                  className="border-amber-200 bg-amber-50 text-amber-700 text-xs font-medium py-1 px-2.5 gap-1.5 shadow-2xs"
                >
                  <AlertCircle className="size-3.5 text-amber-600 shrink-0" />
                  <span>Chưa xác minh</span>
                </Badge>
              )}
            </div>
          );
        },
        filterFn: (row, _id, filterValues: string[]) => {
          if (!filterValues || filterValues.length === 0) return true;
          const status = row.original.email_verified_at ? 'verified' : 'unverified';
          return filterValues.includes(status);
        },
        meta: { title: 'Xác minh' },
      }),

      columnHelper.accessor('created_at', {
        id: 'created_at',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="NGÀY THAM GIA"
            icon={Calendar}
            className="justify-center"
          />
        ),
        cell: ({ getValue }) => {
          const val = getValue() as string | null | undefined;
          return (
            <div className="flex items-center justify-center text-center text-xs text-slate-600 font-medium">
              {val
                ? new Intl.DateTimeFormat('vi-VN', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  }).format(new Date(val))
                : '—'}
            </div>
          );
        },
        meta: { title: 'Ngày tham gia' },
      }),

      columnHelper.display({
        id: 'actions',
        header: () => (
          <div className="text-center text-xs font-semibold text-slate-500 uppercase tracking-wider">
            THAO TÁC
          </div>
        ),
        cell: ({ row }) => {
          const user = row.original;
          const isSelf = currentAdmin?.id === user.id;

          return (
            <div className="flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Tùy chọn cho người dùng ${user.name}`}
                      className="size-8 text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      <MoreHorizontal className="size-4" />
                    </Button>
                  }
                />
                <DropdownMenuContent
                  align="end"
                  className="w-52 bg-white p-1 rounded-xl shadow-md border border-slate-200"
                >
                  <DropdownMenuItem
                    onClick={() => handleOpenDrawer(user)}
                    className="text-xs py-1.5 px-2 rounded-lg cursor-pointer flex items-center gap-2"
                  >
                    <Eye className="size-3.5 text-brand-600 shrink-0" />
                    <span>Xem chi tiết học tập</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => handleOpenEditModal(user)}
                    className="text-xs py-1.5 px-2 rounded-lg cursor-pointer flex items-center gap-2"
                  >
                    <Pencil className="size-3.5 text-slate-600 shrink-0" />
                    <span>Chỉnh sửa thông tin</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => handleOpenResetModal(user)}
                    className="text-xs py-1.5 px-2 rounded-lg cursor-pointer flex items-center gap-2"
                  >
                    <KeyRound className="size-3.5 text-amber-600 shrink-0" />
                    <span>Đặt lại mật khẩu</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="my-1 border-t border-slate-100" />
                  {isSelf ? (
                    <DropdownMenuItem
                      disabled
                      aria-label="Không thể tự khóa tài khoản Admin"
                      className="text-xs py-1.5 px-2 rounded-lg cursor-not-allowed opacity-50 flex items-center gap-2 text-slate-400"
                    >
                      <ShieldAlert className="size-3.5 shrink-0" />
                      <span>Không thể tự khóa</span>
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem
                      onClick={() => handleToggleStatusClick(user)}
                      className={`text-xs py-1.5 px-2 rounded-lg cursor-pointer flex items-center gap-2 ${
                        user.status === 'active'
                          ? 'text-rose-600 focus:text-rose-700 focus:bg-rose-50'
                          : 'text-emerald-600 focus:text-emerald-700 focus:bg-emerald-50'
                      }`}
                    >
                      {user.status === 'active' ? (
                        <>
                          <Lock className="size-3.5 shrink-0" />
                          <span>Khóa tài khoản</span>
                        </>
                      ) : (
                        <>
                          <Unlock className="size-3.5 shrink-0" />
                          <span>Mở khóa tài khoản</span>
                        </>
                      )}
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          );
        },
        enableHiding: false,
      }),
    ]);
  }, [
    currentAdmin?.id,
    handleToggleStatusClick,
    handleOpenEditModal,
    handleOpenResetModal,
    handleOpenDrawer,
  ]);

  // Faceted filter options matching Image
  const userFacetedFilters = useMemo(
    () => [
      {
        columnId: 'status',
        title: 'Trạng thái',
        options: [
          { label: 'Đang hoạt động', value: 'active', icon: CheckCircle2 },
          { label: 'Đã khóa', value: 'suspended', icon: AlertCircle },
        ],
      },
      {
        columnId: 'verification',
        title: 'Xác minh',
        options: [
          { label: 'Chưa xác minh', value: 'unverified', icon: AlertCircle },
          { label: 'Đã xác minh', value: 'verified', icon: CheckCircle2 },
        ],
      },
      {
        columnId: 'role',
        title: 'Vai trò',
        options: [
          { label: 'Sinh viên', value: 'student', icon: GraduationCap },
          { label: 'Kiểm duyệt viên', value: 'moderator', icon: BookOpen },
          { label: 'Quản trị viên', value: 'admin', icon: Shield },
        ],
      },
    ],
    [],
  );

  const userExportColumns = useMemo<ExportColumnDefinition<AdminUser>[]>(
    () => [
      {
        id: 'id',
        header: 'Mã ID',
        accessor: (u) => `#${u.id}`,
      },
      {
        id: 'name',
        header: 'Họ và tên',
        accessor: (u) => u.name,
      },
      {
        id: 'email',
        header: 'Email',
        accessor: (u) => u.email,
      },
      {
        id: 'role',
        header: 'Vai trò',
        accessor: (u) =>
          (u.roles || [])
            .map((r) =>
              r === 'admin' ? 'Quản trị viên' : r === 'moderator' ? 'Kiểm duyệt viên' : 'Sinh viên',
            )
            .join(', '),
      },
      {
        id: 'status',
        header: 'Trạng thái',
        accessor: (u) => (u.status === 'active' ? 'Đang hoạt động' : 'Đã khóa'),
      },
      {
        id: 'verification',
        header: 'Xác minh',
        accessor: (u) => (u.email_verified_at ? 'Đã xác minh' : 'Chưa xác minh'),
      },
      {
        id: 'created_at',
        header: 'Ngày tham gia',
        accessor: (u) => (u.created_at ? formatDateTimeVi(u.created_at) : '—'),
      },
    ],
    [],
  );

  return (
    <AdminShell
      title="Quản lý người dùng"
      description="Quản lý tài khoản, gán vai trò truy cập và kiểm soát trạng thái học viên."
    >
      <div className="space-y-6">
        {actionError && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-700 shadow-xs animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertTriangle className="size-4 shrink-0 text-rose-600" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-xs font-bold text-rose-600 hover:underline cursor-pointer"
            >
              Đóng
            </button>
          </div>
        )}

        {/* 1. KPI Statistics Cards placed above the table */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {/* Card 1: Tổng người dùng */}
          <div className="min-w-0 rounded-2xl border border-line bg-card p-3 sm:p-4">
            <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
              <span className="flex size-9 sm:size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 border border-brand-200/60 shadow-2xs">
                <Users className="size-5" />
              </span>
              <Badge
                variant="secondary"
                className="bg-slate-100 text-slate-600 border border-slate-200/60 text-xs font-bold"
              >
                Toàn hệ thống
              </Badge>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-semibold text-slate-900 tracking-tight">
                {isPending ? '—' : totalUsers.toLocaleString('vi-VN')}
              </p>
              <p className="text-xs font-semibold text-slate-500 mt-0.5">Tổng người dùng</p>
            </div>
          </div>

          {/* Card 2: Tài khoản chưa xác minh */}
          <div className="min-w-0 rounded-2xl border border-line bg-card p-3 sm:p-4">
            <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
              <span className="flex size-9 sm:size-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-200/60 shadow-2xs">
                <MailWarning className="size-5" />
              </span>
              <Badge
                variant="secondary"
                className="bg-amber-50 text-amber-700 border border-amber-200/60 text-xs font-bold"
              >
                Chưa xác minh
              </Badge>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-semibold text-slate-900 tracking-tight">
                {isPending ? '—' : unverifiedCount.toLocaleString('vi-VN')}
              </p>
              <p className="text-xs font-semibold text-slate-500 mt-0.5">Tài khoản chưa xác minh</p>
            </div>
          </div>

          {/* Card 3: Tài khoản hoạt động */}
          <div className="min-w-0 rounded-2xl border border-line bg-card p-3 sm:p-4">
            <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
              <span className="flex size-9 sm:size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/60 shadow-2xs">
                <CheckCircle2 className="size-5" />
              </span>
              <Badge
                variant="secondary"
                className="bg-emerald-50 text-emerald-700 border border-emerald-200/60 text-xs font-bold"
              >
                Khả dụng
              </Badge>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-semibold text-slate-900 tracking-tight">
                {isPending ? '—' : activeCount.toLocaleString('vi-VN')}
              </p>
              <p className="text-xs font-semibold text-slate-500 mt-0.5">Tài khoản hoạt động</p>
            </div>
          </div>

          {/* Card 4: Tài khoản bị khóa */}
          <div className="min-w-0 rounded-2xl border border-line bg-card p-3 sm:p-4">
            <div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
              <span className="flex size-9 sm:size-10 items-center justify-center rounded-xl bg-rose-50 text-rose-600 border border-rose-200/60 shadow-2xs">
                <UserX className="size-5" />
              </span>
              <Badge
                variant="secondary"
                className={
                  suspendedCount > 0
                    ? 'bg-rose-50 text-rose-700 border border-rose-200/60 text-xs font-bold'
                    : 'bg-slate-100 text-slate-600 border border-slate-200/60 text-xs font-bold'
                }
              >
                {suspendedCount > 0 ? 'Cần xử lý' : 'Bình thường'}
              </Badge>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-semibold text-slate-900 tracking-tight">
                {isPending ? '—' : suspendedCount.toLocaleString('vi-VN')}
              </p>
              <p className="text-xs font-semibold text-slate-500 mt-0.5">Tài khoản bị khóa</p>
            </div>
          </div>
        </div>

        {/* 2. Enterprise CRM DataTable matching screenshot */}
        <DataTable
          header={
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 border border-brand-200/60 shadow-2xs shrink-0">
                <Users className="size-5" />
              </div>
              <h2 className="text-base font-bold text-ink-1">Danh sách người dùng</h2>
            </div>
          }
          columns={userColumns}
          data={users}
          searchKey="name"
          searchPlaceholder="Tìm theo tên hoặc email..."
          facetedFilters={userFacetedFilters}
          enableRowSelection={false}
          enableColumnVisibility={true}
          enablePagination={true}
          enableExport={true}
          exportTitle="Danh sách người dùng hệ thống"
          exportFileName="danh-sach-nguoi-dung"
          exportColumns={userExportColumns}
          exportFormatters={{
            role: (_, row) =>
              (row.roles || [])
                .map((r) =>
                  r === 'admin' ? 'Quản trị viên' : r === 'moderator' ? 'Kiểm duyệt viên' : 'Sinh viên',
                )
                .join(', '),
            status: (_, row) => (row.status === 'active' ? 'Đang hoạt động' : 'Đã khóa'),
            verification: (_, row) => (row.email_verified_at ? 'Đã xác minh' : 'Chưa xác minh'),
          }}
          pageSize={5}
          pageSizeOptions={[5, 10, 20, 50]}
          isLoading={isPending}
          onRowClick={(user) => handleOpenDrawer(user)}
          renderCard={(user) => {
            const isSelf = currentAdmin?.id === user.id;
            const initials = user.name
              ? user.name
                  .split(' ')
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join('')
                  .toUpperCase()
              : 'U';
            const isVerified = Boolean(user.email_verified_at);

            return (
              <div className="space-y-3">
                {/* 1. Header: Avatar + Tên + Email + Menu thao tác */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="flex size-10 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700 text-xs shrink-0 shadow-2xs">
                      {initials}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <span className="font-bold text-slate-900 text-sm truncate">{user.name}</span>
                      <span className="text-xs text-slate-500 truncate">{user.email}</span>
                    </div>
                  </div>

                  <div className="shrink-0 -mr-1" onClick={(e) => e.stopPropagation()}>
                    <DropdownMenu>
                      <DropdownMenuTrigger
                        render={
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`Tùy chọn cho người dùng ${user.name}`}
                            className="size-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            <MoreHorizontal className="size-4" />
                          </Button>
                        }
                      />
                      <DropdownMenuContent
                        align="end"
                        className="w-52 bg-white p-1 rounded-xl shadow-md border border-slate-200"
                      >
                        <DropdownMenuItem
                          onClick={() => handleOpenDrawer(user)}
                          className="text-xs py-1.5 px-2 rounded-lg cursor-pointer flex items-center gap-2"
                        >
                          <Eye className="size-3.5 text-brand-600 shrink-0" />
                          <span>Xem chi tiết học tập</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleOpenEditModal(user)}
                          className="text-xs py-1.5 px-2 rounded-lg cursor-pointer flex items-center gap-2"
                        >
                          <Pencil className="size-3.5 text-slate-600 shrink-0" />
                          <span>Chỉnh sửa thông tin</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handleOpenResetModal(user)}
                          className="text-xs py-1.5 px-2 rounded-lg cursor-pointer flex items-center gap-2"
                        >
                          <KeyRound className="size-3.5 text-amber-600 shrink-0" />
                          <span>Đặt lại mật khẩu</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator className="my-1 border-t border-slate-100" />
                        {isSelf ? (
                          <DropdownMenuItem
                            disabled
                            aria-label="Không thể tự khóa tài khoản Admin"
                            className="text-xs py-1.5 px-2 rounded-lg cursor-not-allowed opacity-50 flex items-center gap-2 text-slate-400"
                          >
                            <ShieldAlert className="size-3.5 shrink-0" />
                            <span>Không thể tự khóa</span>
                          </DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem
                            onClick={() => handleToggleStatusClick(user)}
                            className={`text-xs py-1.5 px-2 rounded-lg cursor-pointer flex items-center gap-2 ${
                              user.status === 'active'
                                ? 'text-rose-600 focus:text-rose-700 focus:bg-rose-50'
                                : 'text-emerald-600 focus:text-emerald-700 focus:bg-emerald-50'
                            }`}
                          >
                            {user.status === 'active' ? (
                              <>
                                <Lock className="size-3.5 shrink-0" />
                                <span>Khóa tài khoản</span>
                              </>
                            ) : (
                              <>
                                <Unlock className="size-3.5 shrink-0" />
                                <span>Mở khóa tài khoản</span>
                              </>
                            )}
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>

                {/* 2. Dải Badges: Vai trò + Trạng thái + Xác minh (xếp liền mạch, không cần tiêu đề thừa) */}
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  {(user.roles && user.roles.length > 0 ? user.roles : ['student']).map((role) => (
                    <Badge
                      key={role}
                      variant="outline"
                      className={`text-xs font-semibold py-0.5 px-2.5 rounded-full ${
                        role === 'admin'
                          ? 'border-rose-200 bg-rose-50 text-rose-700'
                          : role === 'moderator'
                            ? 'border-purple-200 bg-purple-50 text-purple-700'
                            : 'border-brand-200 bg-brand-50 text-brand-700'
                      }`}
                    >
                      {role === 'admin'
                        ? 'Quản trị viên'
                        : role === 'moderator'
                          ? 'Kiểm duyệt viên'
                          : 'Sinh viên'}
                    </Badge>
                  ))}

                  {user.status === 'active' ? (
                    <Badge
                      variant="outline"
                      className="border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-semibold py-0.5 px-2.5 gap-1.5 rounded-full"
                    >
                      <span className="size-1.5 rounded-full bg-emerald-500 shrink-0" />
                      <span>Đang hoạt động</span>
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="border-rose-200 bg-rose-50 text-rose-700 text-xs font-semibold py-0.5 px-2.5 gap-1.5 rounded-full"
                    >
                      <span className="size-1.5 rounded-full bg-rose-500 shrink-0" />
                      <span>Đã khóa</span>
                    </Badge>
                  )}

                  {isVerified ? (
                    <Badge
                      variant="outline"
                      className="border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-semibold py-0.5 px-2.5 gap-1.5 rounded-full"
                    >
                      <CheckCircle2 className="size-3 text-emerald-600 shrink-0" />
                      <span>Đã xác minh</span>
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      className="border-amber-200 bg-amber-50 text-amber-700 text-xs font-semibold py-0.5 px-2.5 gap-1.5 rounded-full"
                    >
                      <AlertCircle className="size-3 text-amber-600 shrink-0" />
                      <span>Chưa xác minh</span>
                    </Badge>
                  )}
                </div>

                {/* 3. Dòng đáy: Thời gian tham gia + Lời gợi ý xem chi tiết */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 text-xs text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="size-3.5 text-slate-400" />
                    <span>
                      {user.created_at
                        ? new Intl.DateTimeFormat('vi-VN', {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          }).format(new Date(user.created_at))
                        : '—'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 font-semibold text-brand-600 text-xs">
                    <span>Chi tiết</span>
                    <ChevronRight className="size-3.5" />
                  </div>
                </div>
              </div>
            );
          }}
          emptyState={
            <div className="py-12 px-4 text-center">
              <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500 mb-3 border border-slate-200/60">
                <UserX className="size-6 text-slate-400" />
              </div>
              <p className="text-sm font-semibold text-slate-800">Chưa có người dùng phù hợp</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                Không tìm thấy tài khoản người dùng nào khớp với bộ lọc hoặc từ khóa tìm kiếm.
              </p>
            </div>
          }
        />
      </div>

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
        confirmLabel={statusTargetUser?.status === 'active' ? 'Khóa tài khoản' : 'Mở khóa'}
        variant={statusTargetUser?.status === 'active' ? 'danger' : 'primary'}
        isLoading={updateStatus.isPending}
      />
    </AdminShell>
  );
}
