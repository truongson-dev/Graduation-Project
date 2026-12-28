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
  MessageSquare,
  Presentation,
  Search,
  Settings,
  Sparkles,
  Swords,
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
    to: '/admin/courses',
    children: [
      { label: 'Khóa học', icon: Layers, to: '/admin/courses' },
      { label: 'Bài học', icon: ClipboardList, to: '/admin/lessons' },
    ],
  },
  { label: 'Phiên thuyết trình', icon: Presentation, to: '/admin/presentations' },
  {
    label: 'Phản biện',
    icon: Swords,
    to: '/admin/debate/sessions',
    children: [
      { label: 'Chủ đề phản biện', icon: ClipboardList, to: '/admin/debate/topics' },
      { label: 'Phiên phản biện', icon: MessageSquare, to: '/admin/debate/sessions' },
    ],
  },
  { label: 'Sử dụng AI', icon: Sparkles, to: '/admin/ai-usage' },
  { label: 'Cộng đồng', icon: MessageSquare, to: '/admin/community/reports' },
];

export interface AdminShellProps {
  children: ReactNode;
  title?: string;
  description?: string;
  action?: ReactNode;
  eyebrow?: ReactNode;
  showEyebrow?: boolean;
}

const NAV_ITEM_BASE =
  'group relative flex h-9 w-full items-center rounded-lg text-[13px] font-medium transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-blue-600/25';
