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
      className="rounded-3xl border border-slate-200/85 bg-white p-5 shadow-[0_6px_24px_rgba(15,23,42,0.04)] sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-extrabold tracking-tight text-[#142b50]">
            Bài viết cộng đồng
          </h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-bold text-slate-600 tabular-nums">
            {posts.length} bài
          </span>
        </div>

        {onOpenCommunity && posts.length > 0 && (
          <button
            type="button"
            onClick={onOpenCommunity}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
          >
            Xem cộng đồng
          </button>
        )}
      </div>

      {posts.length > 0 ? (
        <div className="space-y-3">
          {posts.map((post) => {
            const dateStr = formatPostDate(post.created_at);
            return (
              <article
                key={post.id}
                className="rounded-2xl border border-slate-200/80 bg-slate-50/55 p-4 transition hover:border-slate-300/80 hover:bg-slate-50"
              >
                <div className="mb-2.5 flex items-center justify-between gap-3">
                  {post.topic ? (
                    <Badge
                      variant="secondary"
                      className="rounded-lg bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
                    >
                      {post.topic}
                    </Badge>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-400">Thảo luận chung</span>
                  )}
                  {dateStr && (
                    <time className="font-mono text-[11px] text-slate-400 tabular-nums">
                      {dateStr}
                    </time>
                  )}
                </div>

                <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {post.content}
                </p>

                <div className="mt-3.5 flex items-center gap-5 border-t border-slate-200/70 pt-3 text-xs font-semibold text-slate-500">
                  <div className="inline-flex items-center gap-1.5">
                    <Heart className="size-3.5 text-rose-500" aria-hidden="true" />
                    <span className="font-mono tabular-nums">{post.likes_count}</span>
                  </div>
                  <div className="inline-flex items-center gap-1.5">
                    <MessageCircle className="size-3.5 text-blue-500" aria-hidden="true" />
                    <span className="font-mono tabular-nums">{post.replies_count}</span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/40 px-6 py-12 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <MessageSquare className="size-5" aria-hidden="true" />
          </div>
          <p className="text-sm font-bold text-slate-700">Chưa có bài viết nào</p>
          <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-400">
            Các bài viết và thảo luận bạn đăng tải trên cộng đồng sẽ xuất hiện tại đây.
          </p>
          {isOwnProfile && onOpenCommunity && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onOpenCommunity}
              className="mt-4 rounded-xl border-slate-200 text-xs font-bold text-[#142b50] cursor-pointer"
            >
              Khám phá cộng đồng <ArrowRight className="ml-1 size-3.5" aria-hidden="true" />
            </Button>
          )}
        </div>
      )}
    </section>
  );
};
