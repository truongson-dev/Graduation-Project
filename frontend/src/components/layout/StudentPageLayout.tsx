import { useState, useEffect, useRef, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { useLogout, useMe } from '@/features/auth/api/auth';
import { useSidebarCollapsed } from '@/hooks/use-sidebar';
import { BrandMark } from './BrandMark';
import { UserAvatar } from './UserAvatar';
import { StudentNotificationBell } from '@/features/notifications/components/StudentNotificationBell';
import { useStudentGuide } from '@/features/onboarding/components/StudentGuide';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetClose,
} from '../ui/sheet';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip';
import {
  BadgeCheck,
  BookOpen,
  Home,
  Menu,
  MessageSquare,
  Mic,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Trophy,
  Bell,
  ChevronsUpDown,
  Crown,
  CircleHelp,
  LogOut,
  Settings,
  ShieldCheck,
} from 'lucide-react';

type NavItem = {
  label: string;
  icon: keyof typeof navigationIcons;
  to: string;
};

const items: NavItem[] = [
  { label: 'Trang chủ', icon: 'home', to: '/home' },
  { label: 'Khóa học', icon: 'menu_book', to: '/courses' },
  { label: 'Luyện tập với AI', icon: 'record_voice_over', to: '/practice/setup' },
  { label: 'Thành tích', icon: 'emoji_events', to: '/achievements' },
  { label: 'Cộng đồng', icon: 'forum', to: '/community' },
];

const navigationIcons = {
  home: Home,
  menu_book: BookOpen,
  record_voice_over: Mic,
  emoji_events: Trophy,
  forum: MessageSquare,
  left_panel_open: PanelLeftOpen,
  left_panel_close: PanelLeftClose,
  menu: Menu,
  search: Search,
  notifications: Bell,
};

function Icon({
  name,
  className = '',
}: {
  name: keyof typeof navigationIcons;
  className?: string;
}) {
  const NavigationIcon = navigationIcons[name];
  return (
    <NavigationIcon
      aria-hidden="true"
      className={`size-5 shrink-0 ${className}`}
      strokeWidth={1.8}
    />
  );
}

function UserDropdownMenuContent({
  user,
  initials,
  onLogout,
  isLoggingOut,
  side = 'bottom',
  align = 'end',
  sideOffset = 14,
  className,
}: {
  user?: { name?: string; email?: string; avatar_url?: string | null; roles?: string[] } | null;
  initials: string;
  onLogout: () => void;
  isLoggingOut?: boolean;
  side?: 'bottom' | 'top' | 'right' | 'left';
  align?: 'start' | 'center' | 'end';
  sideOffset?: number;
  className?: string;
}) {
  const navigate = useNavigate();
  const openGuide = useStudentGuide();
  return (
    <DropdownMenuContent
      side={side}
      align={align}
      sideOffset={sideOffset}
      className={className ?? 'w-64 rounded-2xl p-1.5 shadow-xl border border-slate-200 bg-white'}
    >
      <div className="flex items-center gap-2.5 p-2 text-left">
        <UserAvatar
          avatarUrl={user?.avatar_url}
          name={user?.name}
          initials={initials}
          size="h-9 w-9 shrink-0"
          color="bg-brand-100 text-brand-800 shadow-xs"
        />
        <div className="grid flex-1 text-left text-xs leading-tight min-w-0">
          <span className="truncate font-bold text-slate-800">{user?.name ?? 'Học viên'}</span>
          <span className="truncate text-xs text-slate-400 font-normal">
            {user?.email ?? 'hocvien@example.com'}
          </span>
        </div>
      </div>

      {user?.roles?.includes('admin') && (
        <DropdownMenuGroup>
          <DropdownMenuItem
            onClick={() => navigate('/admin')}
            className="cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-xs font-bold text-brand-700 bg-brand-50/80 hover:bg-brand-100 hover:text-brand-900 transition-colors"
          >
            <ShieldCheck className="size-4 text-brand-600" />
            <span>Trang quản trị (Admin)</span>
          </DropdownMenuItem>
        </DropdownMenuGroup>
      )}

      <DropdownMenuGroup>
        <DropdownMenuItem className="cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors">
          <Crown className="size-4 text-amber-500" />
          <span>Nâng cấp Pro</span>
        </DropdownMenuItem>
      </DropdownMenuGroup>

      <DropdownMenuGroup>
        <DropdownMenuItem
          onClick={() => navigate('/profile')}
          className="cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
        >
          <BadgeCheck className="size-4 text-slate-500" />
          <span>Tài khoản</span>
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => navigate('/settings')}
          className="cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
        >
          <Settings className="size-4 text-slate-500" />
          <span>Cài đặt</span>
        </DropdownMenuItem>
        <DropdownMenuItem className="cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors">
          <Bell className="size-4 text-slate-500" />
          <span>Thông báo</span>
        </DropdownMenuItem>
        {openGuide && (
          <DropdownMenuItem
            onClick={openGuide}
            className="cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition-colors"
          >
            <CircleHelp className="size-4 text-slate-500" />
            <span>Hướng dẫn sử dụng</span>
          </DropdownMenuItem>
        )}
      </DropdownMenuGroup>

      <DropdownMenuItem
        variant="destructive"
        onClick={onLogout}
        disabled={isLoggingOut}
        className="cursor-pointer gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 focus:bg-rose-50 focus:text-rose-700 transition-colors"
      >
        <LogOut className="size-4" />
        <span>Đăng xuất</span>
      </DropdownMenuItem>
    </DropdownMenuContent>
  );
}

