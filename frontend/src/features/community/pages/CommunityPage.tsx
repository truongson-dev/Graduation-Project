import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  Bookmark,
  LayoutList,
  Heart,
  Image as ImageIcon,
  Video,
  FileText,
  Users,
  X,
} from 'lucide-react';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/features/auth/api/auth';
import { cn } from '@/core/utils/cn';
import {
  useCommunityFeed,
  useCommunitySearch,
  useCommunityTopics,
  useCommunityTrending,
} from '../api/useCommunityFeed';
import { CommunityAuthorAvatar } from '../components/CommunityAuthorAvatar';
import { buildCurrentAuthorSummary } from '../utils/communityAuthor';
import { TrendingHeroCard } from '../components/TrendingHeroCard';
import { TrendingPeopleList } from '../components/TrendingPeopleList';
import { FollowSuggestions } from '../components/FollowSuggestions';
import { FollowingPeopleList } from '../components/FollowingPeopleList';
import { TrendingWidget } from '../components/TrendingWidget';
import { ThreadPostCard } from '../components/ThreadPostCard';
import { ThreadComposerDialog } from '../components/ThreadComposerDialog';
import { ThreadReplyDialog } from '../components/ThreadReplyDialog';
import type {
  CommunityFeedTab,
  CommunityPost,
  CommunitySearchFilter,
  CommunityTrendingItem,
} from '../types/community';

