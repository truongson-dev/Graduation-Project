import { useState, useEffect, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useLogout, useMe } from '@/features/auth/api/auth';
import { useSidebarCollapsed } from '@/hooks/use-sidebar';
import { BrandMark } from '@/components/layout/BrandMark';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Bell,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsUpDown,
  ClipboardList,
  LayoutDashboard,
  Layers,
  LogOut,
  Menu,
  Presentation,
  Search,
  Settings,
  Users,
} from 'lucide-react';

export interface AdminNavSubItem {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  to: string;
}

export interface AdminNavItem {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  to: string;
  children?: AdminNavSubItem[];
}

export const adminNavItems: AdminNavItem[] = [
  { label: 'Tổng quan', icon: LayoutDashboard, to: '/admin' },
  { label: 'Người dùng', icon: Users, to: '/admin/users' },
  {
    label: 'Đào tạo & Giáo trình',
    icon: BookOpen,
    to: '/admin/learning-paths',
    children: [
      { label: 'Lộ trình học', icon: Layers, to: '/admin/learning-paths' },
      { label: 'Bài học', icon: ClipboardList, to: '/admin/lessons' },
    ],
  },
  { label: 'Phiên thuyết trình', icon: Presentation, to: '/admin/presentations' },
];

export interface AdminShellProps {
  children: ReactNode;
  title?: string;
  description?: string;
  action?: ReactNode;
  eyebrow?: ReactNode;
  showEyebrow?: boolean;
  navItems?: AdminNavItem[];
  basePath?: string;
  roleLabel?: string;
  navigationLabel?: string;
}

