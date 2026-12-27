import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Bell,
  Bot,
  BookOpenCheck,
  Brain,
  Briefcase,
  Check,
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Circle,
  ClipboardCheck,
  ClipboardList,
  Clock,
  Download,
  Eye,
  EyeOff,
  FastForward,
  FileCheck,
  Pencil,
  FileText,
  Flame,
  Gauge,
  Gift,
  GitBranch,
  Globe,
  Heart,
  HelpCircle,
  History,
  Home,
  Info,
  Key,
  Languages,
  LayoutGrid,
  Lightbulb,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Maximize2,
  Menu,
  Minimize2,
  MessageCircle,
  MessagesSquare,
  Mic,
  MicOff,
  Minus,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  PhoneOff,
  Play,
  Plus,
  Presentation,
  RotateCw,
  Search,
  Send,
  Sparkles,
  Speech,
  Star,
  Subtitles,
  ThumbsUp,
  TrendingUp,
  Trophy,
  Upload,
  User,
  UserCheck,
  UserPlus,
  Users,
  Video,
  VideoOff,
  Volume2,
  Wifi,
  WifiOff,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

type LucideIconComponent = React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;

const icons: Record<string, LucideIconComponent> = {
  accessibility_new: UserCheck,
  add: Plus,
  arrow_back: ArrowLeft,
  arrow_forward: ArrowRight,
  assignment: ClipboardList,
  auto_awesome: Sparkles,
  bolt: Zap,
  book: BookOpenCheck,
  call_end: PhoneOff,
  category: LayoutGrid,
  center_focus_strong: TargetIcon,
  chat: MessageCircle,
  chat_bubble: MessageCircle,
  chat_bubble_outline: MessageCircle,
  check: Check,
  check_circle: CheckCircle2,
  checklist: CheckSquare,
  chevron_left: ChevronLeft,
  chevron_right: ChevronRight,
  close: X,
  closed_caption: Subtitles,
  cloud_upload: Upload,
  co_present: Presentation,
  description: FileText,
  download: Download,
  edit: Pencil,
  edit_note: FileText,
  edit_square: FileText,
  emoji_events: Trophy,
  error: AlertCircle,
  expand_less: ChevronUp,
  expand_more: ChevronDown,
  fact_check: ClipboardCheck,
  favorite: Heart,
  first_page: FastForward,
  flag: Award,
  format_quote: MessageCircle,
  forum: MessagesSquare,
  fullscreen: Maximize2,
  fullscreen_exit: Minimize2,
  graphic_eq: Volume2,
  grid_view: LayoutGrid,
  groups: Users,
  headphones: Volume2,
  help_outline: HelpCircle,
  history: History,
  home: Home,
  info: Info,
  left_panel_close: PanelLeftClose,
  left_panel_open: PanelLeftOpen,
  lightbulb: Lightbulb,
  local_fire_department: Flame,
  local_fire_department_filled: Flame,
  lock: Lock,
  lock_reset: Key,
  login: LogIn,
  logout: LogOut,
  mail: Mail,
  mark_email_read: Mail,
  menu: Menu,
  mic: Mic,
  mic_none: Mic,
  mic_off: MicOff,
  military_tech: Award,
  more_horiz: MoreHorizontal,
  motion_photos_off: EyeOff,
  motion_photos_on: Eye,
  notes: FileText,
  notifications: Bell,
  pause: Pause,
  people: Users,
  person: User,
  person_add: UserPlus,
  picture_as_pdf: FileText,
  play_arrow: Play,
  present_to_all: Presentation,
  progress_activity: Loader2,
  psychology: Brain,
  public: Globe,
  radio_button_unchecked: Circle,
  record_voice_over: Speech,
  redeem: Gift,
  refresh: RotateCw,
  remove: Minus,
  route: GitBranch,
  schedule: Clock,
  school: Award,
  search: Search,
  send: Send,
  slideshow: Presentation,
  smart_toy: Bot,
  speed: Gauge,
  stars: Star,
  subtitles: Subtitles,
  swap_horiz: ArrowRight,
  task_alt: FileCheck,
  thumb_up: ThumbsUp,
  timer: Clock,
  tips_and_updates: Lightbulb,
  translate: Languages,
  trending_up: TrendingUp,
  verified: CheckCircle2,
  verified_user: CheckCircle2,
  videocam: Video,
  videocam_off: VideoOff,
  visibility: Eye,
  visibility_off: EyeOff,
  warning: AlertTriangle,
  wifi: Wifi,
  wifi_off: WifiOff,
  work: Briefcase,
  workspace_premium: Award,
  zoom_in: ZoomIn,
  zoom_out: ZoomOut,
};

function TargetIcon({ className = '' }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={className}
    >
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  );
}

export function AppIcon({ name, className = '' }: { name: string; className?: string }) {
  const IconComponent = icons[name] ?? HelpCircle;
  return <IconComponent aria-hidden={true} className={`inline-flex shrink-0 ${className}`} />;
}

