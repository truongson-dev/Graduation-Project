import React, { useState } from 'react';
import { Link } from 'react-router';
import { ArrowRight, Flag, Heart, MessageCircle, MessageSquare, Repeat2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CommunityActionMenu } from '@/features/community/components/CommunityActionMenu';
import { CommunityAuthorAvatar } from '@/features/community/components/CommunityAuthorAvatar';
import { PostMedia } from '@/features/community/components/PostMedia';
import { ReportPostDialog } from '@/features/community/components/ReportPostDialog';
import type { ProfilePost, ProfilePostAuthor } from '../types/profile';

export interface ProfilePostsListProps {
  posts: ProfilePost[];
  author?: ProfilePostAuthor | null;
  isOwnProfile?: boolean;
  onOpenCommunity?: () => void;
  onCreatePost?: () => void;
}

function formatPostDate(isoString?: string | null): string {
  if (!isoString) return '';
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    }).format(date);
  } catch {
    return '';
  }
}

function ProfilePostTopic({ topic }: { topic?: string | null }) {
  if (topic) {
    return (
      <Badge
        variant="secondary"
        className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-brand-600 hover:bg-blue-100"
      >
        {topic}
      </Badge>
    );
  }

  return <span className="text-xs font-medium text-slate-500">Thảo luận chung</span>;
}

function ProfilePostStats({
  likesCount,
  repliesCount,
}: {
  likesCount: number;
  repliesCount: number;
}) {
  return (
    <div className="mt-3 flex items-center gap-5 text-xs font-semibold text-slate-500">
      <span className="inline-flex items-center gap-1.5">
        <Heart className="size-4 text-rose-500 stroke-[1.75]" aria-hidden="true" />
        <span className="tabular-nums">{likesCount}</span>
      </span>
      <span className="inline-flex items-center gap-1.5">
        <MessageCircle className="size-4 text-brand-600 stroke-[1.75]" aria-hidden="true" />
        <span className="tabular-nums">{repliesCount}</span>
      </span>
    </div>
  );
}

