import { useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useLogout, useMe } from '@/features/auth/api/auth';
import { BrandMark } from '@/components/layout/BrandMark';
import {
  Activity,
  BarChart3,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Presentation,
  Search,
  Settings,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';

export interface AdminNavItem {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  to: string;
}

export const adminNavItems: AdminNavItem[] = [
  { label: 'Tổng quan', icon: LayoutDashboard, to: '/admin' },
  { label: 'Sinh viên', icon: Users, to: '/admin/users' },
  { label: 'Lộ trình học', icon: BookOpen, to: '/admin/learning-paths' },
  { label: 'Bài học', icon: ClipboardList, to: '/admin/lessons' },
  { label: 'Phiên thuyết trình', icon: Presentation, to: '/admin/presentations' },
  { label: 'Điểm & báo cáo', icon: BarChart3, to: '/admin/ai-results' },
  { label: 'Cộng đồng', icon: MessageSquare, to: '/admin/feedback' },
  { label: 'Thành tích', icon: TrendingUp, to: '/admin/notifications' },
  { label: 'Nhật ký hoạt động', icon: Activity, to: '/admin/audit-logs' },
  { label: 'Cài đặt', icon: Settings, to: '/admin/settings' },
];

export interface AdminShellProps {
  children: ReactNode;
  title?: string;
  description?: string;
  action?: ReactNode;
}

export function AdminShell({ children, title, description, action }: AdminShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();
  const user = useMe().data;
  const logout = useLogout();
  const navigate = useNavigate();

  const adminName = user?.name ?? 'Quản trị viên';
  const initials = adminName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .slice(-2)
    .join('')
    .toUpperCase() || 'AD';

  const logoutNow = () => {
    logout.mutate(undefined, {
      onSettled: () => navigate('/', { replace: true }),
    });
  };

  return (
    <div className="min-h-screen bg-[#f5f8fc] text-slate-800">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200 bg-white text-[#19345d] shadow-sm transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } ${collapsed ? 'lg:w-20' : ''}`}
      >
        <div className="flex h-20 items-center gap-3 border-b border-slate-100 px-5">
          <Link to="/admin" className="flex items-center gap-3">
            <BrandMark className="h-10 w-10 shrink-0" />
            {!collapsed && (
              <div>
                <p className="font-extrabold tracking-tight">SoftSkill AI</p>
                <p className="text-[10px] uppercase tracking-[.18em] text-blue-500">Admin Console</p>
              </div>
            )}
          </Link>
          <button
            type="button"
            aria-label="Đóng menu"
            onClick={() => setSidebarOpen(false)}
            className="ml-auto rounded-lg p-2 text-slate-500 hover:bg-blue-50 lg:hidden"
          >
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-4" aria-label="Điều hướng Admin">
          {adminNavItems.map(({ label, icon: Icon, to }) => {
            const active = to === '/admin' ? location.pathname === '/admin' : location.pathname.startsWith(to);
            return (
              <Link
                key={to}
                to={to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                  active
                    ? 'bg-blue-700 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700'
                }`}
                title={collapsed ? label : undefined}
              >
                <Icon className="size-[18px] shrink-0" />
                <span className={collapsed ? 'lg:hidden' : ''}>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <button
            type="button"
            onClick={logoutNow}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600"
          >
            <LogOut className="size-[18px]" />
            <span className={collapsed ? 'lg:hidden' : ''}>Đăng xuất</span>
          </button>
        </div>
      </aside>

      {/* Main wrapper */}
      <div className={`transition-[padding] duration-200 ${collapsed ? 'lg:pl-20' : 'lg:pl-64'}`}>
        <header className="sticky top-0 z-30 flex h-20 items-center gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-8">
          <button
            type="button"
            aria-label="Mở menu"
            onClick={() => setSidebarOpen(true)}
            className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          >
            <Menu className="size-5" />
          </button>
          <button
            type="button"
            aria-label="Thu gọn sidebar"
            onClick={() => setCollapsed((value) => !value)}
            className="hidden rounded-xl p-2 text-slate-600 hover:bg-slate-100 lg:block"
          >
            {collapsed ? <ChevronRight className="size-5" /> : <ChevronLeft className="size-5" />}
          </button>
          {title && <h1 className="text-lg font-extrabold text-[#18345c] sm:text-xl">{title}</h1>}

          <div className="ml-auto flex items-center gap-3">
            <label className="hidden h-10 w-64 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 text-slate-400 md:flex">
              <Search className="size-4" />
              <input
                aria-label="Tìm kiếm"
                placeholder="Tìm kiếm trong hệ thống..."
                className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400"
              />
            </label>
            <div className="flex items-center gap-2 rounded-xl p-1.5 hover:bg-slate-50">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-blue-100 text-sm font-extrabold text-blue-700">
                {initials}
              </span>
              <span className="hidden text-left sm:block">
                <span className="block text-xs font-bold text-slate-800">{adminName}</span>
                <span className="block text-[10px] text-slate-400">Quản trị viên</span>
              </span>
              <ChevronDown className="size-4 text-slate-400" />
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1680px] space-y-6 p-4 sm:p-8">
          {(title || description || action) && (
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[.16em] text-blue-600">
                  ADMIN CONSOLE
                </p>
                {title && <h2 className="mt-1 text-2xl font-black text-[#18345c]">{title}</h2>}
                {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
              </div>
              {action && <div className="flex items-center gap-3">{action}</div>}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
