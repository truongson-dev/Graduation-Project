import type { CommunityPostMedia } from '@/features/community/types/community';

export interface UserProfileUser {
  id: number;
  name: string;
  email: string | null;
  avatar_url?: string | null;
  created_at?: string | null;
}

export interface ProfileCommunityProfile {
  username?: string | null;
  headline?: string | null;
  bio?: string | null;
}

export interface ProfileStats {
  presentation_count: number;
  average_score: number;
  practice_duration_minutes: number;
  followers_count: number;
  following_count: number;
}

export interface ProfileAchievement {
  id: string;
  name: string;
  icon: string;
  unlocked_at?: string | null;
}

export interface ProfilePostAuthor {
  id: number;
  name: string;
  username: string;
  headline: string;
  avatar_url: string | null;
}

export interface ProfilePostRepostTarget {
  id: number;
  content: string;
  media?: CommunityPostMedia[];
  topic?: string | null;
  likes_count: number;
  replies_count: number;
  reposts_count?: number;
  created_at?: string | null;
  is_reply?: boolean;
  author?: ProfilePostAuthor | null;
}

export interface ProfilePost {
  id: number;
  content: string;
  media?: CommunityPostMedia[];
  topic?: string | null;
  likes_count: number;
  replies_count: number;
  reposts_count?: number;
  created_at?: string | null;
  is_repost?: boolean;
  repost_of?: ProfilePostRepostTarget | null;
}

export interface ProfileGamification {
  total_xp: number;
  current_streak: number;
  tournament_tier: string;
}

export interface UserProfileData {
  user: UserProfileUser;
  community_profile?: ProfileCommunityProfile | null;
  stats: ProfileStats;
  gamification?: ProfileGamification | null;
  achievements: ProfileAchievement[];
  posts: ProfilePost[];
  is_own_profile: boolean;
  is_following?: boolean;
}

export interface UpdateProfilePayload {
  name?: string;
  username?: string | null;
  avatar_url?: string | null;
  headline?: string | null;
  bio?: string | null;
}

export interface ChangePasswordPayload {
  current_password: string;
  new_password: string;
  new_password_confirmation: string;
}

export interface ChangePasswordResponse {
  message: string;
}