export const ProfilePostsList: React.FC<ProfilePostsListProps> = ({
  posts,
  author = null,
  isOwnProfile = false,
  onOpenCommunity,
  onCreatePost,
}) => {
  const [reportPostId, setReportPostId] = useState<number | null>(null);

  return (
    <section
      aria-label="Bài viết cộng đồng"
      className="@container overflow-hidden rounded-[20px] border border-slate-200/90 bg-white"
    >
      <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-4 sm:px-6 sm:py-5">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900">
            Bài viết cộng đồng
          </h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 tabular-nums">
            {posts.length} bài
          </span>
        </div>

        {onOpenCommunity && (isOwnProfile || posts.length > 0) && (
          <button
            type="button"
            onClick={isOwnProfile ? (onCreatePost ?? onOpenCommunity) : onOpenCommunity}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-brand-600 transition-colors hover:text-brand-700"
          >
            <span>{isOwnProfile ? 'Tạo bài đăng' : 'Xem cộng đồng'}</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {posts.length > 0 ? (
        <div className="grid gap-3 p-4 @min-[700px]:grid-cols-2">
          {posts.map((post) => {
            const dateStr = formatPostDate(post.created_at);
            const repostTarget = post.repost_of ?? null;
            const reportTargetId = repostTarget?.id ?? post.id;

            const reportAction = !isOwnProfile && (
              <CommunityActionMenu
                items={[
                  {
                    key: 'report',
                    label: 'Báo cáo bài viết',
                    icon: <Flag className="size-3.5 shrink-0" />,
                    tone: 'danger',
                    onSelect: () => setReportPostId(reportTargetId),
                  },
                ]}
                triggerLabel="Tùy chọn bài viết"
                triggerClassName="size-7 rounded-full text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                menuClassName="w-44"
              />
            );

            if (post.is_repost && repostTarget) {
              const targetAuthor = repostTarget.author ?? null;
              const targetDateStr = formatPostDate(repostTarget.created_at);

              return (
                <article
                  key={post.id}
                  className="min-w-0 rounded-xl border border-slate-200 p-4 transition-colors hover:bg-slate-50/60"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-slate-500">
                      <Repeat2 className="size-4 text-brand-600" aria-hidden="true" />
                      <span>Đã đăng lại</span>
                      {dateStr && (
                        <>
                          <span className="text-slate-300">·</span>
                          <time className="font-normal text-slate-400 tabular-nums">{dateStr}</time>
                        </>
                      )}
                    </div>
                    {reportAction}
                  </div>

                  <div className="mt-3 rounded-2xl border border-slate-200/90 bg-slate-50/45 p-3.5 sm:p-4">
                    <div className="flex gap-3">
                      <CommunityAuthorAvatar
                        author={targetAuthor}
                        size="sm"
                        linkToProfile={Boolean(targetAuthor?.username)}
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          {targetAuthor?.username ? (
                            <Link
                              to={`/profile/${encodeURIComponent(targetAuthor.username)}`}
                              className="truncate text-sm font-bold text-slate-900 transition-colors hover:text-brand-600 hover:underline"
                            >
                              {targetAuthor.name}
                            </Link>
                          ) : (
                            <span className="truncate text-sm font-bold text-slate-900">
                              {targetAuthor?.name ?? 'Thành viên SoftSkill'}
                            </span>
                          )}
                          {targetAuthor?.username && (
                            <Link
                              to={`/profile/${encodeURIComponent(targetAuthor.username)}`}
                              className="truncate text-xs text-slate-400 transition-colors hover:text-brand-600 hover:underline"
                            >
                              @{targetAuthor.username}
                            </Link>
                          )}
                          {targetDateStr && (
                            <>
                              <span className="text-slate-300">·</span>
                              <time className="text-xs text-slate-400 tabular-nums">
                                {targetDateStr}
                              </time>
                            </>
                          )}
                        </div>

                        {targetAuthor?.headline && (
                          <p className="truncate text-xs text-slate-500">{targetAuthor.headline}</p>
                        )}

                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {repostTarget.is_reply && (
                            <span className="inline-flex items-center rounded-full bg-slate-200/80 px-2.5 py-0.5 text-xs font-bold text-slate-600">
                              Bình luận
                            </span>
                          )}
                          {repostTarget.topic && <ProfilePostTopic topic={repostTarget.topic} />}
                        </div>

                        <p className="mt-2 max-w-[65ch] whitespace-pre-line text-[15px] leading-relaxed text-slate-800">
                          {repostTarget.content}
                        </p>

                        <PostMedia media={repostTarget.media} />
                        <ProfilePostStats
                          likesCount={repostTarget.likes_count}
                          repliesCount={repostTarget.replies_count}
                        />
                      </div>
                    </div>
                  </div>
                </article>
              );
            }

            return (
              <article
                key={post.id}
                className="min-w-0 rounded-xl border border-slate-200 p-4 transition-colors hover:bg-slate-50/60"
              >
                <div className="flex gap-3">
                  {author && <CommunityAuthorAvatar author={author} size="md" />}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        {author ? (
                          <>
                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                              <span className="truncate text-sm font-bold text-slate-900">
                                {author.name}
                              </span>
                              {author.username && (
                                <span className="truncate text-xs text-slate-400">
                                  @{author.username}
                                </span>
                              )}
                            </div>
                            {author.headline && (
                              <p className="truncate text-xs text-slate-500">{author.headline}</p>
                            )}
                          </>
                        ) : (
                          <ProfilePostTopic topic={post.topic} />
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {dateStr && (
                          <time className="text-xs text-slate-400 tabular-nums">{dateStr}</time>
                        )}
                        {reportAction}
                      </div>
                    </div>

                    {author && post.topic && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <ProfilePostTopic topic={post.topic} />
                      </div>
                    )}

                    <p className="mt-2 max-w-[65ch] whitespace-pre-line text-[15px] leading-relaxed text-slate-800">
                      {post.content}
                    </p>

                    <PostMedia media={post.media} />
                    <ProfilePostStats
                      likesCount={post.likes_count}
                      repliesCount={post.replies_count}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="px-5 py-12 text-center sm:px-6">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <MessageSquare className="size-5 stroke-[1.75]" aria-hidden="true" />
          </div>
          <p className="font-display text-sm font-semibold text-slate-800">Chưa có bài viết nào</p>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
            Các bài viết, bình luận và đăng lại của bạn trên cộng đồng sẽ xuất hiện tại đây.
          </p>
          {isOwnProfile && onOpenCommunity && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenCommunity}
              className="mt-4 h-9 cursor-pointer rounded-xl border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:border-slate-300 hover:bg-slate-50"
            >
              Khám phá cộng đồng <ArrowRight className="ml-1 size-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      )}

      {reportPostId !== null && (
        <ReportPostDialog
          open
          onOpenChange={(open) => {
            if (!open) setReportPostId(null);
          }}
          postId={reportPostId}
        />
      )}
    </section>
  );
};
