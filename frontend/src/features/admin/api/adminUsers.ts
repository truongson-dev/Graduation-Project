import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, endpoints } from '@/core/api/client';
import type { PaginationMeta } from '../components/PaginationBar';

export type AdminUserRole = 'student' | 'instructor' | 'admin';
export type AdminUserStatus = 'active' | 'suspended';

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  avatar_url?: string | null;
  roles: string[];
  status: AdminUserStatus;
  email_verified_at?: string | null;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface AdminUserAnalytics {
  total_sessions: number;
  average_score: number;
  completed_lessons: number;
  current_streak: number;
}

export interface AdminUserDetail extends AdminUser {
  analytics?: AdminUserAnalytics;
}

export interface AdminUsersQueryParams {
  search?: string;
  status?: string;
  role?: string;
  page?: number;
  per_page?: number;
}

export interface AdminUsersResponse {
  data: AdminUser[];
  meta: PaginationMeta;
  links?: Record<string, unknown>;
}

export interface CreateAdminUserInput {
  name: string;
  email: string;
  password: string;
  role: AdminUserRole;
}

export interface UpdateAdminUserInput {
  id: number;
  name?: string;
  email?: string;
  role?: AdminUserRole;
}

export interface UpdateAdminUserStatusInput {
  id: number;
  status: AdminUserStatus;
}

export interface ResetAdminUserPasswordInput {
  id: number;
  password?: string;
}

export interface ResetPasswordResponseData {
  user: AdminUser;
  password: string;
}

export function useAdminUsers(params: AdminUsersQueryParams = {}) {
  return useQuery({
    queryKey: ['admin', 'users', params],
    queryFn: async () => {
      const response = await api.get<AdminUsersResponse>(endpoints.admin.users, { params });
      return response.data;
    },
    staleTime: 30_000,
  });
}

export function useAdminUserDetail(id: number | null | undefined) {
  return useQuery({
    queryKey: ['admin', 'users', id],
    queryFn: async () => {
      if (!id) throw new Error('User ID is required');
      const response = await api.get<{ data: AdminUserDetail }>(endpoints.admin.user(id));
      return response.data;
    },
    enabled: typeof id === 'number' && id > 0,
    staleTime: 30_000,
  });
}

export function useCreateAdminUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: CreateAdminUserInput) => {
      const response = await api.post<{ data: AdminUser; message: string }>(
        endpoints.admin.users,
        payload,
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
  });
}

export function useUpdateAdminUser() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, ...payload }: UpdateAdminUserInput) => {
      const response = await api.patch<{ data: AdminUser; message: string }>(
        endpoints.admin.user(id),
        payload,
      );
      return response.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'users', variables.id] });
    },
  });
}

export function useUpdateAdminUserStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, status }: UpdateAdminUserStatusInput) => {
      const response = await api.patch<{ data: AdminUser; message: string }>(
        endpoints.admin.userStatus(id),
        { status },
      );
      return response.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'users', variables.id] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'dashboard'] });
    },
  });
}

export function useResetAdminUserPassword() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, password }: ResetAdminUserPasswordInput) => {
      const response = await api.post<{ data: ResetPasswordResponseData; message: string }>(
        endpoints.admin.userResetPassword(id),
        password ? { password } : {},
      );
      return response.data;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'users', variables.id] });
    },
  });
}