export function StreakFlameIcon({
  className = '',
  active = true,
  animated = true,
}: {
  className?: string;
  active?: boolean;
  animated?: boolean;
}) {
  const id = useId();
  const ref = useRef<SVGSVGElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || !active || !animated) return;

    let visible = typeof IntersectionObserver === 'undefined';
    const update = () => setPlaying(visible && !document.hidden);
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            update();
          });

    observer?.observe(element);
    document.addEventListener('visibilitychange', update);
    update();
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', update);
    };
  }, [active, animated]);

  const bright = active ? '#ffe35a' : '#e4e9ed';
  const middle = active ? '#ff941f' : '#b9c6cf';
  const deep = active ? '#df331c' : '#8194a3';

  return (
    <svg
      ref={ref}
      aria-hidden="true"
      viewBox="0 0 64 72"
      className={`streak-brand-flame block shrink-0 overflow-visible ${className}`}
      data-playing={active && animated && playing ? 'true' : 'false'}
    >
      <defs>
        <linearGradient id={`${id}-outer`} x1=".35" y1="0" x2=".6" y2="1">
          <stop stopColor={bright} />
          <stop offset=".38" stopColor={middle} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
        <linearGradient id={`${id}-inner`} x1=".15" y1="0" x2=".85" y2="1">
          <stop stopColor={deep} />
          <stop offset=".47" stopColor={middle} />
          <stop offset="1" stopColor={bright} />
        </linearGradient>
      </defs>
      <g className="streak-brand-flame-outer">
        <path
          d="M30 2 C31 15 17 21 15 36 C9 32 9 27 10 23 C2 31 0 42 4 54 C8 64 18 70 31 70 C46 70 57 61 60 49 C64 34 56 23 48 17 C50 30 44 33 43 37 C46 23 40 12 30 2Z"
          fill={`url(#${id}-outer)`}
        />
        <path
          d="M31 3 C35 20 19 25 20 40 C14 37 12 32 12 27 C8 40 11 53 21 62 C25 66 28 68 32 69 C13 69 3 55 5 40 C6 31 9 27 10 23 C10 32 13 34 15 36 C17 21 31 14 30 2Z"
          fill={`url(#${id}-inner)`}
          opacity=".92"
        />
      </g>
      <g className="streak-brand-flame-inner">
        <path
          d="M47 20 C54 35 48 42 44 51 C43 54 40 60 40 65 C51 60 58 50 57 39 C56 32 52 25 47 20Z"
          fill={bright}
          opacity=".62"
        />
        <path
          d="M32 23 C30 34 24 38 20 45 C15 54 21 63 31 65 C42 65 50 57 46 47 C43 41 36 35 32 23Z"
          fill={bright}
          opacity=".74"
        />
      </g>
    </svg>
  );
}

export function GoldTrophyIcon({ className = 'size-10' }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" className={className}>
      <path
        d="M19 9H8c-2 0-3 1.5-3 3.5C5 24 12 32 23 33l-1-5C15 27 10 21 9 13h10Zm26 0h11c2 0 3 1.5 3 3.5C59 24 52 32 41 33l1-5c7-1 12-7 13-15H45Z"
        fill="#ffb719"
      />
      <path d="M24 29c-2 2-5 2-8 1l4 4 6 1Zm16 0c2 2 5 2 8 1l-4 4-6 1Z" fill="#d98102" />
      <path d="M28 35h8v8c0 6 3 9 10 12H18c7-3 10-6 10-12Z" fill="#e99a09" />
      <path d="M32 35h4v8c0 6 3 9 10 12H29c5-3 5-7 5-12Z" fill="#ffd14a" />
      <path d="M17 7h30v6c0 14-6 25-15 25S17 27 17 13Z" fill="#ffbd1b" />
      <path d="M17 8h6v6c0 12 3 20 8 24-8-1-14-11-14-25Z" fill="#d98a04" />
      <path d="M40 9h4v4c0 10-4 19-10 23 5-7 6-14 6-23Z" fill="#ffe06b" />
      <rect x="15" y="5" width="34" height="4" rx="1.5" fill="#ffca35" />
      <path d="M19 5h5v4h-5zm19 0h3v4h-3z" fill="#e99a09" />
      <path d="M29 5h4v4h-4zm15 0h2v4h-2z" fill="#ffeb8c" />
      <path d="M16 53h32v3H16z" fill="#ffbe26" />
      <path d="M19 53h5v3h-5zm20 0h5v3h-5z" fill="#d78a07" />
      <path d="M14 55h36v6H14z" fill="#343b49" />
      <path d="M17 55h4v6h-4zm27 0h3v6h-3z" fill="#4c5565" />
      <rect x="22" y="56" width="20" height="4" rx=".5" fill="#f5d79a" />
      <path d="M12 61h40v2H12z" fill="#272e39" />
    </svg>
  );
}
