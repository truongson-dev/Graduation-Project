import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, endpoints } from '@/core/api/client';
import type { PaginationMeta } from '../components/PaginationBar';

export type CommunityModerationStatus = 'published' | 'archived' | 'removed' | 'deleted' | string;
export type CommunityReportStatus = 'pending' | 'resolved' | 'dismissed';
export type CommunityReportReason =
  | 'spam'
  | 'harassment'
  | 'hate'
  | 'misinformation'
  | 'nsfw'
  | 'other';

export interface AdminCommunityAuthor {
  id: number;
  name: string;
  username?: string;
  headline?: string;
  avatar_url?: string | null;
}

export interface AdminCommunityTopicTag {
  id: number;
  slug: string;
  name: string;
  description?: string | null;
  color_token?: string;
  posts_count?: number;
}

export interface AdminCommunityPost {
  id: number;
  root_id: number | null;
  parent_id: number | null;
  repost_of_id?: number | null;
  depth: number;
  body: string | null;
  status: CommunityModerationStatus;
  is_hidden_by_author: boolean;
  likes_count: number;
  replies_count: number;
  reposts_count: number;
  pending_reports_count: number;
  created_at: string | null;
  author: AdminCommunityAuthor | null;
  topic_tag: AdminCommunityTopicTag | null;
}

export interface AdminCommunityReport {
  id: number;
  reason: CommunityReportReason;
  reason_label: string;
  details: string | null;
  status: CommunityReportStatus;
  created_at: string | null;
  resolved_at: string | null;
  resolution_note: string | null;
  reporter: { id: number; name: string } | null;
  resolved_by: { id: number; name: string } | null;
  post: AdminCommunityPost | null;
}

export interface AdminCommunityReportGroup {
  post: AdminCommunityPost;
  pending_reports_count: number;
  latest_reported_at: string | null;
  reports: AdminCommunityReport[];
}

export interface AdminCommunityPostContext {
  target: AdminCommunityPost;
  kind: 'post' | 'reply' | 'repost';
  repost_of: AdminCommunityPost | null;
  root_post: AdminCommunityPost | null;
  ancestors: AdminCommunityPost[];
  replies: AdminCommunityPost[];
  reposts: AdminCommunityPost[];
}

export interface AdminCommunityReportsParams {
  status?: string;
  reason?: string;
  search?: string;
  page?: number;
  per_page?: number;
}

export interface AdminCommunityReportsResponse {
  data: AdminCommunityReportGroup[];
  meta: PaginationMeta;
}

export interface AdminCommunityPostsParams {
  status?: string;
  search?: string;
  page?: number;
  per_page?: number;
}

export interface AdminCommunityPostsResponse {
  data: AdminCommunityPost[];
  meta: PaginationMeta;
}

export interface AdminCommunityMutationResponse<T> {
  data: T;
  message?: string;
}

const DEFAULT_REPORTS_PARAMS: AdminCommunityReportsParams = {};
const DEFAULT_POSTS_PARAMS: AdminCommunityPostsParams = {};

export function useAdminCommunityReports(
  params: AdminCommunityReportsParams = DEFAULT_REPORTS_PARAMS,
) {
  return useQuery({
    queryKey: ['admin', 'community', 'reports', params],
    queryFn: async () => {
      const response = await api.get<AdminCommunityReportsResponse>(
        endpoints.admin.communityReports,
        { params },
      );
      return response.data;
    },
    staleTime: 15_000,
  });
}

export function useAdminCommunityPosts(params: AdminCommunityPostsParams = DEFAULT_POSTS_PARAMS) {
  return useQuery({
    queryKey: ['admin', 'community', 'posts', params],
    queryFn: async () => {
      const response = await api.get<AdminCommunityPostsResponse>(endpoints.admin.communityPosts, {
        params,
      });
      return response.data;
    },
    staleTime: 15_000,
  });
}

export function useAdminCommunityPostContext(postId: number | string | null | undefined) {
  return useQuery({
    queryKey: ['admin', 'community', 'posts', postId, 'context'],
    queryFn: async () => {
      const response = await api.get<{ data: AdminCommunityPostContext }>(
        endpoints.admin.communityPostContext(postId!),
      );
      return response.data.data;
    },
    enabled: postId !== null && postId !== undefined && postId !== '',
    staleTime: 15_000,
  });
}

export function useResolveCommunityReportMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      reportId,
      decision,
      note,
    }: {
      reportId: number;
      decision: 'dismiss' | 'hide' | 'remove';
      note?: string;
    }) => {
      const response = await api.post<AdminCommunityMutationResponse<AdminCommunityReport>>(
        endpoints.admin.communityReportResolve(reportId),
        {
          decision,
          note: note?.trim() ? note.trim() : undefined,
        },
      );
      return response.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'community'] });
    },
  });
}

export function useModerateCommunityPostMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      postId,
      action,
      note,
    }: {
      postId: number;
      action: 'hide' | 'remove' | 'restore';
      note?: string;
    }) => {
      const response = await api.post<AdminCommunityMutationResponse<AdminCommunityPost>>(
        endpoints.admin.communityPostModerate(postId),
        {
          action,
          note: note?.trim() ? note.trim() : undefined,
        },
      );
      return response.data;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'community'] });
    },
  });
}