export function StudentPageLayout({
  active,
  title: _title,
  children,
  footer,
  maxWidth = 'max-w-[1720px]',
  bgClassName = 'bg-[#f1f5f9]',
  sidebarContent,
  desktopHeader = true,
}: {
  active?: string;
  title?: string;
  children?: ReactNode;
  footer?: ReactNode;
  maxWidth?: string;
  bgClassName?: string;
  sidebarContent?: ReactNode;
  desktopHeader?: boolean;
}) {
  const [collapsed, toggleCollapsed] = useSidebarCollapsed();
  const sidebarToggleRef = useRef<HTMLButtonElement>(null);
  const toggleDesktopSidebar = () => {
    toggleCollapsed();
    requestAnimationFrame(() => sidebarToggleRef.current?.focus({ preventScroll: true }));
  };
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();
  const user = useMe().data;
  const logout = useLogout();
  const logoutNow = () =>
    logout.mutate(undefined, { onSettled: () => navigate('/', { replace: true }) });
  const initials = (user?.name ?? 'HV')
    .split(/\s+/)
    .map((part) => part[0])
    .slice(-2)
    .join('')
    .toUpperCase();
  // Đóng sidebar di động ngay lập tức khi người dùng chuyển sang màn hình desktop (>= 1024px)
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

  const nav = (mobile = false) => (
    <nav
      aria-label="Điều hướng chính"
      className={`flex flex-col gap-1 ${mobile ? '' : `student-sidebar-nav relative isolate px-2.5${collapsed ? ' my-auto shrink-0' : ''}`}`}
      data-collapsed={!mobile && collapsed ? 'true' : undefined}
    >
      {items.map((item) => {
        const link = (
          <Link
            to={item.to}
            aria-label={item.label}
            data-student-guide={item.to}
            onClick={() => mobile && setMobileOpen(false)}
            aria-current={active === item.to ? 'page' : undefined}
            className={`group relative flex h-11 w-full items-center font-medium transition-colors duration-150 overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-inset ${
              collapsed && !mobile
                ? `rounded-xl ${active === item.to ? 'bg-white text-brand-700 focus-visible:ring-brand-600' : 'text-white hover:bg-white/15 focus-visible:ring-white'}`
                : `rounded-lg focus-visible:ring-brand-600/40 ${active === item.to ? 'bg-brand-100 text-brand-800 font-semibold' : 'text-slate-600 hover:bg-brand-50 hover:text-brand-700'}`
            }`}
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center">
              <Icon name={item.icon} />
            </div>
            <span
              className={`whitespace-nowrap overflow-hidden transition-opacity duration-150 text-sm select-none ${
                collapsed && !mobile ? 'max-w-0 opacity-0' : 'max-w-[180px] opacity-100'
              }`}
            >
              {item.label}
            </span>
          </Link>
        );

        return (
          <div key={item.to} className="relative flex w-full items-center">
            <Tooltip disabled={!collapsed || mobile}>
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
    <div
      className={`min-h-screen ${bgClassName} text-slate-800 ${collapsed ? '[--student-sidebar-width:64px]' : '[--student-sidebar-width:244px]'}`}
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-brand-400"
      >
        Chuyển đến nội dung chính
      </a>
      <aside
        aria-label="Thanh điều hướng học viên"
        className={`fixed inset-y-0 left-0 z-40 hidden w-(--student-sidebar-width) flex-col overflow-hidden px-2.5 transition-[width,background-color] duration-250 ease-out motion-reduce:transition-none lg:flex ${collapsed ? 'bg-transparent' : 'bg-white'}`}
      >
        <div className={`flex h-[68px] shrink-0 items-center ${collapsed ? '' : 'mb-3'}`}>
          {collapsed ? (
            <Tooltip>
              <TooltipTrigger
                render={
                  <button
                    ref={sidebarToggleRef}
                    type="button"
                    aria-label="Mở rộng thanh bên"
                    aria-expanded={false}
                    aria-controls="student-desktop-navigation"
                    onClick={toggleDesktopSidebar}
                    className="group flex h-11 w-full cursor-pointer items-center justify-center rounded-lg text-brand-600 transition-colors hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-brand-600"
                  >
                    <span className="flex size-11 items-center justify-center group-hover:hidden group-focus-visible:hidden touch-coarse:hidden">
                      <BrandMark className="size-8" />
                    </span>
                    <Icon
                      name="left_panel_open"
                      className="hidden group-hover:block group-focus-visible:block touch-coarse:block"
                    />
                  </button>
                }
              />
              <TooltipContent side="right" sideOffset={8}>
                Mở rộng thanh bên
              </TooltipContent>
            </Tooltip>
          ) : (
            <>
              <Link
                to="/home"
                aria-label="SoftSkill AI - Trang chủ"
                className="flex min-w-0 flex-1 items-center overflow-hidden rounded-lg text-brand-600 focus-visible:outline-2 focus-visible:outline-brand-600"
              >
                <span className="flex size-11 shrink-0 items-center justify-center">
                  <BrandMark className="size-8" />
                </span>
                <span className="truncate whitespace-nowrap text-base font-bold tracking-tight">
                  SoftSkill AI
                </span>
              </Link>

              <Tooltip>
                <TooltipTrigger
                  render={
                    <button
                      type="button"
                      aria-label="Thu gọn thanh bên"
                      aria-expanded={true}
                      aria-controls="student-desktop-navigation"
                      ref={sidebarToggleRef}
                      onClick={toggleDesktopSidebar}
                      className="ml-auto mr-0.5 flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-brand-50 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600"
                    >
                      <Icon name="left_panel_close" />
                    </button>
                  }
                />
                <TooltipContent side="bottom" sideOffset={8}>
                  Thu gọn thanh bên
                </TooltipContent>
              </Tooltip>
            </>
          )}
        </div>

        <div
          id="student-desktop-navigation"
          className={`min-h-0 flex-1 overflow-y-auto overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${sidebarContent == null ? '-mx-2.5' : ''} ${collapsed && sidebarContent == null ? 'flex flex-col' : ''}`}
        >
          {sidebarContent ?? nav()}
        </div>

        <div className={`mt-auto shrink-0 py-3 ${collapsed ? '' : 'border-t border-slate-200/80'}`}>
          <DropdownMenu modal={false}>
            <Tooltip disabled={!collapsed}>
              <TooltipTrigger
                render={
                  <DropdownMenuTrigger
                    aria-label="Menu tài khoản"
                    data-student-guide="account"
                    className="group relative flex h-11 w-full items-center rounded-lg overflow-hidden text-left transition-colors hover:bg-slate-100 active:bg-slate-200/80 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-brand-500/20"
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center">
                      <UserAvatar
                        avatarUrl={user?.avatar_url}
                        name={user?.name}
                        initials={initials}
                        size="h-8 w-8 shrink-0"
                        color="bg-brand-100 text-brand-800 shadow-xs"
                      />
                    </div>
                    <div
                      className={`grid flex-1 text-left text-xs leading-tight min-w-0 overflow-hidden transition-opacity duration-150 ${
                        collapsed ? 'max-w-0 opacity-0' : 'opacity-100 pl-1 pr-5'
                      }`}
                    >
                      <span className="truncate font-bold text-slate-800">
                        {user?.name ?? 'Học viên'}
                      </span>
                      <span className="truncate text-xs text-slate-400 font-normal">
                        {user?.email ?? 'hocvien@example.com'}
                      </span>
                    </div>
                    <div
                      className={`absolute right-1 top-1/2 -translate-y-1/2 flex items-center justify-center transition-all duration-200 ease-in-out ${
                        collapsed
                          ? 'opacity-0 scale-75 pointer-events-none'
                          : 'opacity-100 scale-100'
                      }`}
                    >
                      <ChevronsUpDown className="size-4 text-slate-400 group-hover:text-slate-600 transition-colors" />
                    </div>
                  </DropdownMenuTrigger>
                }
              />
              <TooltipContent side="right" sideOffset={14}>
                {user?.name ?? 'Học viên'}
              </TooltipContent>
            </Tooltip>

            <UserDropdownMenuContent
              user={user}
              initials={initials}
              onLogout={logoutNow}
              isLoggingOut={logout.isPending}
              side="right"
              align="end"
              sideOffset={14}
            />
          </DropdownMenu>
        </div>
      </aside>

      <div className="bg-inherit transition-[padding-left] duration-250 ease-out motion-reduce:transition-none lg:pl-(--student-sidebar-width)">
        <header
          className={`fixed inset-x-0 top-0 z-40 flex h-[68px] items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 shadow-sm backdrop-blur-xl transition-[left] duration-250 ease-out motion-reduce:transition-none sm:px-6 lg:left-(--student-sidebar-width) lg:border-0 lg:bg-inherit lg:px-8 lg:shadow-none lg:backdrop-blur-none ${desktopHeader ? '' : 'lg:hidden'}`}
        >
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              aria-label="Mở điều hướng"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-ink-1 hover:bg-brand-50 touch-manipulation cursor-pointer lg:hidden"
            >
              <Icon name="menu" className="size-[22px]" />
            </button>
            <label className="student-glass-search relative hidden w-full max-w-2xl lg:block">
              <Icon
                name="search"
                className="absolute left-3.5 top-1/2 -translate-y-1/2 size-[19px] text-[#28676a]"
              />
              <input
                aria-label="Tìm kiếm"
                placeholder="Tìm kỹ năng, lộ trình học, bài tập thực hành..."
                className="h-10 w-full rounded-full bg-transparent pl-10 pr-4 text-sm text-[#173e40] outline-none placeholder:text-[#426568]"
              />
            </label>
            <Link to="/home" className="flex min-w-0 items-center gap-2 text-ink-1 lg:hidden">
              <BrandMark className="size-9 shrink-0" />
              <span className="truncate font-bold text-brand-600">
                SoftSkill <span className="text-brand-600">AI</span>
              </span>
            </Link>
          </div>
          <div className="ml-3 flex shrink-0 items-center gap-2 sm:gap-4">
            <StudentNotificationBell userId={user?.id} />
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger
                aria-label="Menu tài khoản"
                data-student-guide="account"
                className="group flex items-center gap-2 rounded-xl p-1 sm:p-1.5 transition-colors hover:bg-slate-100 active:bg-slate-200/80 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-brand-500/20 touch-manipulation lg:size-11 lg:justify-center lg:rounded-full"
              >
                <UserAvatar
                  avatarUrl={user?.avatar_url}
                  name={user?.name}
                  initials={initials}
                  color="bg-brand-100 text-brand-800 shadow-xs"
                  size="h-8 w-8 shrink-0"
                />
                <span className="hidden max-w-36 truncate text-sm font-semibold text-slate-800 md:block lg:hidden">
                  {user?.name ?? 'Học viên'}
                </span>
                <ChevronsUpDown className="size-3.5 text-slate-400 group-hover:text-slate-600 transition-colors hidden sm:block lg:hidden shrink-0" />
              </DropdownMenuTrigger>

              <UserDropdownMenuContent
                user={user}
                initials={initials}
                onLogout={logoutNow}
                isLoggingOut={logout.isPending}
                side="bottom"
                align="end"
                sideOffset={8}
              />
            </DropdownMenu>
          </div>
        </header>

        {/* Mobile Navigation Sidebar Drawer (Trượt từ bên trái) */}
        <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
          <SheetContent
            side="left"
            showCloseButton={false}
            className="w-[290px] sm:w-[320px] p-0 gap-0 bg-white border-r border-slate-200/90 shadow-2xl flex flex-col lg:hidden"
          >
            <SheetHeader className="h-[68px] flex-row items-center justify-between border-b border-slate-200/80 px-4 py-0 shrink-0">
              <Link
                to="/home"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2.5 text-ink-1"
              >
                <BrandMark className="h-8 w-8 shrink-0" />
                <span className="text-[16px] font-extrabold tracking-tight text-brand-600">
                  SoftSkill <span className="text-brand-600">AI</span>
                </span>
              </Link>
              <SheetTitle className="sr-only">Menu điều hướng</SheetTitle>
              <SheetDescription className="sr-only">
                Danh mục điều hướng chính trên di động
              </SheetDescription>
              <SheetClose
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition-all duration-300 hover:bg-slate-200 hover:text-brand-700 touch-manipulation cursor-pointer"
                aria-label="Thu gọn thanh bên"
                title="Thu gọn thanh bên"
              >
                <Icon name="left_panel_close" className="size-[18px]" />
              </SheetClose>
            </SheetHeader>

            <div className="flex-1 overflow-y-auto px-3 py-3">{nav(true)}</div>

            <div className="mt-auto border-t border-slate-200/80 p-3 shrink-0">
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger
                  aria-label="Menu tài khoản"
                  data-student-guide="account"
                  className="group flex h-11 w-full items-center rounded-xl overflow-hidden text-left transition-colors hover:bg-slate-100 active:bg-slate-200/80 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-brand-500/20 px-1"
                >
                  <div className="flex h-11 w-10 shrink-0 items-center justify-center">
                    <UserAvatar
                      avatarUrl={user?.avatar_url}
                      name={user?.name}
                      initials={initials}
                      size="h-8 w-8 shrink-0"
                      color="bg-brand-100 text-brand-800 shadow-xs"
                    />
                  </div>
                  <div className="grid flex-1 text-left text-xs leading-tight min-w-0 pl-2">
                    <span className="truncate font-bold text-slate-800">
                      {user?.name ?? 'Học viên'}
                    </span>
                    <span className="truncate text-xs text-slate-400 font-normal">
                      {user?.email ?? 'hocvien@example.com'}
                    </span>
                  </div>
                  <ChevronsUpDown className="size-4 text-slate-400 group-hover:text-slate-600 transition-colors shrink-0 ml-auto mr-1" />
                </DropdownMenuTrigger>

                <UserDropdownMenuContent
                  user={user}
                  initials={initials}
                  onLogout={() => {
                    setMobileOpen(false);
                    logoutNow();
                  }}
                  isLoggingOut={logout.isPending}
                  side="top"
                  align="center"
                  sideOffset={8}
                  className="w-[266px] sm:w-[296px] rounded-2xl p-1.5 shadow-xl border border-slate-200 bg-white z-[60]"
                />
              </DropdownMenu>
            </div>
          </SheetContent>
        </Sheet>

        <main
          id="main-content"
          tabIndex={-1}
          className={`mx-auto ${maxWidth} ps-[max(1rem,env(safe-area-inset-left,0px))] pe-[max(1rem,env(safe-area-inset-right,0px))] pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] pt-[84px] sm:px-6 lg:px-8 lg:pb-10 outline-none ${desktopHeader ? '' : 'lg:pt-6'}`}
        >
          {children}
        </main>
        {footer}
      </div>
    </div>
  );
}
