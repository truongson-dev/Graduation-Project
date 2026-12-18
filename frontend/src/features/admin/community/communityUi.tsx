import { FileText, MessageCircle, Repeat2 } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import type { AdminCommunityAuthor, AdminCommunityPost } from '../api/adminCommunity';

export const REASON_OPTIONS = [
  { value: 'spam', label: 'Spam / quảng cáo' },
  { value: 'harassment', label: 'Quấy rối / bắt nạt' },
  { value: 'hate', label: 'Ngôn từ thù ghét' },
  { value: 'misinformation', label: 'Thông tin sai lệch' },
  { value: 'nsfw', label: 'Nội dung không phù hợp' },
  { value: 'other', label: 'Lý do khác' },
];

export const REPORT_STATUS_OPTIONS = [
  { value: 'pending', label: 'Chờ xử lý' },
  { value: 'resolved', label: 'Đã xử lý' },
  { value: 'dismissed', label: 'Đã bỏ qua' },
  { value: 'all', label: 'Tất cả' },
];

export const POST_STATUS_CONFIG: Record<
  string,
  { label: string; className: string; dotClassName: string }
> = {
  published: {
    label: 'Đang xuất bản',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    dotClassName: 'bg-emerald-500',
  },
  archived: {
    label: 'Đã ẩn tạm',
    className: 'border-amber-200 bg-amber-50 text-amber-700',
    dotClassName: 'bg-amber-500',
  },
  removed: {
    label: 'Đã gỡ',
    className: 'border-rose-200 bg-rose-50 text-rose-700',
    dotClassName: 'bg-rose-500',
  },
  deleted: {
    label: 'Tác giả đã xóa',
    className: 'border-slate-200 bg-slate-100 text-slate-600',
    dotClassName: 'bg-slate-400',
  },
};

export const REPORT_STATUS_CONFIG: Record<string, { label: string; className: string }> = {
  pending: {
    label: 'Chờ xử lý',
    className: 'border-amber-200 bg-amber-50 text-amber-700',
  },
  resolved: {
    label: 'Đã xử lý',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  dismissed: {
    label: 'Đã bỏ qua',
    className: 'border-slate-200 bg-slate-100 text-slate-600',
  },
};

export function getPostStatusConfig(status: string) {
  return (
    POST_STATUS_CONFIG[status] ?? {
      label: status,
      className: 'border-slate-200 bg-slate-50 text-slate-600',
      dotClassName: 'bg-slate-400',
    }
  );
}

export function getReportStatusConfig(status: string) {
  return (
    REPORT_STATUS_CONFIG[status] ?? {
      label: status,
      className: 'border-slate-200 bg-slate-50 text-slate-600',
    }
  );
}

export function formatCommunityDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('vi-VN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function getAuthorInitials(name: string | undefined): string {
  if (!name) return 'TV';
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .slice(-2)
      .join('')
      .toUpperCase() || 'TV'
  );
}

export function PostStatusBadge({ status }: { status: string }) {
  const config = getPostStatusConfig(status);

  return (
    <Badge
      variant="outline"
      className={`gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium shadow-2xs ${config.className}`}
    >
      <span className={`size-1.5 shrink-0 rounded-full ${config.dotClassName}`} />
      <span>{config.label}</span>
    </Badge>
  );
}

export function ReportStatusBadge({ status }: { status: string }) {
  const config = getReportStatusConfig(status);

  return (
    <Badge
      variant="outline"
      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${config.className}`}
    >
      {config.label}
    </Badge>
  );
}

export function CommunityAuthorBlock({
  author,
  compact = false,
}: {
  author: AdminCommunityAuthor | null;
  compact?: boolean;
}) {
  const name = author?.name ?? 'Thành viên SoftSkill';

  return (
    <div className="flex min-w-0 items-center gap-3 py-0.5">
      <Avatar className={`${compact ? 'size-8' : 'size-9'} shrink-0 ring-1 ring-slate-200`}>
        <AvatarImage src={author?.avatar_url ?? undefined} alt={name} />
        <AvatarFallback className="bg-blue-100 text-xs font-black text-blue-700">
          {getAuthorInitials(author?.name)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-slate-900 transition-colors group-hover:text-blue-700">
          {name}
        </p>
        {author?.username && <p className="truncate text-xs text-slate-400">@{author.username}</p>}
      </div>
    </div>
  );
}

export type CommunityPostKind = 'post' | 'reply' | 'repost';

export const POST_KIND_CONFIG: Record<
  CommunityPostKind,
  { label: string; className: string; icon: typeof FileText }
> = {
  post: {
    label: 'Bài viết gốc',
    className: 'border-slate-200 bg-slate-50 text-slate-600',
    icon: FileText,
  },
  reply: {
    label: 'Bình luận',
    className: 'border-blue-200 bg-blue-50 text-blue-700',
    icon: MessageCircle,
  },
  repost: {
    label: 'Bài viết đăng lại',
    className: 'border-violet-200 bg-violet-50 text-violet-700',
    icon: Repeat2,
  },
};

export function getPostKind(
  post: Pick<AdminCommunityPost, 'repost_of_id' | 'parent_id' | 'depth'>,
): CommunityPostKind {
  if (post.repost_of_id !== null && post.repost_of_id !== undefined) {
    return 'repost';
  }
  if (post.parent_id !== null || post.depth > 0) {
    return 'reply';
  }
  return 'post';
}

export function getPostKindLabel(
  post: Pick<AdminCommunityPost, 'repost_of_id' | 'parent_id' | 'depth'>,
): string {
  return POST_KIND_CONFIG[getPostKind(post)].label;
}

export function PostKindBadge({ post }: { post: AdminCommunityPost }) {
  const config = POST_KIND_CONFIG[getPostKind(post)];
  const KindIcon = config.icon;

  return (
    <Badge
      variant="outline"
      className={`gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${config.className}`}
    >
      <KindIcon className="size-2.5 shrink-0" aria-hidden="true" />
      {config.label}
    </Badge>
  );
}

export function PostBadges({ post }: { post: AdminCommunityPost }) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <PostKindBadge post={post} />
      {post.topic_tag && (
        <Badge
          variant="secondary"
          className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600"
        >
          #{post.topic_tag.name}
        </Badge>
      )}
    </div>
  );
}
