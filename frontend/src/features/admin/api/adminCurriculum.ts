import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, endpoints } from '@/core/api/client';
import type { PaginationMeta } from '../components/PaginationBar';

export type LessonType = 'theory' | 'quiz' | 'writing' | 'video' | 'postcard' | 'document';

export interface QuizQuestion {
  text: string;
  options: string[];
  correct: number;
  explanation?: string;
}

export interface TheoryContent {
  markdown: string;
  images?: Array<{ url: string; alt: string }>;
  attachments?: Array<{ url: string; name: string; type: string }>;
}

export interface QuizContent {
  questions: QuizQuestion[];
}

export interface WritingContent {
  prompt: string;
  rubric?: string;
  sample_answer?: string;
  min_words?: number;
}

export type ExerciseQuestionType = 'choice' | 'true_false' | 'fill_blank' | 'arrange' | 'match';

export type AdminExerciseQuestion =
  | {
      type: 'choice';
      question: string;
      options: string[];
      correct: number;
      explanation?: string;
    }
  | {
      type: 'true_false';
      question: string;
      correct: boolean;
      explanation?: string;
    }
  | {
      type: 'fill_blank';
      question: string;
      answer: string;
      accepted_answers?: string[];
      explanation?: string;
    }
  | {
      type: 'arrange';
      question: string;
      items: string[];
      correct_order: string[];
      explanation?: string;
    }
  | {
      type: 'match';
      question: string;
      pairs: Array<{ left: string; right: string }>;
      explanation?: string;
    };

export type LessonContentJson =
  | TheoryContent
  | QuizContent
  | WritingContent
  | Record<string, unknown>;

export interface AdminLesson {
  id: number;
  section_id: number;
  title: string;
  type: LessonType;
  sort_order: number;
  pass_threshold: number;
  xp_reward: number;
  content_json: LessonContentJson;
  section?: {
    id: number;
    title: string;
    course_id: number;
    course?: {
      id: number;
      title: string;
    };
  };
  created_at?: string;
  updated_at?: string;
}

export interface AdminSection {
  id: number;
  course_id: number;
  title: string;
  subtitle?: string | null;
  icon?: string;
  sort_order: number;
  lessons?: AdminLesson[];
  created_at?: string;
  updated_at?: string;
}

export interface AdminCourse {
  id: number;
  title: string;
  slug: string;
  subtitle?: string | null;
  description?: string | null;
  icon?: string;
  sort_order: number;
  is_active?: boolean;
  status?: string;
  sections?: AdminSection[];
  created_at?: string;
  updated_at?: string;
  cover_image_url?: string | null;
  audience?: string | null;
  level?: string | null;
  duration?: string | null;
  objectives?: string | null;
}

export interface AdminLessonsQueryParams {
  search?: string;
  type?: string;
  section_id?: number;
  course_id?: number;
  page?: number;
  per_page?: number;
}

export interface AdminLessonsPaginatedResponse {
  data: AdminLesson[];
  current_page: number;
  last_page: number;
  total: number;
  per_page: number;
  from?: number;
  to?: number;
  meta?: PaginationMeta;
}

export interface CreateCourseInput {
  title: string;
  slug?: string;
  subtitle?: string | null;
  description?: string | null;
  icon?: string;
  sort_order?: number;
  is_active?: boolean;
  status?: string;
  cover_image_url?: string | null;
  audience?: string | null;
  level?: string | null;
  duration?: string | null;
  objectives?: string | null;
}

export interface UpdateCourseInput {
  id: number;
  title?: string;
  slug?: string;
  subtitle?: string | null;
  description?: string | null;
  icon?: string;
  sort_order?: number;
  is_active?: boolean;
  status?: string;
  cover_image_url?: string | null;
  audience?: string | null;
  level?: string | null;
  duration?: string | null;
  objectives?: string | null;
}

export interface CreateSectionInput {
  course_id: number;
  title: string;
  subtitle?: string | null;
  icon?: string;
  sort_order?: number;
}

export interface UpdateSectionInput {
  id: number;
  title?: string;
  subtitle?: string | null;
  icon?: string;
  sort_order?: number;
}

export interface CreateLessonInput {
  section_id: number;
  title: string;
  type: LessonType;
  sort_order?: number;
  pass_threshold?: number;
  xp_reward?: number;
  content_json: LessonContentJson;
}

export interface UpdateLessonInput {
  id: number;
  section_id?: number;
  title?: string;
  type?: LessonType;
  sort_order?: number;
  pass_threshold?: number;
  xp_reward?: number;
  content_json?: LessonContentJson;
}

export interface ReorderLessonItem {
  id: number;
  sort_order: number;
  section_id?: number;
}

// React Query Hooks