export function AdminShell({
  children,
  title,
  description,
  action,
  eyebrow,
  showEyebrow = false,
}: AdminShellProps) {
  const [collapsed, toggleCollapsed] = useSidebarCollapsed();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const user = useMe().data;
  const logout = useLogout();
  const navigate = useNavigate();

  const adminName = user?.name ?? 'Quản trị viên';
  const initials =
    adminName
      .split(/\s+/)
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

  // Close mobile sidebar on desktop breakpoint resize
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mediaQuery = window.matchMedia('(min-width: 1024px)');

    const handleMediaChange = (event: MediaQueryListEvent | MediaQueryList) => {
      if (event.matches) {
        setMobileOpen(false);
      }
    };

    if (mediaQuery.matches) {
      setMobileOpen(false);
    }

    if (mediaQuery.addEventListener) {
      mediaQuery.addEventListener('change', handleMediaChange);
    } else {
      mediaQuery.addListener(handleMediaChange);
    }

    return () => {
      if (mediaQuery.removeEventListener) {
        mediaQuery.removeEventListener('change', handleMediaChange);
      } else {
        mediaQuery.removeListener(handleMediaChange);
      }
    };
  }, []);

  // Open states for collapsible nav items
  const [openItems, setOpenItems] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const item of adminNavItems) {
      if (item.children) {
        const isChildActive = item.children.some(
          (c) => location.pathname === c.to || location.pathname.startsWith(`${c.to}/`),
        );
        const isParentActive = location.pathname === item.to;
        initial[item.to] = isChildActive || isParentActive;
      }
    }
    return initial;
  });

  useEffect(() => {
    for (const item of adminNavItems) {
      if (item.children) {
        const isChildActive = item.children.some(
          (c) => location.pathname === c.to || location.pathname.startsWith(`${c.to}/`),
        );
        const isParentActive = location.pathname === item.to;
        if (isChildActive || isParentActive) {
          setOpenItems((prev) => ({ ...prev, [item.to]: true }));
        }
      }
    }
  }, [location.pathname]);

  const renderNavLinks = (isMobile = false) => (
    <nav aria-label="Điều hướng Admin" className="flex flex-col gap-1.5">
      {adminNavItems.map((item) => {
        const Icon = item.icon;

        if (item.children) {
          const activeChild = item.children.find(
            (c) => location.pathname === c.to || location.pathname.startsWith(`${c.to}/`),
          );
          const isParentCurrent = location.pathname === item.to && !activeChild;
          const hasActiveChild = Boolean(activeChild);
          const isOpen = Boolean(openItems[item.to]);

          if (collapsed && !isMobile) {
            return (
              <div key={item.to} className="relative flex w-full items-center">
                <DropdownMenu modal={false}>
                  <Tooltip>
                    <TooltipTrigger
                      render={
                        <DropdownMenuTrigger
                          aria-label={item.label}
                          className={`group relative flex h-10 w-full items-center rounded-xl font-semibold transition-colors duration-200 overflow-hidden cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20 ${
                            isParentCurrent
                              ? 'bg-blue-700 text-white shadow-sm'
                              : hasActiveChild
                                ? 'bg-blue-50 text-blue-700'
                                : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700'
                          }`}
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center">
                            <Icon className="size-[18px]" />
                          </div>
                          <span className="sr-only">{item.label}</span>
                        </DropdownMenuTrigger>
                      }
                    />
                    <TooltipContent side="right" sideOffset={14}>
                      {item.label}
                    </TooltipContent>
                  </Tooltip>
                  <DropdownMenuContent
                    side="right"
                    align="start"
                    sideOffset={14}
                    className="w-52 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl"
                  >
                    <DropdownMenuItem
                      onClick={() => navigate(item.to)}
                      className={`cursor-pointer gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors ${
                        isParentCurrent
                          ? 'bg-blue-700 text-white focus:bg-blue-700 focus:text-white'
                          : 'text-slate-700 hover:bg-blue-50 hover:text-blue-700'
                      }`}
                    >
                      <Icon className="size-4" />
                      <span>{item.label}</span>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator className="my-1 -mx-1" />
                    <DropdownMenuGroup>
                      {item.children.map((sub) => {
                        const SubIcon = sub.icon;
                        const subActive =
                          location.pathname === sub.to ||
                          location.pathname.startsWith(`${sub.to}/`);
                        return (
                          <DropdownMenuItem
                            key={sub.to}
                            onClick={() => navigate(sub.to)}
                            className={`cursor-pointer gap-2.5 rounded-xl px-2.5 py-2 text-xs font-semibold transition-colors ${
                              subActive
                                ? 'bg-blue-700 text-white focus:bg-blue-700 focus:text-white'
                                : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700'
                            }`}
                          >
                            <SubIcon className="size-4" />
                            <span>{sub.label}</span>
                          </DropdownMenuItem>
                        );
                      })}
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            );
          }

          return (
            <Collapsible
              key={item.to}
              open={isOpen}
              onOpenChange={(open) => setOpenItems((prev) => ({ ...prev, [item.to]: open }))}
              className="flex w-full flex-col"
            >
              <div
                className={`group relative flex h-10 w-full items-center rounded-xl font-semibold transition-colors duration-200 overflow-hidden ${
                  isParentCurrent
                    ? 'bg-blue-700 text-white shadow-sm'
                    : hasActiveChild
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700'
                }`}
              >
                <Link
                  to={item.to}
                  onClick={() => {
                    setOpenItems((prev) => ({ ...prev, [item.to]: true }));
                    if (isMobile) setMobileOpen(false);
                  }}
                  aria-current={isParentCurrent ? 'page' : undefined}
                  className="flex h-full min-w-0 flex-1 items-center"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center">
                    <Icon className="size-[18px]" />
                  </div>
                  <span className="whitespace-nowrap overflow-hidden text-[13px] select-none font-semibold">
                    {item.label}
                  </span>
                </Link>
                <CollapsibleTrigger
                  type="button"
                  aria-label={`Mở rộng ${item.label}`}
                  className={`mr-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20 ${
                    isParentCurrent
                      ? 'text-white/90 hover:bg-white/15 hover:text-white'
                      : 'text-slate-400 hover:bg-blue-100/70 hover:text-blue-700'
                  }`}
                >
                  <ChevronDown
                    className={`size-4 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </CollapsibleTrigger>
              </div>
              <CollapsibleContent className="overflow-hidden">
                <div className="ml-5 mt-1 flex flex-col gap-1 border-l border-slate-200 pl-3">
                  {item.children.map((sub) => {
                    const SubIcon = sub.icon;
                    const subActive =
                      location.pathname === sub.to || location.pathname.startsWith(`${sub.to}/`);
                    return (
                      <Link
                        key={sub.to}
                        to={sub.to}
                        onClick={() => isMobile && setMobileOpen(false)}
                        aria-current={subActive ? 'page' : undefined}
                        className={`flex h-9 w-full items-center gap-2.5 rounded-xl px-2.5 text-[12.5px] font-semibold transition-colors ${
                          subActive
                            ? 'bg-blue-700 text-white shadow-sm'
                            : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700'
                        }`}
                      >
                        <SubIcon className="size-4 shrink-0" />
                        <span className="truncate select-none">{sub.label}</span>
                      </Link>
                    );
                  })}
                </div>
              </CollapsibleContent>
            </Collapsible>
          );
        }

        const active =
          item.to === '/admin'
            ? location.pathname === '/admin'
            : location.pathname.startsWith(item.to);

        const link = (
          <Link
            key={item.to}
            to={item.to}
            onClick={() => isMobile && setMobileOpen(false)}
            aria-current={active ? 'page' : undefined}
            className={`group relative flex h-10 w-full items-center rounded-xl font-semibold transition-colors duration-200 overflow-hidden ${
              active
                ? 'bg-blue-700 text-white shadow-sm'
                : 'text-slate-600 hover:bg-blue-50 hover:text-blue-700'
            }`}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center">
              <Icon className="size-[18px]" />
            </div>
            <span
              className={`whitespace-nowrap overflow-hidden transition-all duration-300 ease-in-out text-[13px] select-none ${
                collapsed && !isMobile
                  ? 'max-w-0 opacity-0 -translate-x-2'
                  : 'max-w-[180px] opacity-100 translate-x-0'
              }`}
            >
              {item.label}
            </span>
          </Link>
        );

        if (isMobile) {
          return link;
        }

        return (
          <div key={item.to} className="relative flex w-full items-center">
            <Tooltip disabled={!collapsed}>
              <TooltipTrigger render={link} />
              <TooltipContent side="right" sideOffset={14}>
                {item.label}
              </TooltipContent>
            </Tooltip>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#f5f8fc] text-slate-800">
      {/* Desktop Sidebar (Đồng bộ cấu trúc & animation theo StudentPageLayout) */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-slate-200/80 bg-white px-[18px] transition-[width] duration-300 ease-in-out overflow-hidden will-change-[width] lg:flex ${
          collapsed ? 'w-[76px]' : 'w-[260px]'
        }`}
      >
        {/* Brand Header */}
        <div className="relative -mx-[18px] mb-4 flex h-[68px] shrink-0 items-center border-b border-slate-200/80 px-[18px] overflow-hidden">
          <div className="relative group flex h-10 w-full items-center min-w-0">
            <Link
              to="/admin"
              aria-label="SoftSkill AI - Trang quản trị"
              className="relative flex h-10 w-full items-center rounded-xl overflow-hidden text-[#163762]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center">
                <BrandMark className="h-8 w-8 shrink-0" />
              </div>
              <div
                className={`flex flex-col whitespace-nowrap overflow-hidden transition-all duration-300 ease-in-out select-none ${
                  collapsed
                    ? 'max-w-0 opacity-0 -translate-x-2'
                    : 'max-w-[150px] opacity-100 translate-x-0'
                }`}
              >
                <span className="text-[15px] font-extrabold tracking-tight">
                  SoftSkill <span className="text-blue-600">AI</span>
                </span>
                <Badge
                  variant="secondary"
                  className="w-fit border-0 bg-blue-50 px-1 py-0 text-[9px] font-bold uppercase tracking-[.14em] text-blue-600"
                >
                  Admin Console
                </Badge>
              </div>
            </Link>

            {/* Nút mở rộng thanh bên khi hover lúc thu gọn */}
            <Tooltip disabled={!collapsed}>
              <TooltipTrigger
                render={
                  <button
                    type="button"
                    aria-label="Mở rộng thanh bên"
                    title="Mở rộng thanh bên"
                    tabIndex={collapsed ? 0 : -1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      toggleCollapsed();
                    }}
                    className={`absolute left-0 top-0 h-10 w-10 flex items-center justify-center rounded-xl bg-slate-100/90 text-slate-700 backdrop-blur-xs transition-opacity duration-200 hover:bg-blue-50 hover:text-blue-700 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20 ${
                      collapsed
                        ? 'opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto focus-visible:opacity-100 focus-visible:pointer-events-auto'
                        : 'pointer-events-none opacity-0'
                    }`}
                  >
                    <ChevronRight className="size-4" />
                  </button>
                }
              />
              <TooltipContent side="right" sideOffset={14}>
                Mở rộng thanh bên
              </TooltipContent>
            </Tooltip>

            {/* Nút thu gọn thanh bên khi đang mở rộng */}
            <div
              className={`absolute right-0 top-1/2 -translate-y-1/2 transition-all duration-200 ease-in-out ${
                collapsed ? 'opacity-0 scale-75 pointer-events-none' : 'opacity-100 scale-100'
              }`}
            >
              <Tooltip disabled={collapsed}>
                <TooltipTrigger
                  render={
                    <button
                      type="button"
                      aria-label="Thu gọn thanh bên"
                      title="Thu gọn thanh bên"
                      tabIndex={collapsed ? -1 : 0}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        toggleCollapsed();
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200 hover:text-blue-700 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20"
                    >
                      <ChevronLeft className="size-4" />
                    </button>
                  }
                />
                <TooltipContent side="bottom" sideOffset={6}>
                  Thu gọn thanh bên
                </TooltipContent>
              </Tooltip>
            </div>
          </div>
        </div>

        {/* Navigation list */}
        <div className="flex-1 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden py-1">
          {renderNavLinks()}
        </div>

        {/* Sidebar Footer with Logout */}
        <div className="mt-auto -mx-[18px] border-t border-slate-200/80 px-[18px] py-2.5 overflow-hidden">
          <Tooltip disabled={!collapsed}>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  aria-label="Đăng xuất"
                  onClick={logoutNow}
                  className="group relative flex h-10 w-full items-center rounded-xl font-semibold text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition-colors duration-200 overflow-hidden cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-rose-500/20"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center">
                    <LogOut className="size-[18px]" />
                  </div>
                  <span
                    className={`whitespace-nowrap overflow-hidden transition-all duration-300 ease-in-out text-[13px] select-none ${
                      collapsed
                        ? 'max-w-0 opacity-0 -translate-x-2'
                        : 'max-w-[180px] opacity-100 translate-x-0'
                    }`}
                  >
                    Đăng xuất
                  </span>
                </button>
              }
            />
            <TooltipContent side="right" sideOffset={14}>
              Đăng xuất
            </TooltipContent>
          </Tooltip>
        </div>
      </aside>

      {/* Main Content & Topbar Wrapper */}
      <div
        className={`transition-[padding-left] duration-300 ease-in-out ${collapsed ? 'lg:pl-[76px]' : 'lg:pl-[260px]'}`}
      >
        <header
          className={`fixed inset-x-0 top-0 z-30 flex h-[68px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 shadow-sm backdrop-blur-xl transition-[left] duration-300 ease-in-out sm:px-6 lg:px-8 ${
            collapsed ? 'lg:left-[76px]' : 'lg:left-[260px]'
          }`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              aria-label="Mở menu"
              onClick={() => setMobileOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-600 hover:bg-blue-50 touch-manipulation cursor-pointer lg:hidden"
            >
              <Menu className="size-5" />
            </button>

            {title && (
              <h1 className="truncate text-base font-extrabold text-[#18345c] sm:text-lg">
                {title}
              </h1>
            )}
          </div>

          <div className="ml-auto flex items-center gap-3">
            {/* Search Input */}
            <div className="relative hidden w-64 md:block">
              <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                aria-label="Tìm kiếm"
                placeholder="Tìm kiếm trong hệ thống..."
                className="h-10 rounded-xl border-slate-200 bg-slate-50/80 pl-9.5 text-xs outline-none placeholder:text-slate-400 focus-visible:ring-blue-500"
              />
            </div>

            {/* Notification Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Thông báo"
                    className="relative rounded-xl text-slate-600 hover:bg-slate-100"
                  />
                }
              >
                <Bell className="size-5" />
                <Badge
                  variant="destructive"
                  className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full p-0 text-[10px] font-bold"
                >
                  3
                </Badge>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 rounded-xl p-2 shadow-lg">
                <DropdownMenuLabel className="px-2 py-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Thông báo
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="flex flex-col items-start gap-1 rounded-lg p-2.5 cursor-pointer">
                  <span className="text-xs font-bold text-slate-800">Có bài tập cần duyệt</span>
                  <span className="text-[11px] text-slate-500">
                    3 bài nộp mới từ sinh viên lớp K16
                  </span>
                </DropdownMenuItem>
                <DropdownMenuItem className="flex flex-col items-start gap-1 rounded-lg p-2.5 cursor-pointer">
                  <span className="text-xs font-bold text-slate-800">Sinh viên mới đăng ký</span>
                  <span className="text-[11px] text-slate-500">
                    5 sinh viên vừa đăng ký tài khoản
                  </span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  render={<Link to="/admin/notifications" />}
                  className="flex w-full cursor-pointer justify-center py-2 text-center text-xs font-semibold text-blue-600 hover:text-blue-700"
                >
                  Xem tất cả thông báo
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Admin Profile Dropdown (Top Header) */}
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    aria-label="Tài khoản admin"
                    className="flex h-auto items-center gap-2 rounded-xl p-1.5 hover:bg-slate-50"
                  />
                }
              >
                <Avatar className="size-9 bg-blue-100 text-blue-700 font-extrabold text-sm shadow-xs">
                  <AvatarImage src={user?.avatar_url ?? undefined} alt={adminName} />
                  <AvatarFallback className="bg-blue-100 text-blue-700 font-extrabold text-sm">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden max-w-36 truncate text-xs font-bold text-slate-800 md:block">
                  {adminName}
                </span>
                <ChevronDown className="size-4 text-slate-400" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-xl p-1.5 shadow-lg">
                <DropdownMenuLabel className="px-2 py-1 text-xs font-bold text-slate-500">
                  Tài khoản
                </DropdownMenuLabel>
                <DropdownMenuItem
                  render={<Link to="/home" />}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium"
                >
                  <BookOpen className="size-4" />
                  <span>Giao diện người học</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  render={<Link to="/admin/settings" />}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium"
                >
                  <Settings className="size-4" />
                  <span>Cài đặt hệ thống</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={logoutNow}
                  variant="destructive"
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-600 focus:bg-rose-50 focus:text-rose-600"
                >
                  <LogOut className="size-4" />
                  <span>Đăng xuất</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Mobile Navigation Drawer (Trượt từ bên trái giống Student) */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent
            side="left"
            showCloseButton={false}
            className="w-[290px] sm:w-[320px] p-0 gap-0 bg-white border-r border-slate-200/90 shadow-2xl flex flex-col lg:hidden"
          >
            <SheetHeader className="h-[68px] flex-row items-center justify-between border-b border-slate-200/80 px-4 py-0 shrink-0">
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 text-[#163762]"
              >
                <BrandMark className="h-8 w-8 shrink-0" />
                <div className="flex flex-col text-left">
                  <span className="text-[15px] font-extrabold tracking-tight">
                    SoftSkill <span className="text-blue-600">AI</span>
                  </span>
                  <span className="text-[9px] font-bold text-blue-600 uppercase tracking-widest">
                    Admin Console
                  </span>
                </div>
              </Link>
              <SheetTitle className="sr-only">Menu điều hướng Admin</SheetTitle>
              <SheetDescription className="sr-only">
                Danh mục điều hướng quản trị trên thiết bị di động
              </SheetDescription>
              <SheetClose
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-all duration-300 hover:bg-slate-200 hover:text-blue-700 touch-manipulation cursor-pointer"
                aria-label="Đóng menu"
                title="Đóng menu"
              >
                <ChevronLeft className="size-4" />
              </SheetClose>
            </SheetHeader>

            <div className="flex-1 overflow-y-auto px-3 py-3">{renderNavLinks(true)}</div>

            <div className="mt-auto border-t border-slate-200/80 p-3 shrink-0">
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger
                  aria-label="Menu tài khoản"
                  className="group flex h-11 w-full items-center rounded-xl overflow-hidden text-left transition-colors hover:bg-slate-100 active:bg-slate-200/80 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-blue-500/20 px-1"
                >
                  <div className="flex h-11 w-10 shrink-0 items-center justify-center">
                    <Avatar className="h-8 w-8 shrink-0 bg-blue-100 text-blue-800 font-extrabold text-xs shadow-xs">
                      <AvatarImage src={user?.avatar_url ?? undefined} alt={adminName} />
                      <AvatarFallback className="bg-blue-100 text-blue-800 font-extrabold text-xs">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                  <div className="grid flex-1 text-left text-xs leading-tight min-w-0 pl-2">
                    <span className="truncate font-bold text-slate-800">{adminName}</span>
                    <span className="truncate text-[11px] text-slate-400 font-normal">
                      Quản trị viên
                    </span>
                  </div>
                  <ChevronsUpDown className="size-4 text-slate-400 group-hover:text-slate-600 transition-colors shrink-0 ml-auto mr-1" />
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  side="top"
                  align="center"
                  sideOffset={8}
                  className="w-[266px] sm:w-[296px] rounded-2xl p-1.5 shadow-xl border border-slate-200 bg-white z-[60]"
                >
                  <div className="flex items-center gap-2.5 p-2 text-left">
                    <Avatar className="h-8 w-8 shrink-0 bg-blue-100 text-blue-800 font-extrabold text-xs shadow-xs">
                      <AvatarImage src={user?.avatar_url ?? undefined} alt={adminName} />
                      <AvatarFallback className="bg-blue-100 text-blue-800 font-extrabold text-xs">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid flex-1 text-left text-xs leading-tight min-w-0">
                      <span className="truncate font-bold text-slate-800">{adminName}</span>
                      <span className="truncate text-[11px] text-slate-400 font-normal">
                        Quản trị viên
                      </span>
                    </div>
                  </div>
                  <DropdownMenuSeparator className="my-1 -mx-1" />
                  <DropdownMenuItem
                    render={<Link to="/home" />}
                    onClick={() => setMobileOpen(false)}
                    className="cursor-pointer gap-2 rounded-lg px-2.5 py-2 text-xs font-medium"
                  >
                    <BookOpen className="size-4" />
                    <span>Giao diện người học</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    render={<Link to="/admin/settings" />}
                    onClick={() => setMobileOpen(false)}
                    className="cursor-pointer gap-2 rounded-lg px-2.5 py-2 text-xs font-medium"
                  >
                    <Settings className="size-4" />
                    <span>Cài đặt hệ thống</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="my-1 -mx-1" />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => {
                      setMobileOpen(false);
                      logoutNow();
                    }}
                    className="cursor-pointer gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-rose-600 focus:bg-rose-50 focus:text-rose-600"
                  >
                    <LogOut className="size-4" />
                    <span>Đăng xuất</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </SheetContent>
        </Sheet>

        {/* Page Content */}
        <main className="mx-auto max-w-[1680px] space-y-6 px-4 pb-24 pt-[84px] sm:px-6 lg:px-8 lg:pb-10">
          {(title || description || action) && (
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                {(showEyebrow || eyebrow) && (
                  <p className="text-[11px] font-bold uppercase tracking-[.16em] text-blue-600">
                    {eyebrow ?? 'ADMIN CONSOLE'}
                  </p>
                )}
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
