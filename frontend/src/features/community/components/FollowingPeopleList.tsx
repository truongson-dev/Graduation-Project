import { Link } from 'react-router';
import { UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/sonner';
import { getApiError } from '@/core/api/client';
import { useCommunityFollowing } from '../api/useCommunityFeed';
import { useToggleFollowMutation } from '../api/useCommunityMutations';
import { CommunityAuthorAvatar } from './CommunityAuthorAvatar';

export function FollowingPeopleList() {
  const following = useCommunityFollowing();
  const toggleFollow = useToggleFollowMutation();
  const people = following.data ?? [];

  return (
    <section
      aria-label="Những người bạn đang theo dõi"
      className="@container rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5"
    >
      <div className="flex items-center gap-2">
        <h2 className="font-display text-base font-semibold text-slate-900">Đang theo dõi</h2>
        {!following.isLoading && (
          <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700 tabular-nums">
            {people.length}
          </span>
        )}
      </div>
      <p className="mt-1 text-sm text-slate-500">
        Những thành viên bạn đã theo dõi và sẽ thấy bài viết trong bảng tin.
      </p>

      {following.isLoading ? (
        <div className="mt-4 space-y-2" aria-label="Đang tải danh sách đang theo dõi">
          {[1, 2, 3].map((index) => (
            <div key={index} className="flex items-center gap-3 py-2">
              <Skeleton className="size-10 shrink-0 rounded-full" />
              <div className="min-w-0 flex-1 space-y-1.5">
                <Skeleton className="h-3.5 w-36 max-w-full" />
                <Skeleton className="h-3 w-24 max-w-full" />
              </div>
              <Skeleton className="h-8 w-28 shrink-0 rounded-full" />
            </div>
          ))}
        </div>
      ) : following.isError ? (
        <div className="mt-4 flex flex-col items-start gap-3 rounded-xl bg-slate-50 px-4 py-4">
          <p className="text-sm text-slate-600">Không thể tải danh sách đang theo dõi.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void following.refetch()}
          >
            Thử lại
          </Button>
        </div>
      ) : people.length === 0 ? (
        <p className="mt-4 rounded-xl bg-slate-50 px-4 py-4 text-sm text-slate-600">
          Bạn chưa theo dõi thành viên nào. Hãy chọn thành viên trong phần gợi ý bên dưới.
        </p>
      ) : (
        <ul className="mt-3 max-h-80 divide-y divide-slate-100 overflow-y-auto pr-1">
          {people.map((person) => {
            const isPending = toggleFollow.isPending && toggleFollow.variables === person.id;

            return (
              <li key={person.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="flex min-w-0 items-center gap-3">
                  <CommunityAuthorAvatar author={person} size="md" linkToProfile />
                  <div className="min-w-0">
                    <Link
                      to={`/profile/${encodeURIComponent(person.username)}`}
                      className="block truncate text-sm font-semibold text-slate-900 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600"
                    >
                      {person.name}
                    </Link>
                    <p className="truncate text-xs text-slate-500">
                      @{person.username}
                      {person.headline ? ` · ${person.headline}` : ''}
                    </p>
                  </div>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  aria-pressed={true}
                  title={`Bỏ theo dõi ${person.name}`}
                  disabled={isPending}
                  onClick={() =>
                    toggleFollow.mutate(person.id, {
                      onError: (error) =>
                        toast.error(
                          getApiError(error, 'Không thể bỏ theo dõi. Vui lòng thử lại.').message,
                        ),
                    })
                  }
                  className="h-8 shrink-0 cursor-pointer gap-1 rounded-full bg-slate-100 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-200"
                >
                  <UserCheck className="size-3.5 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                  Đang theo dõi
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