export function CommunityPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: currentUser } = useMe();

  const tabParam = searchParams.get('tab');
  const qParam = searchParams.get('q') ?? '';
  const serpTypeParam = searchParams.get('serp_type');
  const trendIdParam = searchParams.get('trend_id');
  const filterParam = (searchParams.get('filter') as CommunitySearchFilter) || 'top';

  const isSerpTrends = serpTypeParam === 'trends' && qParam.trim() !== '';

  const feedTab: CommunityFeedTab =
    tabParam === 'following' || tabParam === 'saved' || tabParam === 'liked' ? tabParam : 'for_you';

  const [selectedTopicSlug, setSelectedTopicSlug] = useState<string | null>(null);
  const [activeTrend, setActiveTrend] = useState<CommunityTrendingItem | null>(null);
  const searchFilter: CommunitySearchFilter = filterParam;
  const [composerOpen, setComposerOpen] = useState(searchParams.get('compose') === '1');
  const [composerMode, setComposerMode] = useState<'text' | 'image' | 'video'>('text');
  const openComposer = (mode: 'text' | 'image' | 'video' = 'text') => {
    setComposerMode(mode);
    setComposerOpen(true);
  };
  const [replyDialogPost, setReplyDialogPost] = useState<CommunityPost | null>(null);

  useEffect(() => {
    if (searchParams.get('compose') !== '1') return;
    setComposerMode('text');
    setComposerOpen(true);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('compose');
        return next;
      },
      { replace: true },
    );
  }, [searchParams, setSearchParams]);

  const setFeedTab = (nextTab: CommunityFeedTab) => {
    setActiveTrend(null);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('q');
        next.delete('serp_type');
        next.delete('trend_id');
        next.delete('filter');
        if (nextTab === 'for_you') {
          next.delete('tab');
        } else {
          next.set('tab', nextTab);
        }
        return next;
      },
      { replace: true },
    );
  };

  const handleSelectTrend = (trend: CommunityTrendingItem) => {
    setSelectedTopicSlug(null);
    setActiveTrend(trend);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('tab');
        next.set('q', trend.title);
        next.set('serp_type', 'trends');
        next.set('trend_id', trend.id);
        next.set('filter', 'top');
        return next;
      },
      { replace: true },
    );
  };

  const handleClearSearch = () => {
    setActiveTrend(null);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('q');
        next.delete('serp_type');
        next.delete('trend_id');
        next.delete('filter');
        return next;
      },
      { replace: true },
    );
  };

  const { data: topics = [] } = useCommunityTopics();
  const trendingQuery = useCommunityTrending();

  // If activeTrend is null but we have trend_id in URL, try finding it in trendingQuery
  const currentTrend =
    activeTrend ??
    trendingQuery.data?.data.find((item) => item.id === trendIdParam) ??
    (isSerpTrends && qParam
      ? {
          id: trendIdParam || 'trend-auto',
          title: qParam,
          summary: `Các thảo luận nổi bật đang diễn ra về chủ đề ${qParam}.`,
          posts_count: 0,
          topic_slug: null,
          post_ids: [],
        }
      : null);

  const effectiveSearchQuery = qParam.trim();
  const isSearchActive = effectiveSearchQuery.length >= 2;
  const feedEnabled = !isSearchActive && !isSerpTrends;
  const feedArgs: Parameters<typeof useCommunityFeed> = feedEnabled
    ? [feedTab, selectedTopicSlug]
    : [feedTab, selectedTopicSlug, null, { enabled: false }];
  const feedQuery = useCommunityFeed(...feedArgs);

  const trendPostIds = isSerpTrends && currentTrend ? currentTrend.post_ids : null;
  const searchQuery = useCommunitySearch(effectiveSearchQuery, searchFilter, trendPostIds);

  const feedPosts = useMemo(
    () => feedQuery.data?.pages.flatMap((page) => page.data) ?? [],
    [feedQuery.data],
  );

  const activeReplyDialogPost = useMemo(() => {
    if (!replyDialogPost) {
      return null;
    }
    return (
      feedPosts.find((item) => item.id === replyDialogPost.id) ??
      searchQuery.data?.posts.find((item) => item.id === replyDialogPost.id) ??
      replyDialogPost
    );
  }, [replyDialogPost, feedPosts, searchQuery.data?.posts]);

  const feedRef = useRef<HTMLElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: reset the feed whenever its selected filter changes.
  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = 0;
  }, [feedTab, selectedTopicSlug, effectiveSearchQuery, searchFilter, trendIdParam]);

  const currentAuthorSummary = buildCurrentAuthorSummary(currentUser);

  return (
    <StudentPageLayout active="/community" title="Cộng đồng SoftSkill" maxWidth="max-w-none">
      <div className="@container">
        <h1 className="sr-only">Cộng đồng SoftSkill</h1>
        <div className="grid w-full min-w-0 items-start gap-5 @min-[800px]:grid-cols-[clamp(260px,30%,360px)_minmax(0,1fr)] lg:@min-[800px]:h-[calc(100dvh-124px)] lg:@min-[800px]:items-stretch">
          <section
            ref={feedRef}
            tabIndex={0}
            aria-label="Bảng tin cộng đồng"
            className="min-w-0 space-y-4 focus-visible:outline-2 focus-visible:outline-brand-600 @min-[800px]:col-start-2 @min-[800px]:row-start-1 lg:@min-[800px]:min-h-0 lg:@min-[800px]:overflow-y-auto lg:@min-[800px]:overscroll-contain lg:@min-[800px]:pr-1.5"
          >
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center gap-3">
                <Link
                  to="/profile"
                  aria-label="Mở hồ sơ cá nhân"
                  className="shrink-0 rounded-full transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-brand-600"
                >
                  <CommunityAuthorAvatar author={currentAuthorSummary} size="md" />
                </Link>
                <button
                  type="button"
                  onClick={() => openComposer()}
                  className="min-h-12 min-w-0 flex-1 cursor-pointer rounded-full border border-slate-300 bg-white px-4 text-left text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-brand-600"
                >
                  Bắt đầu bài đăng
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { mode: 'video', label: 'Video', icon: Video, tone: 'text-emerald-600' },
                    { mode: 'image', label: 'Ảnh', icon: ImageIcon, tone: 'text-sky-600' },
                    {
                      mode: 'text',
                      label: 'Viết bài viết',
                      icon: FileText,
                      tone: 'text-brand-600',
                    },
                  ] as const
                ).map(({ mode, label, icon: ActionIcon, tone }) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => openComposer(mode)}
                    className="flex min-h-11 min-w-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-1 text-xs font-semibold text-slate-600 transition-colors hover:bg-brand-50 hover:text-brand-800 focus-visible:outline-2 focus-visible:outline-brand-600 sm:text-sm"
                  >
                    <ActionIcon
                      className={`size-5 shrink-0 ${tone}`}
                      aria-hidden="true"
                      strokeWidth={1.8}
                    />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-2xs">
              <div className="grid grid-cols-2 gap-1 sm:grid-cols-4" aria-label="Lọc bảng tin">
                {(
                  [
                    { value: 'for_you', label: 'Dành cho bạn', icon: LayoutList },
                    { value: 'following', label: 'Đang theo dõi', icon: Users },
                    { value: 'saved', label: 'Đã lưu', icon: Bookmark },
                    { value: 'liked', label: 'Đã thích', icon: Heart },
                  ] as const
                ).map(({ value, label, icon: FilterIcon }) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setFeedTab(value)}
                    aria-pressed={feedTab === value}
                    className={cn(
                      'flex min-h-11 min-w-0 cursor-pointer items-center justify-center gap-2 rounded-xl px-2 text-xs font-semibold transition-colors sm:text-sm',
                      feedTab === value
                        ? 'bg-brand-100 text-brand-800'
                        : 'text-slate-600 hover:bg-brand-50 hover:text-brand-700',
                    )}
                  >
                    <FilterIcon
                      className="size-[18px] shrink-0"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
              {effectiveSearchQuery && (
                <div className="flex items-center justify-between gap-2 px-3 pt-2 pb-1 text-sm text-slate-600">
                  <span className="min-w-0 truncate">
                    Kết quả tìm kiếm cho “{effectiveSearchQuery}”
                  </span>
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    aria-label="Xóa tìm kiếm"
                    className="grid size-8 shrink-0 place-items-center rounded-full hover:bg-slate-100"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              )}
            </div>

            {/* Search / Trends SERP Results vs Main Feed */}
            {isSearchActive || isSerpTrends ? (
              <div className="space-y-4">
                {/* Threads-style Trends Hero Card */}
                {isSerpTrends && currentTrend && <TrendingHeroCard trend={currentTrend} />}

                {/* Content List by Tab */}
                <section
                  className={
                    searchFilter !== 'people' &&
                    !searchQuery.isLoading &&
                    (searchQuery.data?.posts.length ?? 0) > 0
                      ? 'space-y-3'
                      : 'overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs'
                  }
                >
                  {searchFilter === 'people' ? (
                    <TrendingPeopleList
                      people={searchQuery.data?.people ?? []}
                      isLoading={searchQuery.isLoading}
                    />
                  ) : searchQuery.isLoading ? (
                    <div className="space-y-4 p-4">
                      {[1, 2, 3].map((idx) => (
                        <Skeleton key={idx} className="h-24 w-full rounded-xl" />
                      ))}
                    </div>
                  ) : (searchQuery.data?.posts.length ?? 0) === 0 ? (
                    <div className="px-6 py-12 text-center text-xs text-slate-500">
                      Không tìm thấy bài viết nào cho chủ đề này.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {searchQuery.data?.posts.map((post) => (
                        <ThreadPostCard
                          key={post.id}
                          post={post}
                          feedLayout
                          onReplyClick={setReplyDialogPost}
                        />
                      ))}
                    </div>
                  )}
                </section>
              </div>
            ) : (
              <>
                {feedTab === 'following' && <FollowingPeopleList />}
                <section
                  className={
                    !feedQuery.isLoading && feedPosts.length > 0
                      ? 'space-y-3'
                      : 'overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs'
                  }
                >
                  {feedQuery.isLoading ? (
                    <div className="space-y-4 p-5">
                      {[1, 2, 3].map((idx) => (
                        <div key={idx} className="flex gap-3">
                          <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
                          <div className="flex-1 space-y-2">
                            <Skeleton className="h-3.5 w-44" />
                            <Skeleton className="h-14 w-full rounded-xl" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : feedPosts.length === 0 ? (
                    feedTab === 'following' ? (
                      <FollowSuggestions onExplore={() => setFeedTab('for_you')} />
                    ) : (
                      <div className="px-6 py-12 text-center">
                        <p className="text-sm font-bold text-slate-800">
                          {
                            {
                              saved: 'Bạn chưa lưu bài viết nào',
                              liked: 'Bạn chưa thích bài viết nào',
                              for_you: selectedTopicSlug
                                ? 'Chưa có bài viết nào trong chủ đề này'
                                : 'Chưa có bài viết nào',
                            }[feedTab]
                          }
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {
                            {
                              saved:
                                'Mở tùy chọn ⋯ trên bài viết và chọn Lưu bài viết để xem lại sau.',
                              liked: 'Hãy thả tim những bài viết hữu ích ở tab Dành cho bạn.',
                              for_you: 'Hãy là người đầu tiên mở một chuỗi thảo luận mới!',
                            }[feedTab]
                          }
                        </p>
                        <div className="mt-4 flex justify-center gap-2">
                          {feedTab !== 'for_you' ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => setFeedTab('for_you')}
                              className="rounded-full text-xs font-semibold"
                            >
                              Khám phá Dành cho bạn
                            </Button>
                          ) : (
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => openComposer()}
                              className="rounded-full bg-primary text-xs font-semibold text-primary-foreground hover:bg-primary-2"
                            >
                              Tạo bài viết đầu tiên
                            </Button>
                          )}
                        </div>
                      </div>
                    )
                  ) : (
                    <>
                      <div className="space-y-3">
                        {feedPosts.map((post) => (
                          <ThreadPostCard
                            key={post.id}
                            post={post}
                            feedLayout
                            onReplyClick={setReplyDialogPost}
                          />
                        ))}
                      </div>

                      {feedQuery.hasNextPage && (
                        <div className="border-t border-slate-100 p-4 text-center">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={feedQuery.isFetchingNextPage}
                            onClick={() => void feedQuery.fetchNextPage()}
                            className="rounded-full px-6 text-xs font-semibold text-brand-900 cursor-pointer"
                          >
                            {feedQuery.isFetchingNextPage
                              ? 'Đang tải thêm...'
                              : 'Xem thêm bài viết'}
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </section>
              </>
            )}
          </section>

          <aside
            aria-label="Chủ đề cộng đồng"
            className="min-w-0 space-y-4 @min-[800px]:col-start-1 @min-[800px]:row-start-1 lg:@min-[800px]:min-h-0 lg:@min-[800px]:overflow-y-auto lg:@min-[800px]:overscroll-contain"
          >
            <TrendingWidget
              items={trendingQuery.data?.data ?? []}
              isLoading={trendingQuery.isLoading}
              activeTrendId={currentTrend?.id ?? null}
              onSelectTrend={handleSelectTrend}
            />

            {topics.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
                <h2 className="text-sm font-extrabold text-brand-950">Chủ đề nổi bật</h2>
                <div className="mt-3 space-y-2">
                  {topics.map((topic) => (
                    <button
                      key={topic.id}
                      type="button"
                      onClick={() => {
                        handleClearSearch();
                        setSelectedTopicSlug((prev) => (prev === topic.slug ? null : topic.slug));
                      }}
                      className={cn(
                        'flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs transition-colors cursor-pointer',
                        selectedTopicSlug === topic.slug
                          ? 'bg-brand-50 font-bold text-brand-900'
                          : 'hover:bg-slate-50 text-slate-700',
                      )}
                    >
                      <span>#{topic.name}</span>
                      <span className="tabular-nums text-xs text-slate-400">
                        {topic.posts_count}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>

      {/* Threads Post Composer Dialog */}
      <ThreadComposerDialog
        open={composerOpen}
        onOpenChange={setComposerOpen}
        initialMode={composerMode}
        topics={topics}
        defaultTopicSlug={
          isSerpTrends ? (currentTrend?.topic_slug ?? selectedTopicSlug) : selectedTopicSlug
        }
      />

      {/* Facebook / Threads-style Comment & Discussion Dialog */}
      <ThreadReplyDialog
        post={activeReplyDialogPost}
        onOpenChange={(open) => {
          if (!open) {
            setReplyDialogPost(null);
          }
        }}
      />
    </StudentPageLayout>
  );
}
