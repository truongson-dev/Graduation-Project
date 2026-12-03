import { useQuery } from '@tanstack/react-query';
import { api, endpoints } from '@/core/api/client';

export interface TeacherClass { id: number; name: string; code: string; description?: string | null; students_count: number; students?: Array<{ id: number; name: string; email: string; status: string }> }
export function useTeacherClasses() { return useQuery({ queryKey: ['teacher', 'classes'], queryFn: async () => (await api.get<{ data: TeacherClass[] }>(endpoints.teacher.classes)).data.data }); }
export function useTeacherClass(id: number | null) { return useQuery({ queryKey: ['teacher', 'class', id], enabled: Boolean(id), queryFn: async () => (await api.get<{ data: TeacherClass }>(endpoints.teacher.class(id!))).data.data }); }
