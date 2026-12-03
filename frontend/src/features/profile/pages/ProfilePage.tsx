import { useNavigate, useParams } from 'react-router';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { NotFoundPage } from '@/components/NotFoundPage';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/sonner';
import { getApiError } from '@/core/api/client';
import {
  isNumericUsername,
  useMyProfileQuery,
  useToggleFollow,
  useUploadAvatarMutation,
  useUserProfileQuery,
} from '../api/useProfile';
import { ProfileHeaderCard } from '../components/ProfileHeaderCard';
import { ProfileStatsCard } from '../components/ProfileStatsCard';
import { ProfileAchievements } from '../components/ProfileAchievements';
import { ProfilePostsList } from '../components/ProfilePostsList';

function ProfileSkeleton() {
  return (
    <div className="space-y-6" aria-label="Đang tải dữ liệu hồ sơ">
      {/* Hero Skeleton */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white">
        <Skeleton className="h-32 w-full rounded-none sm:h-40" />
        <div className="px-6 pb-6 pt-0">
          <div className="-mt-14 mb-4 flex flex-col gap-4 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
            <Skeleton className="h-24 w-24 rounded-full ring-4 ring-white sm:h-28 sm:w-28" />
            <div className="flex gap-2">
              <Skeleton className="h-9 w-24 rounded-xl" />
              <Skeleton className="h-9 w-32 rounded-xl" />
            </div>
          </div>
          <div className="space-y-2.5">
            <Skeleton className="h-7 w-52 rounded-lg" />
            <Skeleton className="h-4 w-72 rounded-md" />
            <Skeleton className="h-4 w-80 rounded-md" />
          </div>
        </div>
      </div>

      {/* 2-Column Content Skeleton */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <Skeleton className="h-64 w-full rounded-3xl" />
          <Skeleton className="h-56 w-full rounded-3xl" />
        </div>
        <div className="lg:col-span-7">
          <Skeleton className="h-80 w-full rounded-3xl" />
        </div>
      </div>
    </div>
  );
}

export function ProfilePage() {
  const navigate = useNavigate();
  const { username } = useParams<{ username?: string }>();
  const isSpecificUser = Boolean(username);

  const myProfileQuery = useMyProfileQuery({ enabled: !isSpecificUser });
  const userProfileQuery = useUserProfileQuery(username);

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

  if (isNumericUsername(username) || (isError && getApiError(error).status === 404)) {
    return <NotFoundPage />;
  }

  return (
    <StudentPageLayout active="/profile" title="Hồ sơ cá nhân">
      <div className="mx-auto w-full max-w-5xl space-y-6 pb-10">
        {isLoading && <ProfileSkeleton />}

        {isError && (
          <div className="rounded-3xl border border-destructive/20 bg-destructive/5 p-8 text-center shadow-xs">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <AlertCircle className="size-6" />
            </div>
            <h2 className="mb-1 text-base font-bold text-slate-900">
              Không thể tải thông tin hồ sơ
            </h2>
            <p className="mx-auto mb-4 max-w-md text-sm text-slate-500">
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
              className="rounded-xl border-slate-200 cursor-pointer"
            >
              <RefreshCw className="mr-2 size-4" />
              Thử lại
            </Button>
          </div>
        )}

        {profile && !isLoading && (
          <>
            <ProfileHeaderCard
              profile={profile}
              isOwnProfile={profile.is_own_profile}
              isFollowing={profile.is_following}
              isFollowPending={toggleFollowMutation.isPending}
              onUploadAvatar={handleUploadAvatar}
              isAvatarUploading={uploadAvatarMutation.isPending}
              onEditProfile={() => navigate('/settings')}
              onToggleFollow={handleToggleFollow}
            />

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
              <div className="space-y-6 lg:col-span-5">
                <ProfileStatsCard
                  stats={profile.stats}
                  gamification={profile.gamification}
                  onOpenAchievements={() => navigate('/achievements')}
                />

                <ProfileAchievements
                  achievements={profile.achievements}
                  isOwnProfile={profile.is_own_profile}
                />
              </div>

              <div className="lg:col-span-7">
                <ProfilePostsList
                  posts={profile.posts}
                  isOwnProfile={profile.is_own_profile}
                  onOpenCommunity={() => navigate('/community')}
                />
              </div>
            </div>
          </>
        )}
      </div>
    </StudentPageLayout>
  );
}
