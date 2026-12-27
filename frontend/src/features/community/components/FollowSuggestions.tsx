import { useState } from 'react';
import { Link } from 'react-router';
import { UserPlus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { UserAvatar } from '@/components/layout/UserAvatar';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/sonner';
import { getApiError } from '@/core/api/client';
import { useCommunitySuggestions } from '../api/useCommunityFeed';
import { useToggleFollowMutation } from '../api/useCommunityMutations';

interface FollowSuggestionsProps {
  onExplore: () => void;
}

export function FollowSuggestions({ onExplore }: FollowSuggestionsProps) {
  const suggestions = useCommunitySuggestions();
  const toggleFollow = useToggleFollowMutation();
  const [dismissedIds, setDismissedIds] = useState<number[]>([]);
  const people = (suggestions.data ?? []).filter((person) => !person.following);
  const visiblePeople = people.filter((person) => !dismissedIds.includes(person.id)).slice(0, 4);

  return (
    <div className="@container p-4 sm:p-5" aria-label="Gợi ý theo dõi">
      <h2 className="font-display text-base font-semibold text-slate-900">Gợi ý theo dõi</h2>
      <p className="mt-1 text-sm text-slate-500">
        Khám phá thành viên để làm phong phú bảng tin của bạn.
      </p>

      {suggestions.isLoading ? (
        <div
          className="mt-4 grid grid-cols-2 gap-3 @min-[700px]:grid-cols-4"
          aria-label="Đang tải gợi ý"
        >
          {[1, 2, 3, 4].map((index) => (
            <Skeleton key={index} className="h-52 rounded-xl" />
          ))}
        </div>
      ) : suggestions.isError && people.length === 0 ? (
        <div className="mt-4 flex flex-col items-center gap-3 rounded-xl bg-slate-50 px-4 py-6 text-center">
          <p className="text-sm text-slate-600">Không thể tải gợi ý thành viên.</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void suggestions.refetch()}
          >
            Thử lại
          </Button>
        </div>
      ) : visiblePeople.length > 0 ? (
        <div className="mt-4 grid grid-cols-2 gap-3 @min-[700px]:grid-cols-4 @max-[280px]:grid-cols-1">
          {visiblePeople.map((person) => (
            <article
              key={person.id}
              className="relative flex min-w-0 flex-col overflow-hidden rounded-xl border border-slate-200 bg-white text-center"
            >
              <div
                aria-hidden="true"
                className="h-14 shrink-0 bg-[linear-gradient(120deg,#c5eeeb,#e7f7f5_70%,#b4e1dd)]"
              />
              <button
                type="button"
                aria-label={`Ẩn gợi ý ${person.name}`}
                onClick={() => setDismissedIds((prev) => [...prev, person.id])}
                className="absolute right-1.5 top-1.5 z-10 grid size-8 cursor-pointer place-items-center rounded-full bg-white/85 text-slate-600 transition-colors hover:bg-white hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-brand-600"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
              <Link
                to={`/profile/${encodeURIComponent(person.username)}`}
                aria-label={`Xem hồ sơ ${person.name}`}
                className="relative -mt-8 flex min-w-0 flex-1 flex-col items-center px-2.5 pb-2 focus-visible:outline-2 focus-visible:outline-brand-600"
              >
                <UserAvatar
                  avatarUrl={person.avatar_url}
                  name={person.name}
                  size="size-18"
                  className="border-[3px] border-white shadow-sm [&_[data-slot=avatar-fallback]]:text-xl"
                />
                <h3
                  title={person.name}
                  className="mt-2 line-clamp-2 min-h-10 w-full break-words text-sm leading-5 font-semibold text-slate-900 hover:text-brand-700"
                >
                  {person.name}
                </h3>
                <p
                  title={person.headline || undefined}
                  className="line-clamp-2 min-h-8 break-words text-xs leading-4 text-slate-500"
                >
                  {person.headline || 'Học viên SoftSkill AI'}
                </p>
              </Link>
              <div className="px-2.5 pb-3 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  aria-label={`Theo dõi ${person.name}`}
                  disabled={toggleFollow.isPending}
                  onClick={() =>
                    toggleFollow.mutate(person.id, {
                      onError: (error) =>
                        toast.error(
                          getApiError(error, 'Không thể theo dõi. Vui lòng thử lại.').message,
                        ),
                    })
                  }
                  className="h-9 w-full gap-1.5 rounded-full border-brand-300 text-brand-700 hover:bg-brand-50"
                >
                  <UserPlus className="size-4 shrink-0" strokeWidth={1.8} aria-hidden="true" />
                  {toggleFollow.isPending && toggleFollow.variables === person.id
                    ? 'Đang theo dõi…'
                    : 'Theo dõi'}
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-3 rounded-xl bg-slate-50 px-4 py-6 text-center">
          <p className="text-sm text-slate-600">
            {people.length > 0
              ? 'Bạn đã xem hết các gợi ý.'
              : 'Hiện chưa có thành viên mới để gợi ý.'}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={people.length > 0 ? () => setDismissedIds([]) : onExplore}
          >
            {people.length > 0 ? 'Xem lại gợi ý' : 'Khám phá Dành cho bạn'}
          </Button>
        </div>
      )}
    </div>
  );
}
