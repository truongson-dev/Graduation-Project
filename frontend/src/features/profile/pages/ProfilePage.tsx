import { useNavigate, useParams } from 'react-router';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';
import { Button } from '@/components/ui/button';
import { getApiError } from '@/core/api/client';
import {
  useMyProfileQuery,
  useUserProfileQuery,
  useUploadAvatarMutation,
  useToggleFollow,
} from '../api/useProfile';
import { ProfileHeaderCard } from '../components/ProfileHeaderCard';
import { ProfileBioCard } from '../components/ProfileBioCard';
import { ProfileStatsCard } from '../components/ProfileStatsCard';
import { ProfileAchievements } from '../components/ProfileAchievements';
import { ProfilePostsList } from '../components/ProfilePostsList';
import { toast } from '@/components/ui/sonner';

function ProfileSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-label="Đang tải dữ liệu hồ sơ">
      {/* Header skeleton */}
      <div className="overflow-hidden rounded-[20px] border border-slate-200/80 bg-white">
        <div className="h-28 bg-slate-200/70 sm:h-36" />
        <div className="px-5 pb-6 pt-0 sm:px-8">
          <div className="-mt-12 mb-5 flex flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between">
            <div className="h-24 w-24 rounded-full bg-slate-300 ring-4 ring-white sm:h-28 sm:w-28" />
            <div className="h-10 w-36 rounded-xl bg-slate-200 sm:self-end" />
          </div>
          <div className="space-y-2.5">
            <div className="h-7 w-48 rounded-md bg-slate-200" />
            <div className="h-4 w-28 rounded-md bg-slate-200" />
            <div className="h-4 w-72 rounded-md bg-slate-200" />
          </div>
        </div>
      </div>

      {/* Two-column body skeleton */}
      <div className="grid items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
        <div className="space-y-6">
          <div className="rounded-[20px] border border-slate-200/80 bg-white p-6">
            <div className="mb-4 h-5 w-40 rounded-md bg-slate-200" />
            <div className="space-y-3">
              <div className="h-16 rounded-2xl bg-slate-100" />
              <div className="h-16 rounded-2xl bg-slate-100" />
              <div className="h-16 rounded-2xl bg-slate-100" />
            </div>
          </div>

          <div className="rounded-[20px] border border-slate-200/80 bg-white p-6">
            <div className="mb-4 h-5 w-44 rounded-md bg-slate-200" />
            <div className="grid grid-cols-2 gap-3">
              <div className="h-28 rounded-2xl bg-slate-100" />
              <div className="h-28 rounded-2xl bg-slate-100" />
            </div>
          </div>
        </div>

        <div className="rounded-[20px] border border-slate-200/80 bg-white p-6">
          <div className="mb-4 h-5 w-44 rounded-md bg-slate-200" />
          <div className="space-y-3">
            <div className="h-28 rounded-2xl bg-slate-100" />
            <div className="h-28 rounded-2xl bg-slate-100" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const navigate = useNavigate();
  const { id } = useParams<{ id?: string }>();
  const isSpecificUser = Boolean(id);

  const myProfileQuery = useMyProfileQuery({ enabled: !isSpecificUser });
  const userProfileQuery = useUserProfileQuery(id);

  const activeQuery = isSpecificUser ? userProfileQuery : myProfileQuery;
  const { data: profile, isLoading, isError, error, refetch } = activeQuery;

  const uploadAvatarMutation = useUploadAvatarMutation();
  const toggleFollowMutation = useToggleFollow();

  const handleUploadAvatar = async (file: File) => {
    try {
      await uploadAvatarMutation.mutateAsync(file);
      toast.success('Cập nhật ảnh đại diện thành công');
    } catch (err: unknown) {
      const errorInfo = getApiError(err, 'Không thể tải lên ảnh đại diện. Vui lòng thử lại.');
      toast.error(errorInfo.message);
    }
  };

  const handleToggleFollow = () => {
    if (profile?.user.id) {
      toggleFollowMutation.mutate(profile.user.id);
    }
  };

  return (
    <StudentPageLayout active="/profile" title="Hồ sơ cá nhân" maxWidth="max-w-[1420px]">
      <div className="space-y-6 pb-8 xl:pb-0">
        {isLoading && <ProfileSkeleton />}

        {isError && (
          <div className="rounded-[20px] border border-rose-200/80 bg-white p-10 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
              <AlertCircle className="size-6" aria-hidden="true" />
            </div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Không thể tải thông tin hồ sơ
            </h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
              {
                getApiError(
                  error,
                  'Đã xảy ra sự cố khi tải thông tin cá nhân. Vui lòng kiểm tra lại kết nối.',
                ).message
              }
            </p>
            <Button
              onClick={() => refetch()}
              variant="outline"
              className="mt-5 h-10 cursor-pointer rounded-xl border-slate-200 px-5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              <RefreshCw className="mr-2 size-4" aria-hidden="true" />
              Thử lại
            </Button>
          </div>
        )}

        {profile && !isLoading && (
          <div className="grid items-start gap-5 xl:h-[calc(100dvh-84px-2.5rem)] xl:grid-cols-[minmax(0,1fr)_340px] xl:items-stretch">
            <section
              aria-label="Nội dung hồ sơ"
              tabIndex={0}
              className="min-w-0 space-y-5 focus-visible:outline-2 focus-visible:outline-brand-600 xl:min-h-0 xl:overflow-y-auto xl:overscroll-contain xl:pr-1.5"
            >
              <ProfileHeaderCard
                profile={profile}
                showBio={false}
                isOwnProfile={profile.is_own_profile}
                isFollowing={profile.is_following}
                isFollowPending={toggleFollowMutation.isPending}
                onUploadAvatar={handleUploadAvatar}
                isAvatarUploading={uploadAvatarMutation.isPending}
                onEditProfile={() => navigate('/settings')}
                onToggleFollow={handleToggleFollow}
              />

              {(profile.community_profile?.bio || profile.is_own_profile) && (
                <ProfileBioCard
                  bio={profile.community_profile?.bio}
                  isOwnProfile={profile.is_own_profile}
                />
              )}

              <ProfilePostsList
                posts={profile.posts}
                author={{
                  id: profile.user.id,
                  name: profile.user.name,
                  username: profile.community_profile?.username ?? '',
                  headline: profile.community_profile?.headline ?? '',
                  avatar_url: profile.user.avatar_url ?? null,
                }}
                isOwnProfile={profile.is_own_profile}
                onOpenCommunity={() => navigate('/community')}
                onCreatePost={() => navigate('/community?compose=1')}
              />

              <ProfileAchievements
                achievements={profile.achievements}
                isOwnProfile={profile.is_own_profile}
              />
            </section>
            <aside className="min-w-0 xl:min-h-0" aria-label="Thông tin học tập">
              <ProfileStatsCard stats={profile.stats} gamification={profile.gamification} />
            </aside>
          </div>
        )}
      </div>
    </StudentPageLayout>
  );
}
