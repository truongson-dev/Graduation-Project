import React, { useRef } from 'react';
import { Calendar, Camera, Loader2, Pencil, UserCheck, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { UserAvatar } from '@/components/layout/UserAvatar';
import { cn } from '@/core/utils/cn';
import type { UserProfileData } from '../types/profile';

export interface ProfileHeaderCardProps {
  profile: UserProfileData;
  isOwnProfile: boolean;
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
  onEditProfile,
  onToggleFollow,
  onUploadAvatar,
  isAvatarUploading = false,
  isFollowing = false,
  isFollowPending = false,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { user, community_profile, stats } = profile;
  const username = community_profile?.username || user.name.toLowerCase().replace(/\s+/g, '');

  const joinedDateFormatted = user.created_at
    ? (() => {
        try {
          const date = new Date(user.created_at);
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
    <div className="group overflow-hidden rounded-[28px] border border-[#0cb5b2]/15 bg-white shadow-[0_18px_55px_-35px_rgba(0,72,188,.55)]">
      {/* Decorative banner */}
      <div className="relative h-40 overflow-hidden bg-gradient-to-br from-[#073b82] via-[#155fd1] to-[#0cb5b2] sm:h-52">
        <img src="/discover-bg.png" alt="" className="absolute inset-0 size-full object-cover opacity-25 mix-blend-screen transition duration-700 group-hover:scale-105" />
        <div className="absolute -right-10 -top-20 size-64 rounded-full border border-white/20" />
        <div className="absolute -bottom-28 left-1/3 size-72 rounded-full border border-white/15" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0048bc]/70 via-transparent to-[#0cb5b2]/55" />
        <div className="absolute bottom-5 left-6 text-white/80 sm:left-8">
          <p className="text-[10px] font-extrabold uppercase tracking-[.24em]">SoftSkill AI</p>
          <p className="mt-1 text-sm font-semibold">Học tập · Luyện tập · Tiến bộ</p>
        </div>
      </div>

      {/* Main content */}
      <div className="relative px-5 pb-7 pt-0 sm:px-8">
        <div className="-mt-14 mb-5 flex flex-col gap-4 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
          {/* Avatar with ring & Facebook-style upload button */}
          <div className="relative w-fit rounded-full bg-white p-1.5 shadow-xl ring-1 ring-[#0cb5b2]/25">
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
                  className="absolute bottom-1 right-1 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#19345d] text-white shadow-md transition-all hover:scale-105 hover:bg-[#0cb5b2] active:scale-95 disabled:opacity-50 cursor-pointer"
                >
                  {isAvatarUploading ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Camera className="size-4" />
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

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-2 sm:self-end">
            {isOwnProfile ? (
              <Button
                onClick={onEditProfile}
                variant="outline"
                className="rounded-xl border-[#0cb5b2]/25 bg-[#e9fbfa] font-bold text-[#087f7c] hover:bg-[#d8f7f5]"
              >
                <Pencil className="size-4 mr-1.5" />
                Chỉnh sửa hồ sơ
              </Button>
            ) : (
              <Button
                onClick={onToggleFollow}
                disabled={isFollowPending}
                variant={isFollowing ? 'outline' : 'default'}
                className={cn(
                  'rounded-xl font-medium transition',
                  !isFollowing && 'bg-[#0cb5b2] hover:bg-[#0aa39f] text-white'
                )}
              >
                {isFollowPending ? (
                  <Loader2 className="size-4 animate-spin mr-1.5" />
                ) : isFollowing ? (
                  <UserCheck className="size-4 mr-1.5" />
                ) : (
                  <UserPlus className="size-4 mr-1.5" />
                )}
                {isFollowing ? 'Đang theo dõi' : 'Theo dõi'}
              </Button>
            )}
          </div>
        </div>

        {/* Identity & Bio */}
        <div className="space-y-2">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[#19345d] sm:text-3xl">
              {user.name}
            </h1>
            <p className="mt-0.5 text-sm font-bold text-[#087f7c]">@{username}</p>
          </div>

          {community_profile?.headline && (
            <p className="text-sm font-semibold text-slate-600">
              {community_profile.headline}
            </p>
          )}

          {community_profile?.bio && (
            <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed pt-1">
              {community_profile.bio}
            </p>
          )}

          {/* Meta details & stats */}
          <div className="flex flex-wrap items-center gap-2.5 pt-3 text-xs sm:text-sm">
            {joinedDateFormatted && (
              <div className="flex items-center gap-1.5 rounded-full bg-[#f0f5fa] px-3 py-1.5 text-slate-600">
                <Calendar className="size-4 text-[#0cb5b2]" />
                <span>Tham gia tháng {joinedDateFormatted}</span>
              </div>
            )}

            <div className="rounded-full bg-[#f0f5fa] px-3 py-1.5">
              <span className="font-extrabold text-[#19345d]">
                {stats.followers_count}
              </span>
              <span className="ml-1 text-slate-500">người theo dõi</span>
            </div>

            <div className="rounded-full bg-[#f0f5fa] px-3 py-1.5">
              <span className="font-extrabold text-[#19345d]">
                {stats.following_count}
              </span>
              <span className="ml-1 text-slate-500">đang theo dõi</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
