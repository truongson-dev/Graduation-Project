import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Flag,
  Heart,
  Loader2,
  MessageCircle,
  MessageSquare,
  Repeat2,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/core/utils/cn';
import type { AdminCommunityPost, AdminCommunityReport } from '../api/adminCommunity';
import { useAdminCommunityPostContext } from '../api/adminCommunity';
import {
  PostKindBadge,
  PostStatusBadge,
  ReportStatusBadge,
  formatCommunityDateTime,
  getAuthorInitials,
  getPostKind,
  getPostKindLabel,
} from './communityUi';

export interface CommunityPostDetailDrawerProps {
  isOpen: boolean;
  post: AdminCommunityPost | null;
  reports?: AdminCommunityReport[];
  onClose: () => void;
  onPostAction: (post: AdminCommunityPost, action: 'hide' | 'remove' | 'restore') => void;
  onDismissReport?: (report: AdminCommunityReport) => void;
}

const THIN_SCROLLBAR =
  '[scrollbar-width:thin] [scrollbar-color:#cbd5e1_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300';

const FULL_BLEED_DIVIDER =
  '-mx-5 flex items-center justify-between gap-3 border-t border-slate-100 px-5 py-2.5 sm:-mx-7 sm:px-7';

function ThreadBubbleItem({
  post,
  highlighted = false,
  annotation,
  showKind = false,
  connector = false,
}: {
  post: AdminCommunityPost;
  highlighted?: boolean;
  annotation?: string;
  showKind?: boolean;
  connector?: boolean;
}) {
  const isRepostWithoutBody =
    post.repost_of_id !== null && post.repost_of_id !== undefined && !post.body?.trim();
  const authorName = post.author?.name ?? 'Thành viên SoftSkill';

  return (
    <article className="relative flex gap-2.5">
      {connector && (
        <span
          aria-hidden="true"
          className="absolute top-9 bottom-[-16px] left-[15px] w-0.5 rounded-full bg-slate-200"
        />
      )}
      <Avatar className="size-8 shrink-0 ring-1 ring-slate-200">
        <AvatarImage src={post.author?.avatar_url ?? undefined} alt={authorName} />
        <AvatarFallback className="bg-emerald-100 text-[10px] font-black text-emerald-700">
          {getAuthorInitials(post.author?.name)}
        </AvatarFallback>
      </Avatar>

      <div className="min-w-0 flex-1 pb-1.5">
        <div
          className={cn(
            'inline-block max-w-full rounded-2xl px-3.5 py-2 transition-colors',
            highlighted ? 'bg-blue-50 ring-1 ring-blue-200' : 'bg-slate-100/85',
          )}
        >
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="text-xs font-bold text-slate-900">{authorName}</span>
            {post.author?.headline && (
              <span className="hidden text-[11px] text-slate-400 sm:inline">
                · {post.author.headline}
              </span>
            )}
            <span className="text-[11px] font-normal text-slate-400">
              · {formatCommunityDateTime(post.created_at)}
            </span>
            {showKind && <PostKindBadge post={post} />}
            {highlighted && (
              <Badge
                variant="outline"
                className="gap-1 rounded-full border-blue-300 bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700"
              >
                <Eye className="size-2.5" aria-hidden="true" />
                Đang xem
              </Badge>
            )}
            {annotation && (
              <Badge
                variant="outline"
                className="rounded-full border-violet-200 bg-violet-50 px-2 py-0.5 text-[10px] font-bold text-violet-700"
              >
                {annotation}
              </Badge>
            )}
            {post.is_hidden_by_author && (
              <Badge
                variant="outline"
                className="rounded-full border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700"
              >
                Tác giả đã ẩn
              </Badge>
            )}
            {post.status !== 'published' && <PostStatusBadge status={post.status} />}
          </div>

          {isRepostWithoutBody ? (
            <p className="mt-0.5 flex items-center gap-1.5 text-xs italic text-slate-500">
              <Repeat2 className="size-3.5 shrink-0 text-violet-500" aria-hidden="true" />
              Bài đăng lại không có nội dung văn bản riêng.
            </p>
          ) : (
            <p className="mt-0.5 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-slate-800">
              {post.body?.trim() || '(Không có nội dung văn bản)'}
            </p>
          )}
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-3 px-2 text-[11px] font-medium text-slate-500 tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Heart className="size-3.5 text-rose-500" aria-hidden="true" />
            {post.likes_count}
          </span>
          <span className="inline-flex items-center gap-1">
            <MessageCircle className="size-3.5 text-slate-500" aria-hidden="true" />
            {post.replies_count}
          </span>
          <span className="inline-flex items-center gap-1">
            <Repeat2 className="size-3.5 text-violet-500" aria-hidden="true" />
            {post.reposts_count}
          </span>
          {post.topic_tag && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
              #{post.topic_tag.name}
            </span>
          )}
          {post.pending_reports_count > 0 && (
            <span className="inline-flex items-center gap-1 font-semibold text-rose-600">
              <Flag className="size-3.5" aria-hidden="true" />
              {post.pending_reports_count} báo cáo chờ
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

type CommentSort = 'newest' | 'oldest';

function sortComments(comments: AdminCommunityPost[], sort: CommentSort): AdminCommunityPost[] {
  return [...comments].sort((a, b) => {
    const timeA = a.created_at ? Date.parse(a.created_at) : 0;
    const timeB = b.created_at ? Date.parse(b.created_at) : 0;
    if (timeA !== timeB) {
      return sort === 'newest' ? timeB - timeA : timeA - timeB;
    }
    return sort === 'newest' ? b.id - a.id : a.id - b.id;
  });
}

function CommentBranch({
  comment,
  childrenByParent,
  sort,
  level,
  expandedIds,
  onToggle,
}: {
  comment: AdminCommunityPost;
  childrenByParent: Map<number, AdminCommunityPost[]>;
  sort: CommentSort;
  level: number;
  expandedIds: Record<number, boolean>;
  onToggle: (commentId: number) => void;
}) {
  const children = sortComments(childrenByParent.get(comment.id) ?? [], sort);
  const isExpanded = Boolean(expandedIds[comment.id]);
  const hasChildren = children.length > 0;
  const showTreeConnectors = level >= 2;

  return (
    <div>
      <ThreadBubbleItem post={comment} />

      {hasChildren && !isExpanded && (
        <div className="ml-[42px] pb-1">
          <button
            type="button"
            onClick={() => onToggle(comment.id)}
            aria-expanded={false}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-1.5 py-0.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <ChevronDown className="size-3.5 text-slate-500" aria-hidden="true" />
            <span>Xem {children.length} câu trả lời</span>
          </button>
        </div>
      )}

      {hasChildren && isExpanded && !showTreeConnectors && (
        <div className="ml-[42px]">
          {children.map((child) => (
            <CommentBranch
              key={child.id}
              comment={child}
              childrenByParent={childrenByParent}
              sort={sort}
              level={level + 1}
              expandedIds={expandedIds}
              onToggle={onToggle}
            />
          ))}
        </div>
      )}

      {hasChildren && isExpanded && showTreeConnectors && (
        <div className="relative ml-[15px] pl-[27px]">
          {children.map((child, index) => {
            const isLast = index === children.length - 1;
            return (
              <div key={child.id} className="relative">
                {!isLast && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 bottom-0 -left-[27px] w-0.5 bg-slate-200"
                  />
                )}
                <span
                  aria-hidden="true"
                  className="absolute top-0 -left-[27px] h-[17px] w-[24px] rounded-bl-xl border-b-2 border-l-2 border-slate-200"
                />
                <CommentBranch
                  comment={child}
                  childrenByParent={childrenByParent}
                  sort={sort}
                  level={level + 1}
                  expandedIds={expandedIds}
                  onToggle={onToggle}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function CommentThreadList({
  comments,
  emptyText,
}: {
  comments: AdminCommunityPost[];
  emptyText: string;
}) {
  const [sort, setSort] = useState<CommentSort>('newest');
  const [visibleCount, setVisibleCount] = useState(5);
  const [expandedIds, setExpandedIds] = useState<Record<number, boolean>>({});

  const commentIds = new Set(comments.map((comment) => comment.id));
  const childrenByParent = new Map<number, AdminCommunityPost[]>();

  for (const comment of comments) {
    if (comment.parent_id !== null && commentIds.has(comment.parent_id)) {
      const siblings = childrenByParent.get(comment.parent_id) ?? [];
      siblings.push(comment);
      childrenByParent.set(comment.parent_id, siblings);
    }
  }

  const topLevelComments = sortComments(
    comments.filter((comment) => comment.parent_id === null || !commentIds.has(comment.parent_id)),
    sort,
  );
  const visibleComments = topLevelComments.slice(0, visibleCount);
  const remainingCount = topLevelComments.length - visibleComments.length;

  const toggleExpanded = (commentId: number) => {
    setExpandedIds((current) => ({ ...current, [commentId]: !current[commentId] }));
  };

  return (
    <section aria-label="Bình luận trong nội dung">
      <div className={FULL_BLEED_DIVIDER}>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
          <MessageCircle className="size-3.5 text-blue-700" aria-hidden="true" />
          <span>{comments.length} bình luận</span>
        </div>
        {comments.length > 0 && (
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as CommentSort)}
            aria-label="Sắp xếp bình luận"
            className="cursor-pointer rounded-lg px-2 py-1 text-xs font-bold text-slate-600 outline-none transition-colors hover:bg-slate-100"
          >
            <option value="newest">Mới nhất</option>
            <option value="oldest">Cũ nhất</option>
          </select>
        )}
      </div>

      <div className="pt-3">
        {comments.length === 0 ? (
          <p className="rounded-2xl bg-slate-50 px-4 py-5 text-center text-xs text-slate-500">
            {emptyText}
          </p>
        ) : (
          <div className="space-y-3">
            {visibleComments.map((comment) => (
              <CommentBranch
                key={comment.id}
                comment={comment}
                childrenByParent={childrenByParent}
                sort={sort}
                level={1}
                expandedIds={expandedIds}
                onToggle={toggleExpanded}
              />
            ))}
            {remainingCount > 0 && (
              <button
                type="button"
                onClick={() => setVisibleCount((count) => count + 5)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-1.5 py-0.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                <ChevronDown className="size-3.5 text-slate-500" aria-hidden="true" />
                <span>Xem thêm {Math.min(5, remainingCount)} bình luận</span>
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function RepostList({ reposts }: { reposts: AdminCommunityPost[] }) {
  const [visibleCount, setVisibleCount] = useState(3);
  const visibleReposts = reposts.slice(0, visibleCount);
  const remainingCount = reposts.length - visibleReposts.length;

  if (reposts.length === 0) return null;

  return (
    <section aria-label="Bài đăng lại">
      <div className={FULL_BLEED_DIVIDER}>
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
          <Repeat2 className="size-3.5 text-violet-500" aria-hidden="true" />
          <span>{reposts.length} bài đăng lại</span>
        </div>
      </div>

      <div className="divide-y divide-slate-100 pt-1">
        {visibleReposts.map((repost) => {
          const authorName = repost.author?.name ?? 'Thành viên SoftSkill';
          return (
            <div key={repost.id} className="flex items-start gap-2.5 py-2.5">
              <Avatar className="size-8 shrink-0 ring-1 ring-slate-200">
                <AvatarImage src={repost.author?.avatar_url ?? undefined} alt={authorName} />
                <AvatarFallback className="bg-violet-100 text-[10px] font-black text-violet-700">
                  {getAuthorInitials(repost.author?.name)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                  <span className="truncate text-xs font-bold text-slate-900">{authorName}</span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    · {formatCommunityDateTime(repost.created_at)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                    <Repeat2 className="size-3 text-violet-500" aria-hidden="true" />
                    Đã đăng lại
                  </span>
                  {repost.pending_reports_count > 0 && (
                    <span className="text-[11px] font-semibold text-rose-600">
                      · {repost.pending_reports_count} báo cáo chờ
                    </span>
                  )}
                  {repost.is_hidden_by_author && (
                    <span className="text-[11px] font-semibold text-amber-700">
                      · Tác giả đã ẩn
                    </span>
                  )}
                  {repost.status !== 'published' && <PostStatusBadge status={repost.status} />}
                </div>
              </div>
            </div>
          );
        })}
        {remainingCount > 0 && (
          <div className="py-2.5">
            <button
              type="button"
              onClick={() => setVisibleCount((count) => count + 3)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-1.5 py-0.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              <ChevronDown className="size-3.5 text-slate-500" aria-hidden="true" />
              <span>Xem thêm {Math.min(3, remainingCount)} bài đăng lại</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

function SectionHeading({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-3">
      <h4 className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">{title}</h4>
      {hint && <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{hint}</p>}
    </div>
  );
}

function dedupePosts(items: AdminCommunityPost[]): AdminCommunityPost[] {
  return items.filter(
    (item, index, all) => all.findIndex((other) => other.id === item.id) === index,
  );
}

export function CommunityPostDetailDrawer({
  isOpen,
  post,
  reports = [],
  onClose,
  onPostAction,
  onDismissReport,
}: CommunityPostDetailDrawerProps) {
  const contextQuery = useAdminCommunityPostContext(isOpen && post ? post.id : null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !post) return null;

  const authorName = post.author?.name ?? 'Thành viên SoftSkill';
  const context = contextQuery.data;
  const kind = context?.kind ?? getPostKind(post);
  const title =
    kind === 'reply'
      ? 'Chi tiết bình luận'
      : kind === 'repost'
        ? 'Chi tiết bài đăng lại'
        : 'Chi tiết bài viết';
  const HeaderIcon = kind === 'reply' ? MessageCircle : kind === 'repost' ? Repeat2 : MessageSquare;
  const canHide = post.status === 'published';
  const canRemove = post.status === 'published' || post.status === 'archived';
  const canRestore = post.status === 'archived' || post.status === 'removed';
  const contextLoading = contextQuery.isPending && !context;
  const contextFailed = contextQuery.isError && !context;

  const replyChain =
    context && kind === 'reply'
      ? dedupePosts([
          ...(context.root_post ? [context.root_post] : []),
          ...context.ancestors,
          context.target,
        ])
      : [];

  const repostChain =
    context && kind === 'repost'
      ? dedupePosts([
          ...(context.root_post && context.root_post.id !== context.repost_of?.id
            ? [context.root_post]
            : []),
          ...context.ancestors,
          ...(context.repost_of ? [context.repost_of] : []),
          context.target,
        ])
      : [];

  return (
    <div
      className="fixed inset-0 z-50 overflow-hidden bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="community-post-detail-title"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="fixed inset-y-0 right-0 flex max-w-full pl-4 sm:pl-10">
        <aside className="flex h-full w-screen max-w-2xl flex-col bg-white shadow-2xl transition-transform ease-in-out sm:rounded-l-2xl">
          {/* Header */}
          <div className="relative flex shrink-0 items-center justify-center border-b border-slate-100 bg-white px-14 py-3.5">
            <div className="flex min-w-0 flex-col items-center gap-0.5">
              <div className="flex min-w-0 items-center gap-2">
                <HeaderIcon className="size-4 shrink-0 text-blue-600" aria-hidden="true" />
                <h2
                  id="community-post-detail-title"
                  className="truncate text-base font-extrabold text-slate-900"
                >
                  {title}
                </h2>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px] text-slate-500">
                <span className="truncate font-medium">
                  {authorName}
                  {post.author?.username ? ` · @${post.author.username}` : ''}
                </span>
                <PostKindBadge post={post} />
              </div>
            </div>
            <button
              type="button"
              aria-label="Đóng bảng chi tiết"
              onClick={onClose}
              className="absolute top-1/2 right-4 -translate-y-1/2 cursor-pointer rounded-full p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="size-5" />
            </button>
          </div>

          {/* Content */}
          <div
            className={cn(
              'flex-1 space-y-5 overflow-y-auto bg-white px-5 py-5 sm:px-7',
              THIN_SCROLLBAR,
            )}
          >
            {contextLoading && (
              <div className="space-y-3 rounded-2xl bg-slate-50 p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                  <Loader2 className="size-4 animate-spin text-blue-600" aria-hidden="true" />
                  Đang tải ngữ cảnh bài viết...
                </div>
                <div className="h-16 animate-pulse rounded-xl bg-slate-100" />
                <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
              </div>
            )}

            {contextFailed && (
              <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-800">
                <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <p>
                  Không thể tải đầy đủ ngữ cảnh xung quanh nội dung này. Thông tin cơ bản và báo cáo
                  kiểm duyệt vẫn được hiển thị.
                </p>
              </div>
            )}

            {contextLoading ? null : context ? (
              <>
                {kind === 'post' && (
                  <>
                    <section aria-label="Bài viết gốc">
                      <ThreadBubbleItem post={context.target} showKind highlighted />
                    </section>

                    <CommentThreadList
                      comments={context.replies}
                      emptyText="Chưa có bình luận nào. Hãy viết bình luận đầu tiên bên dưới!"
                    />

                    <RepostList reposts={context.reposts} />
                  </>
                )}

                {kind === 'reply' && (
                  <>
                    <section aria-label="Ngữ cảnh bình luận">
                      <SectionHeading
                        title="Bình luận trong bài viết"
                        hint={
                          context.root_post
                            ? `Bình luận của ${post.author?.name ?? 'thành viên'} nằm trong bài viết của ${
                                context.root_post.author?.name ?? 'thành viên'
                              }.`
                            : 'Vị trí của bình luận trong chuỗi thảo luận.'
                        }
                      />
                      <div className="space-y-4">
                        {replyChain.map((item, index) => (
                          <ThreadBubbleItem
                            key={item.id}
                            post={item}
                            showKind
                            highlighted={item.id === context.target.id}
                            connector={index < replyChain.length - 1}
                          />
                        ))}
                      </div>
                    </section>

                    {context.replies.length > 0 && (
                      <CommentThreadList
                        comments={context.replies}
                        emptyText="Chưa có phản hồi nào dưới bình luận này."
                      />
                    )}

                    <RepostList reposts={context.reposts} />
                  </>
                )}

                {kind === 'repost' && (
                  <>
                    <section aria-label="Nguồn bài đăng lại">
                      <SectionHeading
                        title="Nguồn bài đăng lại"
                        hint="Bài đăng lại này trỏ tới nội dung gốc được hiển thị bên dưới."
                      />
                      <div className="space-y-4">
                        {repostChain.map((item, index) => {
                          const isRepostSource =
                            context.repost_of !== null && item.id === context.repost_of.id;
                          return (
                            <ThreadBubbleItem
                              key={item.id}
                              post={item}
                              showKind
                              highlighted={item.id === context.target.id}
                              connector={index < repostChain.length - 1}
                              annotation={
                                isRepostSource
                                  ? getPostKind(item) === 'reply'
                                    ? 'Bình luận được đăng lại'
                                    : 'Bài viết được đăng lại'
                                  : undefined
                              }
                            />
                          );
                        })}
                        {!context.repost_of && (
                          <p className="px-1 text-xs text-slate-400">
                            Không tìm thấy nội dung gốc của bài đăng lại này.
                          </p>
                        )}
                      </div>
                    </section>

                    {context.replies.length > 0 && (
                      <CommentThreadList
                        comments={context.replies}
                        emptyText="Chưa có bình luận nào."
                      />
                    )}

                    <RepostList reposts={context.reposts} />
                  </>
                )}
              </>
            ) : (
              <section aria-label="Nội dung đang xem">
                <ThreadBubbleItem post={post} showKind highlighted />
              </section>
            )}

            {/* Moderation metadata */}
            <section
              aria-labelledby="community-post-metadata-heading"
              className="border-t border-slate-100 pt-4"
            >
              <h4
                id="community-post-metadata-heading"
                className="text-[11px] font-bold tracking-wider text-slate-400 uppercase"
              >
                Thông tin kiểm duyệt
              </h4>

              <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-2 text-xs sm:grid-cols-2">
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
                  <dt className="text-slate-500">Mã nội dung</dt>
                  <dd className="font-semibold text-slate-800 tabular-nums">#{post.id}</dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
                  <dt className="text-slate-500">Phân loại</dt>
                  <dd className="font-semibold text-slate-800">{getPostKindLabel(post)}</dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
                  <dt className="text-slate-500">Trạng thái</dt>
                  <dd>
                    <PostStatusBadge status={post.status} />
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
                  <dt className="text-slate-500">Ngày tạo</dt>
                  <dd className="font-semibold text-slate-800 tabular-nums">
                    {formatCommunityDateTime(post.created_at)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
                  <dt className="text-slate-500">Chủ đề</dt>
                  <dd className="font-semibold text-slate-800">
                    {post.topic_tag ? `#${post.topic_tag.name}` : 'Không có'}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-1.5">
                  <dt className="text-slate-500">Tác giả đã ẩn</dt>
                  <dd className="font-semibold text-slate-800">
                    {post.is_hidden_by_author ? 'Có' : 'Không'}
                  </dd>
                </div>
              </dl>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 tabular-nums">
                  <Heart className="size-3.5 text-rose-500" aria-hidden="true" />
                  {post.likes_count} lượt thích
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 tabular-nums">
                  <MessageCircle className="size-3.5 text-blue-500" aria-hidden="true" />
                  {post.replies_count} bình luận
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-600 tabular-nums">
                  <Repeat2 className="size-3.5 text-violet-500" aria-hidden="true" />
                  {post.reposts_count} đăng lại
                </span>
              </div>
            </section>

            {/* Reports */}
            <section
              aria-labelledby="community-post-reports-heading"
              className="border-t border-slate-100 pt-4"
            >
              <h4
                id="community-post-reports-heading"
                className="text-[11px] font-bold tracking-wider text-slate-400 uppercase"
              >
                Danh sách báo cáo ({reports.length})
              </h4>
              {reports.length === 0 ? (
                <p className="mt-2.5 text-xs text-slate-400">
                  Không có báo cáo nào cho nội dung này.
                </p>
              ) : (
                <div className="mt-1.5 divide-y divide-slate-100">
                  {reports.map((report) => (
                    <div key={report.id} className="space-y-1.5 py-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant="outline"
                            className="rounded-full border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700"
                          >
                            {report.reason_label}
                          </Badge>
                          <ReportStatusBadge status={report.status} />
                        </div>
                        {report.status === 'pending' && onDismissReport && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => onDismissReport(report)}
                            className="h-6 cursor-pointer gap-1 rounded-lg border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-600 hover:bg-slate-100"
                          >
                            <CheckCircle2 className="size-3" />
                            <span>Bỏ qua</span>
                          </Button>
                        )}
                      </div>
                      <p className="text-xs text-slate-700">
                        <span className="font-semibold">{report.reporter?.name ?? 'Ẩn danh'}</span>
                        <span className="text-slate-400">
                          {' '}
                          · {formatCommunityDateTime(report.created_at)}
                        </span>
                      </p>
                      {report.details && (
                        <p className="text-xs leading-relaxed text-slate-600">{report.details}</p>
                      )}
                      {report.resolution_note && (
                        <p className="rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-600">
                          Ghi chú xử lý: {report.resolution_note}
                        </p>
                      )}
                      {report.resolved_by && (
                        <p className="text-[11px] text-slate-400">
                          Xử lý bởi {report.resolved_by.name}
                          {report.resolved_at
                            ? ` · ${formatCommunityDateTime(report.resolved_at)}`
                            : ''}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Footer Moderation Actions */}
          {(canHide || canRemove || canRestore) && (
            <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-white px-5 py-4 sm:px-7">
              {canHide && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onPostAction(post, 'hide')}
                  className="cursor-pointer gap-1.5 rounded-xl border-amber-200 bg-amber-50 text-xs font-bold text-amber-800 hover:bg-amber-100"
                >
                  <EyeOff className="size-3.5" />
                  <span>Ẩn tạm</span>
                </Button>
              )}
              {canRemove && (
                <Button
                  type="button"
                  onClick={() => onPostAction(post, 'remove')}
                  className="cursor-pointer gap-1.5 rounded-xl bg-rose-600 text-xs font-bold text-white hover:bg-rose-700"
                >
                  <Trash2 className="size-3.5" />
                  <span>Gỡ bài viết</span>
                </Button>
              )}
              {canRestore && (
                <Button
                  type="button"
                  onClick={() => onPostAction(post, 'restore')}
                  className="cursor-pointer gap-1.5 rounded-xl bg-blue-600 text-xs font-bold text-white hover:bg-blue-700"
                >
                  <Undo2 className="size-3.5" />
                  <span>Khôi phục</span>
                </Button>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
