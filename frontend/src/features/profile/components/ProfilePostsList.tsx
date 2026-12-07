import React from 'react';
import { ArrowRight, Heart, MessageCircle, MessageSquare } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { ProfilePost } from '../types/profile';

export interface ProfilePostsListProps {
  posts: ProfilePost[];
  isOwnProfile?: boolean;
  onOpenCommunity?: () => void;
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

export const ProfilePostsList: React.FC<ProfilePostsListProps> = ({
  posts,
  isOwnProfile = false,
  onOpenCommunity,
}) => {
  return (
    <section
      aria-label="Bài viết cộng đồng"
      className="rounded-[20px] border border-slate-200/90 bg-white p-5 sm:p-6"
    >
      <div className="mb-5 flex items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900">
            Bài viết cộng đồng
          </h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 tabular-nums">
            {posts.length} bài
          </span>
        </div>

        {onOpenCommunity && posts.length > 0 && (
          <button
            type="button"
            onClick={onOpenCommunity}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#0055dd] transition-colors hover:text-[#0046b8]"
          >
            <span>Xem cộng đồng</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {posts.length > 0 ? (
        <div className="space-y-3.5">
          {posts.map((post) => {
            const dateStr = formatPostDate(post.created_at);
            return (
              <article
                key={post.id}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/45 p-5 transition-[transform,border-color,background-color] duration-150 ease-out hover:-translate-y-0.5 hover:border-slate-300/90 hover:bg-white"
              >
                <div className="mb-3 flex items-center justify-between gap-3">
                  {post.topic ? (
                    <Badge
                      variant="secondary"
                      className="rounded-lg bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-[#0055dd] hover:bg-blue-100"
                    >
                      {post.topic}
                    </Badge>
                  ) : (
                    <span className="text-xs font-medium text-slate-500">Thảo luận chung</span>
                  )}
                  {dateStr && (
                    <time className="text-xs text-slate-500 tabular-nums">{dateStr}</time>
                  )}
                </div>

                <p className="max-w-[65ch] whitespace-pre-line text-[15px] leading-relaxed text-slate-700">
                  {post.content}
                </p>

                <div className="mt-4 flex items-center gap-5 border-t border-slate-200/60 pt-3 text-xs font-semibold text-slate-500">
                  <div className="inline-flex items-center gap-1.5">
                    <Heart className="size-3.5 text-rose-500 stroke-[1.75]" aria-hidden="true" />
                    <span className="tabular-nums">{post.likes_count}</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <MessageCircle
                      className="size-3.5 text-[#0055dd] stroke-[1.75]"
                      aria-hidden="true"
                    />
                    <span className="tabular-nums">{post.replies_count}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-14 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <MessageSquare className="size-5 stroke-[1.75]" aria-hidden="true" />
          </div>
          <p className="font-display text-sm font-semibold text-slate-800">
            Chưa có bài viết nào
          </p>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
            Các bài viết và thảo luận bạn đăng tải trên cộng đồng sẽ xuất hiện tại đây.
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
    </section>
  );
};
