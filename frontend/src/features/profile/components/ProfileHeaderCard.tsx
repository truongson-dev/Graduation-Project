import React, { useRef } from 'react';
import { Calendar, Camera, Loader2, Pencil, UserCheck, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { UserAvatar } from '@/components/layout/UserAvatar';
import { cn } from '@/core/utils/cn';
import { TournamentBadge } from '@/features/community/components/leaderboard/TournamentBadge';
import type { UserProfileData } from '../types/profile';

export interface ProfileHeaderCardProps {
  profile: UserProfileData;
  isOwnProfile: boolean;
  showBio?: boolean;
  onEditProfile?: () => void;
  onToggleFollow?: () => void;
  onUploadAvatar?: (file: File) => Promise<void> | void;
  isAvatarUploading?: boolean;
  isFollowing?: boolean;
  isFollowPending?: boolean;
}

export const ProfileHeaderCard: React.FC<ProfileHeaderCardProps> = ({
  profile,
  isOwnProfile,
  showBio = true,
  onEditProfile,
  onToggleFollow,
  onUploadAvatar,
  isAvatarUploading = false,
  isFollowing = false,
  isFollowPending = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user, community_profile, stats, gamification } = profile;
  const username = community_profile?.username || user.name.toLowerCase().replace(/\s+/g, '');

  const joinedDateFormatted = user.created_at
    ? (() => {
        try {
          const date = new Date(user.created_at);
          if (Number.isNaN(date.getTime())) return null;
          return new Intl.DateTimeFormat('vi-VN', {
            month: 'numeric',
            year: 'numeric',
          }).format(date);
        } catch {
          return null;
        }
      })()
    : null;

  return (
    <section
      aria-label="Thông tin hồ sơ"
      className="overflow-hidden rounded-[20px] border border-slate-200/90 bg-white"
    >
      <div className="relative h-36 overflow-hidden bg-[#0a7275] sm:h-48">
        <img
          src="/profile-cover-teal.webp"
          alt=""
          width={2172}
          height={724}
          className="absolute inset-0 size-full object-cover"
        />
      </div>

      {/* Main Content */}
      <div className="relative px-5 pb-6 pt-0 sm:px-8 sm:pb-7">
        <div className="-mt-12 mb-5 flex flex-col gap-4 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
          {/* Framed Avatar + Upload Trigger */}
          <div className="relative w-fit rounded-full border border-slate-200/80 bg-white p-1.5 shadow-sm">
            <UserAvatar
              avatarUrl={user.avatar_url}
              name={user.name}
              size="h-24 w-24 text-xl sm:h-32 sm:w-32"
            />
            {isOwnProfile && onUploadAvatar && (
              <>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isAvatarUploading}
                  aria-label="Cập nhật ảnh đại diện"
                  title="Cập nhật ảnh đại diện"
                  className="absolute bottom-1 right-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-primary text-primary-foreground shadow-sm transition-transform duration-150 hover:scale-105 hover:bg-primary-2 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 disabled:opacity-50"
                >
                  {isAvatarUploading ? (
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Camera className="size-4 stroke-[1.75]" aria-hidden="true" />
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      onUploadAvatar(file);
                    }
                    e.target.value = '';
                  }}
                />
              </>
            )}
          </div>

          {/* Primary Action */}
          <div className="flex flex-wrap items-center gap-2.5 sm:self-end">
            {isOwnProfile ? (
              <Button
                type="button"
                onClick={onEditProfile}
                variant="outline"
                className="h-10 cursor-pointer rounded-xl border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 transition-all duration-150 hover:border-slate-300 hover:bg-slate-50 active:scale-[0.98]"
              >
                <Pencil className="mr-1.5 size-4 stroke-[1.75] text-slate-600" aria-hidden="true" />
                Chỉnh sửa hồ sơ
              </Button>
            ) : (
              <Button
                type="button"
                onClick={onToggleFollow}
                disabled={isFollowPending}
                variant={isFollowing ? 'outline' : 'default'}
                className={cn(
                  'h-10 cursor-pointer rounded-xl px-4 text-sm font-semibold transition-all duration-150 active:scale-[0.98]',
                  isFollowing
                    ? 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                    : 'bg-primary text-primary-foreground hover:bg-primary-2',
                )}
              >
                {isFollowPending ? (
                  <Loader2 className="mr-1.5 size-4 animate-spin" aria-hidden="true" />
                ) : isFollowing ? (
                  <UserCheck className="mr-1.5 size-4 stroke-[1.75]" aria-hidden="true" />
                ) : (
                  <UserPlus className="mr-1.5 size-4 stroke-[1.75]" aria-hidden="true" />
                )}
                {isFollowing ? 'Đang theo dõi' : 'Theo dõi'}
              </Button>
            )}
          </div>
        </div>

        {/* Identity & Bio */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-[30px]">
              {user.name}
            </h1>
            {gamification?.tournament_tier && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-amber-50/70 px-3 py-0.5 text-xs font-semibold text-amber-800">
                <TournamentBadge tier={gamification.tournament_tier} className="size-5" />
                Hạng {gamification.tournament_tier}
              </span>
            )}
          </div>

          <p className="text-sm font-semibold text-brand-600">@{username}</p>

          {community_profile?.headline && (
            <p className="text-[15px] font-medium text-slate-700">{community_profile.headline}</p>
          )}

          {showBio && community_profile?.bio && (
            <p className="max-w-2xl whitespace-pre-line pt-0.5 text-sm leading-relaxed text-slate-600">
              {community_profile.bio}
            </p>
          )}

          {/* Clean Hairline Metadata & Social Counts */}
          <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-100 pt-4 text-sm text-slate-600">
            {joinedDateFormatted && (
              <div className="inline-flex items-center gap-1.5">
                <Calendar className="size-4 text-slate-400 stroke-[1.75]" aria-hidden="true" />
                <span>Tham gia tháng {joinedDateFormatted}</span>
              </div>
            )}

            <div className="inline-flex items-baseline gap-1">
              <span className="font-display font-semibold text-slate-900 tabular-nums">
                {stats.followers_count}
              </span>
              <span className="text-slate-500">người theo dõi</span>
            </div>

            <div className="inline-flex items-baseline gap-1">
              <span className="font-display font-semibold text-slate-900 tabular-nums">
                {stats.following_count}
              </span>
              <span className="text-slate-500">đang theo dõi</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