export interface AdminCoursesPaginatedResponse {
  data: AdminCourse[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export function useAdminCourses() {
  return useQuery({
    queryKey: ['admin', 'courses'],
    queryFn: async () => {
      const allCourses: AdminCourse[] = [];
      let page = 1;
      let lastPage = 1;

      do {
        const response = await api.get<AdminCoursesPaginatedResponse>(
          endpoints.admin.courses,
          { params: { page, per_page: 100 } },
        );
        const payload = response.data;
        allCourses.push(...(payload.data ?? []));
        lastPage = payload.last_page ?? 1;
        page += 1;
      } while (page <= lastPage);

      return allCourses;
    },
  });
}

export function useAdminCourse(id?: number) {
  return useQuery({
    queryKey: ['admin', 'course', id],
    queryFn: async () => {
      if (!id) return null;
      const response = await api.get<{ data: AdminCourse }>(endpoints.admin.course(id));
      return response.data.data;
    },
    enabled: Boolean(id),
  });
}

export function useCreateCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: CreateCourseInput) => {
      const response = await api.post<{ data: AdminCourse }>(endpoints.admin.courses, data);
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: ['learning'] });
      queryClient.invalidateQueries({ queryKey: ['public-courses'] });
    },
  });
}

export function useUpdateCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: UpdateCourseInput) => {
      const response = await api.put<{ data: AdminCourse }>(endpoints.admin.course(id), data);
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: ['learning'] });
      queryClient.invalidateQueries({ queryKey: ['public-courses'] });
    },
  });
}

export function useDeleteCourse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const response = await api.delete(endpoints.admin.course(id));
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: ['learning'] });
      queryClient.invalidateQueries({ queryKey: ['public-courses'] });
    },
  });
}

export function useCreateSection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ course_id, ...data }: CreateSectionInput) => {
      const response = await api.post<{ data: AdminSection }>(
        endpoints.admin.courseSections(course_id),
        data
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: ['learning'] });
      queryClient.invalidateQueries({ queryKey: ['public-courses'] });
    },
  });
}

export function useUpdateSection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: UpdateSectionInput) => {
      const response = await api.put<{ data: AdminSection }>(endpoints.admin.section(id), data);
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: ['learning'] });
      queryClient.invalidateQueries({ queryKey: ['public-courses'] });
    },
  });
}

export function useDeleteSection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const response = await api.delete(endpoints.admin.section(id));
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: ['learning'] });
      queryClient.invalidateQueries({ queryKey: ['public-courses'] });
    },
  });
}

export function useAdminLessons(params: AdminLessonsQueryParams = {}) {
  return useQuery({
    queryKey: ['admin', 'lessons', params],
    queryFn: async () => {
      const response = await api.get<AdminLessonsPaginatedResponse>(endpoints.admin.lessons, {
        params,
      });
      return response.data;
    },
  });
}

export function useAdminLesson(id?: number) {
  return useQuery({
    queryKey: ['admin', 'lesson', id],
    queryFn: async () => {
      if (!id) return null;
      const response = await api.get<{ data: AdminLesson }>(endpoints.admin.lesson(id));
      return response.data.data;
    },
    enabled: Boolean(id),
  });
}

export function useCreateLesson() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ section_id, ...data }: CreateLessonInput) => {
      const response = await api.post<{ data: AdminLesson }>(
        endpoints.admin.sectionLessons(section_id),
        data
      );
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'lessons'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: ['learning'] });
      queryClient.invalidateQueries({ queryKey: ['public-courses'] });
    },
  });
}

export function useUploadLearningAsset() {
  return useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      const response = await api.post<{ url: string; path: string; name: string }>(
        endpoints.admin.learningAssets,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      );
      return response.data;
    },
  });
}

export function useUpdateLesson() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: UpdateLessonInput) => {
      const response = await api.put<{ data: AdminLesson }>(endpoints.admin.lesson(id), data);
      return response.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'lessons'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: ['learning'] });
      queryClient.invalidateQueries({ queryKey: ['public-courses'] });
    },
  });
}

export function useDeleteLesson() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const response = await api.delete(endpoints.admin.lesson(id));
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'lessons'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: ['learning'] });
      queryClient.invalidateQueries({ queryKey: ['public-courses'] });
    },
  });
}

export function useReorderLessons() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (orders: ReorderLessonItem[]) => {
      const response = await api.patch<{ message: string }>(endpoints.admin.lessonsReorder, {
        orders,
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
      queryClient.invalidateQueries({ queryKey: ['admin', 'lessons'] });
      queryClient.invalidateQueries({ queryKey: ['learning'] });
      queryClient.invalidateQueries({ queryKey: ['public-courses'] });
    },
  });
}
