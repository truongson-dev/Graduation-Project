import React, { useRef, useState } from 'react';
import {
  Calendar,
  Camera,
  Check,
  Loader2,
  Pencil,
  Share2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { UserAvatar } from '@/components/layout/UserAvatar';
import { getTierSpriteMeta } from '@/features/community/api/tournament';
import { cn } from '@/core/utils/cn';
import { toast } from '@/components/ui/sonner';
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

function formatJoinedMonth(isoDate?: string | null): string | null {
  if (!isoDate) return null;
  try {
    const date = new Date(isoDate);
    if (Number.isNaN(date.getTime())) return null;
    return new Intl.DateTimeFormat('vi-VN', {
      month: 'numeric',
      year: 'numeric',
    }).format(date);
  } catch {
    return null;
  }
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
  const [copiedLink, setCopiedLink] = useState(false);

  const { user, community_profile, stats, gamification } = profile;
  const username = community_profile?.username || user.name.toLowerCase().replace(/\s+/g, '');
  const joinedDateFormatted = formatJoinedMonth(user.created_at);
  const activeTier = gamification?.tournament_tier || null;
  const tierSprite = activeTier ? getTierSpriteMeta(activeTier) : null;

  const handleCopyProfileLink = async () => {
    const profileUrl = `${window.location.origin}/profile/${username}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(profileUrl);
      }
      setCopiedLink(true);
      toast.success('Đã sao chép liên kết hồ sơ');
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      toast.error('Không thể sao chép liên kết lúc này');
    }
  };

  return (
    <section
      aria-label="Thông tin định danh học viên"
      className="relative overflow-hidden rounded-3xl border border-slate-200/85 bg-white shadow-[0_10px_32px_rgba(15,23,42,0.05)]"
    >
      {/* Architectural Navy Cover Banner */}
      <div className="relative h-32 sm:h-40 overflow-hidden bg-gradient-to-br from-[#0f2342] via-[#142b50] to-[#1e4378]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.28) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-sky-400/15 blur-2xl"
        />
      </div>

      {/* Main Profile Content */}
      <div className="relative px-5 pb-6 pt-0 sm:px-7">
        <div className="mb-4 -mt-14 flex flex-col gap-4 sm:-mt-16 sm:flex-row sm:items-end sm:justify-between">
          {/* Avatar */}
          <div className="group relative w-fit rounded-full bg-white ring-4 ring-white shadow-md">
            <UserAvatar
              avatarUrl={user.avatar_url}
              name={user.name}
              size="h-24 w-24 sm:h-28 sm:w-28 text-xl"
            />
            {isOwnProfile && onUploadAvatar && (
              <>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isAvatarUploading}
                  aria-label="Cập nhật ảnh đại diện"
                  title="Cập nhật ảnh đại diện"
                  className="absolute bottom-0.5 right-0.5 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#142b50] text-white shadow-md transition hover:bg-blue-700 active:scale-95 disabled:opacity-50 cursor-pointer sm:h-9 sm:w-9"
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

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2 sm:self-end">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleCopyProfileLink}
              aria-label="Sao chép liên kết hồ sơ"
              className="h-9 rounded-xl border-slate-200/90 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
            >
              {copiedLink ? (
                <Check className="mr-1.5 size-3.5 text-emerald-600" />
              ) : (
                <Share2 className="mr-1.5 size-3.5 text-slate-400" />
              )}
              {copiedLink ? 'Đã sao chép' : 'Chia sẻ'}
            </Button>

            {isOwnProfile ? (
              <Button
                type="button"
                onClick={onEditProfile}
                variant="outline"
                className="h-9 rounded-xl border-slate-200 bg-white px-3.5 text-xs font-bold text-[#142b50] hover:bg-slate-50 cursor-pointer"
              >
                <Pencil className="mr-1.5 size-3.5" />
                Chỉnh sửa hồ sơ
              </Button>
            ) : (
              <Button
                type="button"
                onClick={onToggleFollow}
                disabled={isFollowPending}
                variant={isFollowing ? 'outline' : 'default'}
                className={cn(
                  'h-9 rounded-xl px-4 text-xs font-bold transition cursor-pointer',
                  !isFollowing && 'bg-blue-600 hover:bg-blue-700 text-white',
                )}
              >
                {isFollowPending ? (
                  <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                ) : isFollowing ? (
                  <UserCheck className="mr-1.5 size-3.5" />
                ) : (
                  <UserPlus className="mr-1.5 size-3.5" />
                )}
                {isFollowing ? 'Đang theo dõi' : 'Theo dõi'}
              </Button>
            )}
          </div>
        </div>

        {/* Identity & Bio */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-extrabold tracking-tight text-[#142b50]">
              {user.name}
            </h1>
            <span className="rounded-lg bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700">
              @{username}
            </span>
            {activeTier && tierSprite && (
              <Badge
                variant="outline"
                className="gap-1.5 rounded-full border-slate-200 bg-slate-50/90 px-2.5 py-0.5 text-[11px] font-bold text-slate-700"
              >
                <span
                  aria-hidden="true"
                  className="inline-block h-4 w-4 shrink-0 bg-no-repeat"
                  style={{
                    backgroundImage: "url('/achievement-tiers.png')",
                    backgroundSize: '500% 200%',
                    backgroundPosition: `${tierSprite.column * 25}% ${tierSprite.row * 100}%`,
                  }}
                />
                Giải đấu {activeTier}
              </Badge>
            )}
          </div>

          {community_profile?.headline && (
            <p className="text-sm font-semibold text-slate-700">{community_profile.headline}</p>
          )}

          {community_profile?.bio && (
            <p className="max-w-3xl whitespace-pre-line text-sm leading-relaxed text-slate-600">
              {community_profile.bio}
            </p>
          )}

          {/* Meta & Social Counts */}
          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
            {joinedDateFormatted && (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/75 px-3 py-1.5 font-medium text-slate-500">
                <Calendar className="size-3.5 text-slate-400" aria-hidden="true" />
                <span>Tham gia tháng {joinedDateFormatted}</span>
              </div>
            )}

            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/75 px-3 py-1.5">
              <span className="font-mono font-extrabold text-[#142b50] tabular-nums">
                {stats.followers_count}
              </span>
              <span className="font-medium text-slate-500">người theo dõi</span>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-slate-50/75 px-3 py-1.5">
              <span className="font-mono font-extrabold text-[#142b50] tabular-nums">
                {stats.following_count}
              </span>
              <span className="font-medium text-slate-500">đang theo dõi</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
