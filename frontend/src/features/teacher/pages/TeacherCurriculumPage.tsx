import { AdminCurriculumPage } from '@/features/admin/pages/AdminCurriculumPage';
import { teacherNavItems } from './TeacherPages';

export function TeacherCurriculumPage() {
  return <AdminCurriculumPage teacherMode navItems={teacherNavItems} />;
}
