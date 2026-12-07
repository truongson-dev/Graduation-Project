import { Link } from 'react-router';
import { ArrowRight, Heart, MessageCircle, MessageSquare, Users } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { AdminDashboardCommunityStats } from '../../api/adminDashboard';

interface AdminCommunityStatsCardProps {
  community: AdminDashboardCommunityStats;
}

const TOPIC_BAR_COLORS: Record<string, string> = {
  blue: '#0055dd',
  teal: '#0cb5b2',
  emerald: '#10b981',
  amber: '#f59e0b',
  violet: '#7c3aed',
  rose: '#e11d48',
};

export function AdminCommunityStatsCard({ community }: AdminCommunityStatsCardProps) {
  const maxTopicPosts = Math.max(
    ...community.top_topics.map((topic) => topic.posts_count),
    1,
  );

  return (
    <Card className="rounded-2xl border border-[#dfdfdf] bg-white py-0 ring-0">
      <CardHeader className="border-b border-slate-100 px-5 py-4 sm:px-6">
        <div className="flex items-center justify-between gap-2">
          <div>
            <CardTitle className="font-display text-lg font-semibold text-slate-900">
              Thống kê cộng đồng
            </CardTitle>
            <CardDescription className="mt-0.5 text-xs text-slate-500">
              Tương tác bài viết, thảo luận và chủ đề nổi bật
            </CardDescription>
          </div>
          <Link
            to="/community"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#0055dd] hover:underline"
          >
            Xem bảng tin
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </CardHeader>

      <CardContent className="space-y-4 px-5 py-4 sm:px-6">
        <div className="grid grid-cols-2 gap-2.5 text-xs tabular-nums">
          <div className="rounded-xl border border-[#dfdfdf] bg-[#f6f6f4] px-3 py-2.5">
            <div className="flex items-center gap-1.5 text-slate-500">
              <MessageSquare className="size-3.5 text-[#0055dd]" aria-hidden="true" />
              <span>Bài viết gốc</span>
            </div>
            <p className="mt-1 font-display text-lg font-semibold text-slate-900">
              {community.total_posts.toLocaleString('vi-VN')}
            </p>
          </div>

          <div className="rounded-xl border border-[#dfdfdf] bg-[#f6f6f4] px-3 py-2.5">
            <div className="flex items-center gap-1.5 text-slate-500">
              <MessageCircle className="size-3.5 text-[#006a61]" aria-hidden="true" />
              <span>Phản hồi</span>
            </div>
            <p className="mt-1 font-display text-lg font-semibold text-slate-900">
              {community.total_replies.toLocaleString('vi-VN')}
            </p>
          </div>

          <div className="rounded-xl border border-[#dfdfdf] bg-[#f6f6f4] px-3 py-2.5">
            <div className="flex items-center gap-1.5 text-slate-500">
              <Heart className="size-3.5 text-rose-500" aria-hidden="true" />
              <span>Lượt thích</span>
            </div>
            <p className="mt-1 font-display text-lg font-semibold text-slate-900">
              {community.total_likes.toLocaleString('vi-VN')}
            </p>
          </div>

          <div className="rounded-xl border border-[#dfdfdf] bg-[#f6f6f4] px-3 py-2.5">
            <div className="flex items-center gap-1.5 text-slate-500">
              <Users className="size-3.5 text-[#b46900]" aria-hidden="true" />
              <span>Tác giả tham gia</span>
            </div>
            <p className="mt-1 font-display text-lg font-semibold text-slate-900">
              {community.active_authors.toLocaleString('vi-VN')}
            </p>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-3.5">
          <div className="mb-2.5 flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">Chủ đề thảo luận nổi bật</span>
            {community.posts_today > 0 && (
              <span className="rounded-full bg-[#e6faf9] px-2 py-0.5 text-[11px] font-semibold text-[#006a61] tabular-nums">
                +{community.posts_today} hôm nay
              </span>
            )}
          </div>

          {community.top_topics.length === 0 ? (
            <p className="py-2 text-xs text-slate-500">Chưa có chủ đề cộng đồng nào.</p>
          ) : (
            <div className="space-y-2.5">
              {community.top_topics.map((topic) => {
                const widthPct = Math.round((topic.posts_count / maxTopicPosts) * 100);
                const barColor = TOPIC_BAR_COLORS[topic.color_token] ?? '#0055dd';

                return (
                  <div key={topic.slug} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-slate-700">#{topic.name}</span>
                      <span className="shrink-0 font-semibold text-slate-900 tabular-nums">
                        {topic.posts_count.toLocaleString('vi-VN')} bài
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${topic.posts_count > 0 ? Math.max(8, widthPct) : 0}%`,
                          backgroundColor: barColor,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