const NAV_ITEM_ACTIVE = 'bg-primary text-primary-foreground font-semibold';
const NAV_ITEM_IDLE = 'text-slate-600 hover:bg-slate-50 hover:text-slate-900';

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
    <nav aria-label="Điều hướng Admin" className="flex flex-col gap-1">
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
                          className={`${NAV_ITEM_BASE} ${hasActiveChild || isParentCurrent ? NAV_ITEM_ACTIVE : NAV_ITEM_IDLE}`}
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center">
                            <Icon
                              className={`size-[18px] ${hasActiveChild || isParentCurrent ? 'text-primary-foreground' : ''}`}
                            />
                          </span>
                          <span className="sr-only">{item.label}</span>
                        </DropdownMenuTrigger>
                      }
                    />
                    <TooltipContent side="right" sideOffset={12}>
                      {item.label}
                    </TooltipContent>
                  </Tooltip>
                  <DropdownMenuContent
                    side="right"
                    align="start"
                    sideOffset={12}
                    className="w-56 rounded-lg border border-slate-200 bg-white p-1 shadow-lg"
                  >
                    <DropdownMenuItem
                      onClick={() => navigate(item.to)}
                      className="cursor-pointer gap-2 rounded-md px-2.5 py-2 text-[13px] font-medium text-slate-700 focus:bg-slate-100"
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
                            className={`cursor-pointer gap-2 rounded-md px-2.5 py-2 text-[13px] font-medium focus:bg-slate-100 ${
                              subActive ? 'bg-brand-100 text-brand-900' : 'text-slate-600'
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
                className={`${NAV_ITEM_BASE} ${isParentCurrent ? NAV_ITEM_ACTIVE : hasActiveChild ? 'text-slate-900' : NAV_ITEM_IDLE}`}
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
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center">
                    <Icon
                      className={`size-[18px] ${isParentCurrent ? 'text-primary-foreground' : hasActiveChild ? 'text-brand-600' : 'text-slate-500'}`}
                    />
                  </span>
                  <span className="overflow-hidden whitespace-nowrap text-[13px] font-medium select-none">
                    {item.label}
                  </span>
                </Link>
                <CollapsibleTrigger
                  type="button"
                  aria-label={`Mở rộng ${item.label}`}
                  className="mr-1 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors outline-none hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-blue-600/25"
                >
                  <ChevronDown
                    className={`size-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                  />
                </CollapsibleTrigger>
              </div>
              <CollapsibleContent className="overflow-hidden">
                <div className="mt-0.5 ml-[18px] flex flex-col gap-0.5 border-l border-slate-200 pl-2">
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
                        className={`flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-[13px] font-medium transition-colors ${
                          subActive
                            ? 'bg-brand-100 text-brand-900'
                            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                        }`}
                      >
                        <SubIcon
                          className={`size-4 shrink-0 ${subActive ? 'text-brand-600' : 'text-slate-400'}`}
                        />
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
            className={`${NAV_ITEM_BASE} ${active ? NAV_ITEM_ACTIVE : NAV_ITEM_IDLE}`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center">
              <Icon className={`size-[18px] ${active ? 'text-primary-foreground' : 'text-slate-500'}`} />
            </span>
            <span
              className={`overflow-hidden whitespace-nowrap text-[13px] select-none transition-all duration-200 ${
                collapsed && !isMobile
                  ? 'max-w-0 -translate-x-2 opacity-0'
                  : 'max-w-[180px] translate-x-0 opacity-100'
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
              <TooltipContent side="right" sideOffset={12}>
                {item.label}
              </TooltipContent>
            </Tooltip>
          </div>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Desktop sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden flex-col overflow-hidden border-r border-slate-200 bg-white px-4 transition-[width] duration-200 ease-out will-change-[width] lg:flex ${
          collapsed ? 'w-[76px]' : 'w-[260px]'
        }`}
      >
        <div className="relative -mx-4 mb-3 flex h-16 shrink-0 items-center overflow-hidden border-b border-slate-200 px-4">
          <div className="group relative flex h-9 w-full min-w-0 items-center">
            <Link
              to="/admin"
              aria-label="SoftSkill AI - Trang quản trị"
              className="relative flex h-9 w-full items-center overflow-hidden rounded-lg text-slate-900"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center">
                <BrandMark className="h-7 w-7 shrink-0" />
              </div>
              <div
                className={`flex flex-col overflow-hidden whitespace-nowrap transition-all duration-200 select-none ${
                  collapsed
                    ? 'max-w-0 -translate-x-1 opacity-0'
                    : 'max-w-[150px] translate-x-0 opacity-100'
                }`}
              >
                <span className="text-[15px] leading-5 font-semibold tracking-tight text-brand-600">
                  SoftSkill AI
                </span>
                <span className="text-xs leading-4 text-slate-500">Quản trị nội dung</span>
              </div>
            </Link>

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
                    className={`absolute top-0 left-0 flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-600 transition-opacity duration-200 outline-none hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-600/25 ${
                      collapsed
                        ? 'pointer-events-none opacity-0 group-hover:pointer-events-auto group-hover:opacity-100 focus-visible:pointer-events-auto focus-visible:opacity-100'
                        : 'pointer-events-none opacity-0'
                    }`}
                  >
                    <ChevronRight className="size-4" />
                  </button>
                }
              />
              <TooltipContent side="right" sideOffset={12}>
                Mở rộng thanh bên
              </TooltipContent>
            </Tooltip>

            <div
              className={`absolute top-1/2 right-0 -translate-y-1/2 transition-all duration-150 ease-out ${
                collapsed ? 'pointer-events-none scale-75 opacity-0' : 'scale-100 opacity-100'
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
                      className="flex size-7 cursor-pointer items-center justify-center rounded-md text-slate-500 transition-colors outline-none hover:bg-slate-100 hover:text-slate-800 focus-visible:ring-2 focus-visible:ring-blue-600/25"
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

        <div className="flex-1 overflow-x-hidden overflow-y-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {renderNavLinks()}
        </div>

        <div className="-mx-4 mt-auto overflow-hidden border-t border-slate-200 px-4 py-2.5">
          <Tooltip disabled={!collapsed}>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  aria-label="Đăng xuất"
                  onClick={logoutNow}
                  className="group relative flex h-9 w-full cursor-pointer items-center overflow-hidden rounded-lg font-medium text-slate-600 transition-colors outline-none hover:bg-rose-50 hover:text-rose-600 focus-visible:ring-2 focus-visible:ring-rose-500/25"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center">
                    <LogOut className="size-[18px]" />
                  </div>
                  <span
                    className={`overflow-hidden whitespace-nowrap text-[13px] select-none transition-all duration-200 ${
                      collapsed
                        ? 'max-w-0 -translate-x-1 opacity-0'
                        : 'max-w-[180px] translate-x-0 opacity-100'
                    }`}
                  >
                    Đăng xuất
                  </span>
                </button>
              }
            />
            <TooltipContent side="right" sideOffset={12}>
              Đăng xuất
            </TooltipContent>
          </Tooltip>
        </div>
      </aside>

      <div
        className={`transition-[padding-left] duration-200 ease-out ${collapsed ? 'lg:pl-[76px]' : 'lg:pl-[260px]'}`}
      >
        <header
          className={`fixed inset-x-0 top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 transition-[left] duration-200 ease-out sm:px-6 lg:px-8 ${
            collapsed ? 'lg:left-[76px]' : 'lg:left-[260px]'
          }`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              aria-label="Mở menu"
              onClick={() => setMobileOpen(true)}
              className="flex size-9 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="size-5" />
            </button>
            <div className="flex min-w-0 items-center gap-2 lg:hidden">
              <BrandMark className="size-8 shrink-0" />
              <span className="truncate text-sm font-bold text-brand-600">SoftSkill <span className="text-brand-600">AI</span></span>
            </div>
            <span className="hidden truncate text-sm font-medium text-slate-600 lg:block">Quản trị hệ thống</span>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <div className="relative hidden w-60 md:block">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="search"
                aria-label="Tìm kiếm"
                placeholder="Tìm kiếm..."
                className="h-9 rounded-lg border-slate-200 bg-slate-50 pl-9 text-[13px] outline-none placeholder:text-slate-400 focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-blue-600/20"
              />
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Thông báo"
                    className="relative rounded-lg text-slate-600 hover:bg-slate-100"
                  />
                }
              >
                <Bell className="size-[18px]" />
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-rose-500"
                />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-80 rounded-lg p-1.5 shadow-lg">
                <DropdownMenuLabel className="px-2 py-1.5 text-xs font-medium text-slate-500">
                  Thông báo
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="flex cursor-pointer flex-col items-start gap-0.5 rounded-md p-2.5">
                  <span className="text-[13px] font-medium text-slate-800">
                    Có bài tập cần duyệt
                  </span>
                  <span className="text-xs text-slate-500">3 bài nộp mới từ sinh viên lớp K16</span>
                </DropdownMenuItem>
                <DropdownMenuItem className="flex cursor-pointer flex-col items-start gap-0.5 rounded-md p-2.5">
                  <span className="text-[13px] font-medium text-slate-800">
                    Sinh viên mới đăng ký
                  </span>
                  <span className="text-xs text-slate-500">5 sinh viên vừa đăng ký tài khoản</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  render={<Link to="/admin/notifications" />}
                  className="flex w-full cursor-pointer justify-center rounded-md py-2 text-center text-xs font-medium text-brand-600"
                >
                  Xem tất cả thông báo
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    aria-label="Tài khoản admin"
                    className="flex h-auto items-center gap-2 rounded-lg p-1 hover:bg-slate-100"
                  />
                }
              >
                <Avatar className="size-8 bg-slate-200 text-xs font-semibold text-slate-700">
                  <AvatarImage src={user?.avatar_url ?? undefined} alt={adminName} />
                  <AvatarFallback className="bg-slate-200 text-xs font-semibold text-slate-700">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <span className="hidden max-w-36 truncate text-[13px] font-medium text-slate-700 md:block">
                  {adminName}
                </span>
                <ChevronDown className="size-4 text-slate-400" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 rounded-lg p-1 shadow-lg">
                <DropdownMenuLabel className="px-2 py-1.5 text-xs font-medium text-slate-500">
                  Tài khoản
                </DropdownMenuLabel>
                <DropdownMenuItem
                  render={<Link to="/home" />}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[13px]"
                >
                  <BookOpen className="size-4" />
                  <span>Giao diện người học</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  render={<Link to="/admin/settings" />}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[13px]"
                >
                  <Settings className="size-4" />
                  <span>Cài đặt hệ thống</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={logoutNow}
                  variant="destructive"
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-[13px] text-rose-600 focus:bg-rose-50 focus:text-rose-600"
                >
                  <LogOut className="size-4" />
                  <span>Đăng xuất</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Mobile navigation sheet */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent
            side="left"
            showCloseButton={false}
            className="flex w-[290px] flex-col gap-0 border-r border-slate-200 bg-white p-0 shadow-xl sm:w-[320px] lg:hidden"
          >
            <SheetHeader className="flex h-16 shrink-0 flex-row items-center justify-between border-b border-slate-200 px-4 py-0">
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 text-slate-900"
              >
                <BrandMark className="h-7 w-7 shrink-0" />
                <div className="flex flex-col text-left">
                  <span className="text-[15px] leading-5 font-semibold tracking-tight text-brand-600">
                    SoftSkill AI
                  </span>
                  <span className="text-xs leading-4 text-slate-500">Quản trị nội dung</span>
                </div>
              </Link>
              <SheetTitle className="sr-only">Menu điều hướng Admin</SheetTitle>
              <SheetDescription className="sr-only">
                Danh mục điều hướng quản trị trên thiết bị di động
              </SheetDescription>
              <SheetClose
                className="flex size-8 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-lg text-slate-600 transition-colors hover:bg-slate-100"
                aria-label="Đóng menu"
                title="Đóng menu"
              >
                <ChevronLeft className="size-4" />
              </SheetClose>
            </SheetHeader>

            <div className="flex-1 overflow-y-auto px-3 py-3">{renderNavLinks(true)}</div>

            <div className="mt-auto shrink-0 border-t border-slate-200 p-3">
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger
                  aria-label="Menu tài khoản"
                  className="group flex h-11 w-full cursor-pointer items-center overflow-hidden rounded-lg px-1.5 text-left transition-colors outline-none hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-blue-600/25"
                >
                  <Avatar className="size-8 shrink-0 bg-slate-200 text-xs font-semibold text-slate-700">
                    <AvatarImage src={user?.avatar_url ?? undefined} alt={adminName} />
                    <AvatarFallback className="bg-slate-200 text-xs font-semibold text-slate-700">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="grid min-w-0 flex-1 pl-2 text-left text-xs leading-tight">
                    <span className="truncate font-medium text-slate-800">{adminName}</span>
                    <span className="truncate text-xs font-normal text-slate-500">
                      Quản trị viên
                    </span>
                  </div>
                  <ChevronsUpDown className="ml-auto size-4 shrink-0 text-slate-400" />
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  side="top"
                  align="center"
                  sideOffset={8}
                  className="z-[60] w-[266px] rounded-lg border border-slate-200 bg-white p-1 shadow-lg sm:w-[296px]"
                >
                  <div className="flex items-center gap-2.5 p-2 text-left">
                    <Avatar className="size-8 shrink-0 bg-slate-200 text-xs font-semibold text-slate-700">
                      <AvatarImage src={user?.avatar_url ?? undefined} alt={adminName} />
                      <AvatarFallback className="bg-slate-200 text-xs font-semibold text-slate-700">
                        {initials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="grid min-w-0 flex-1 text-left text-xs leading-tight">
                      <span className="truncate font-medium text-slate-800">{adminName}</span>
                      <span className="truncate text-xs font-normal text-slate-500">
                        Quản trị viên
                      </span>
                    </div>
                  </div>
                  <DropdownMenuSeparator className="my-1 -mx-1" />
                  <DropdownMenuItem
                    render={<Link to="/home" />}
                    onClick={() => setMobileOpen(false)}
                    className="cursor-pointer gap-2 rounded-md px-2.5 py-2 text-[13px]"
                  >
                    <BookOpen className="size-4" />
                    <span>Giao diện người học</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    render={<Link to="/admin/settings" />}
                    onClick={() => setMobileOpen(false)}
                    className="cursor-pointer gap-2 rounded-md px-2.5 py-2 text-[13px]"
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
                    className="cursor-pointer gap-2 rounded-md px-2.5 py-2 text-[13px] text-rose-600 focus:bg-rose-50 focus:text-rose-600"
                  >
                    <LogOut className="size-4" />
                    <span>Đăng xuất</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </SheetContent>
        </Sheet>

        <main className="mx-auto max-w-[1520px] space-y-5 px-4 pt-20 pb-20 sm:px-6 lg:px-8 lg:pb-10">
          {(title || description || action) && (
            <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
              <div className="min-w-0">
                {showEyebrow && eyebrow && (
                  <p className="mb-1 text-xs font-medium text-slate-500">{eyebrow}</p>
                )}
                {title && (
                  <h1 className="text-[22px] leading-7 font-semibold tracking-tight text-slate-900">
                    {title}
                  </h1>
                )}
                {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
              </div>
              {action && (
                <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
                  {action}
                </div>
              )}
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
