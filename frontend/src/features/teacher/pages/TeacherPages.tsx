import React, { useMemo } from 'react';
import { AdminShell, type AdminNavItem } from '@/features/admin/components/AdminShell';
import { useAdminLearningPaths } from '@/features/admin/api/adminCurriculum';
import { useAdminDashboard } from '@/features/admin/api/adminDashboard';
import { useTeacherClasses, useTeacherClass } from '../api/teacherClasses';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  BarChart3,
  Bell,
  BookOpen,
  Brain,
  ClipboardCheck,
  ClipboardList,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Users,
} from 'lucide-react';

export const teacherNavItems: AdminNavItem[] = [
  { label: 'Tổng quan', icon: LayoutDashboard, to: '/teacher' },
  { label: 'Lớp học', icon: GraduationCap, to: '/teacher/classes' },
  { label: 'Khóa học & nội dung', icon: BookOpen, to: '/teacher/curriculum' },
  { label: 'Bài tập', icon: ClipboardList, to: '/teacher/exercises' },
  { label: 'Bài tập đã giao', icon: ClipboardCheck, to: '/teacher/assignments' },
  { label: 'Điểm & tiến bộ', icon: BarChart3, to: '/teacher/progress' },
  { label: 'Báo cáo AI', icon: Brain, to: '/teacher/ai-reports' },
];

const sections: Record<string, { title: string; description: string; icon: typeof Users }> = {
  classes: { title: 'Lớp học', description: 'Quản lý lớp, lịch học và tiến độ theo từng nhóm.', icon: GraduationCap },
  students: { title: 'Sinh viên', description: 'Theo dõi danh sách và mức độ tham gia của sinh viên.', icon: Users },
  materials: { title: 'Tài liệu', description: 'Tạo và chia sẻ tài liệu học tập theo chủ đề.', icon: FileText },
  exercises: { title: 'Bài tập', description: 'Thiết kế hoạt động luyện tập và bộ câu hỏi ôn tập.', icon: ClipboardList },
  assignments: { title: 'Bài tập đã giao', description: 'Theo dõi các bài tập đã giao và thời hạn hoàn thành.', icon: ClipboardCheck },
  progress: { title: 'Điểm & tiến bộ', description: 'Xem kết quả, điểm số và sự tiến bộ của từng sinh viên.', icon: BarChart3 },
  'ai-reports': { title: 'Báo cáo AI', description: 'Phân tích gợi ý từ AI để hỗ trợ phản hồi người học.', icon: Brain },
  notifications: { title: 'Thông báo', description: 'Các thông báo dành cho giáo viên sẽ xuất hiện tại đây.', icon: Bell },
};

export function TeacherPages({ section = 'dashboard' }: { section?: string }) {
  const curriculum = useAdminLearningPaths();
  const dashboard = useAdminDashboard();
  const classes = useTeacherClasses();
  const [selectedClassId, setSelectedClassId] = React.useState<number | null>(null);
  const selectedClass = useTeacherClass(selectedClassId);
  const isDashboard = section === 'dashboard';
  const module = sections[section] ?? sections.classes;
  const Icon = isDashboard ? GraduationCap : module.icon;

  return (
    <AdminShell
      navItems={teacherNavItems}
      basePath="/teacher"
      roleLabel="Giáo viên"
      navigationLabel="Điều hướng Giáo viên"
      title={isDashboard ? 'Tổng quan giảng dạy' : module.title}
      description={isDashboard ? 'Không gian quản lý lớp học, bài tập và tiến bộ của sinh viên.' : module.description}
    >
      {isDashboard ? (
        <>
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#18345c] via-[#285b86] to-[#9bdcc6] p-6 text-white shadow-lg sm:p-8">
            <div className="relative z-10 max-w-2xl">
              <h2 className="mt-3 text-2xl font-black sm:text-3xl">Chào mừng trở lại, Giáo viên!</h2>
              <p className="mt-2 text-sm text-white/85">Tất cả công cụ cần thiết để tổ chức việc học và đồng hành cùng sinh viên.</p>
            </div>
            <GraduationCap className="absolute -right-4 -top-8 size-48 text-white/15" />
          </section>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: 'Khóa học đang quản lý', value: curriculum.data?.length ?? '—', icon: BookOpen, tone: 'bg-emerald-50 text-emerald-700' },
              { label: 'Phần học', value: curriculum.data?.reduce((sum, path) => sum + (path.sections?.length ?? 0), 0) ?? '—', icon: GraduationCap, tone: 'bg-blue-50 text-blue-700' },
              { label: 'Bài học', value: curriculum.data?.reduce((sum, path) => sum + (path.sections?.reduce((total, section) => total + (section.lessons?.length ?? 0), 0) ?? 0), 0) ?? '—', icon: ClipboardCheck, tone: 'bg-amber-50 text-amber-700' },
            ].map(({ label, value, icon: StatIcon, tone }) => (
              <Card key={label} className="border-slate-200 bg-white py-0 shadow-sm">
                <CardContent className="p-4"><span className={`flex size-10 items-center justify-center rounded-xl ${tone}`}><StatIcon className="size-5" /></span><p className="mt-4 text-xs font-semibold text-slate-500">{label}</p><p className="mt-1 text-2xl font-black text-[#18345c]">{value}</p></CardContent>
              </Card>
            ))}
          </section>
          <section className="grid gap-6 xl:grid-cols-[1.3fr_1fr]">
            <Card className="border-slate-200 bg-white shadow-sm"><CardHeader><CardTitle className="text-[#18345c]">Khóa học của bạn</CardTitle><CardDescription>Dữ liệu lấy trực tiếp từ chương trình học hiện có.</CardDescription></CardHeader><CardContent><div className="space-y-2">{(curriculum.data ?? []).slice(0, 5).map((path) => <div key={path.id} className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-3"><div><p className="text-sm font-bold text-slate-700">{path.title}</p><p className="text-xs text-slate-400">{path.sections?.length ?? 0} phần học</p></div><Badge variant="outline" className="border-emerald-200 text-emerald-700">{path.is_active === false ? 'Nháp' : 'Đang hoạt động'}</Badge></div>)}{!curriculum.isPending && !curriculum.data?.length && <EmptyState icon={BookOpen} text="Chưa có khóa học" />}{curriculum.isError && <p className="text-xs text-rose-600">Không thể tải dữ liệu khóa học.</p>}</div></CardContent></Card>
            <Card className="border-slate-200 bg-white shadow-sm"><CardHeader><CardTitle className="text-[#18345c]">Việc cần làm</CardTitle><CardDescription>Ưu tiên xử lý trong tuần này.</CardDescription></CardHeader><CardContent><EmptyState icon={ClipboardCheck} text="Chưa có việc cần làm" /></CardContent></Card>
          </section>
        </>
      ) : section === 'classes' ? (
        selectedClassId === null ? <ClassList classes={classes.data ?? []} isPending={classes.isPending} onSelect={setSelectedClassId} /> : <Card className="border-slate-200 bg-white shadow-sm"><CardHeader><button type="button" onClick={() => setSelectedClassId(null)} className="w-fit text-xs font-bold text-[#0b8f8d] hover:underline">← Quay lại danh sách lớp</button><CardTitle className="text-[#18345c]">{selectedClass.data?.name}</CardTitle><CardDescription>{selectedClass.data?.description}</CardDescription></CardHeader><CardContent className="p-0"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs text-slate-400"><tr><th className="px-5 py-3">Tên sinh viên</th><th className="px-5 py-3">Email</th><th className="px-5 py-3">Trạng thái</th></tr></thead><tbody className="divide-y divide-slate-100">{selectedClass.data?.students?.map((student) => <tr key={student.id}><td className="px-5 py-3 font-semibold text-slate-700">{student.name}</td><td className="px-5 py-3 text-slate-500">{student.email}</td><td className="px-5 py-3 text-emerald-700">{student.status === 'active' ? 'Đang hoạt động' : 'Tạm khóa'}</td></tr>)}</tbody></table></CardContent></Card>
      ) : section === 'progress' ? (
        <Card className="border-slate-200 bg-white shadow-sm"><CardHeader><CardTitle className="text-[#18345c]">Điểm & tiến độ lớp phụ trách</CardTitle><CardDescription>Số liệu lấy từ hoạt động học tập và phiên luyện tập trong hệ thống.</CardDescription></CardHeader><CardContent><div className="grid gap-4 sm:grid-cols-3">{[['Sinh viên hoạt động', dashboard.data?.users.active_today ?? '—'], ['Điểm AI trung bình', dashboard.data?.ai.average_score ?? '—'], ['Bài tập đang hoạt động', dashboard.data?.exercises.active ?? '—']].map(([label, value]) => <div key={label as string} className="rounded-2xl bg-slate-50 p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-2xl font-black text-[#18345c]">{value}</p></div>)}</div></CardContent></Card>
      ) : (
        <Card className="border-slate-200 bg-white shadow-sm"><CardContent className="flex min-h-80 flex-col items-center justify-center text-center"><span className="flex size-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700"><Icon className="size-8" /></span><h2 className="mt-5 text-xl font-extrabold text-[#18345c]">{module.title}</h2><p className="mt-2 max-w-md text-sm text-slate-500">{module.description}</p><Badge variant="outline" className="mt-5 border-emerald-200 bg-emerald-50 text-emerald-700">Đang chuẩn bị dữ liệu</Badge></CardContent></Card>
      )}
    </AdminShell>
  );
}

function EmptyState({ icon: Icon, text }: { icon: typeof BookOpen; text: string }) {
  return <div className="flex min-h-32 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 text-center"><Icon className="size-7 text-slate-300" /><p className="mt-3 text-sm text-slate-400">{text}</p></div>;
}

function ClassList({ classes, isPending, onSelect }: { classes: Array<{ id: number; name: string; code: string; description?: string | null; students_count: number }>; isPending: boolean; onSelect: (id: number) => void }) {
  const [query, setQuery] = React.useState('');
  const [page, setPage] = React.useState(1);
  const filtered = useMemo(() => classes.filter((item) => `${item.name} ${item.code}`.toLowerCase().includes(query.toLowerCase())), [classes, query]);
  const visible = filtered.slice((page - 1) * 6, page * 6);
  return <div className="space-y-5"><div className="max-w-md"><input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder="Tìm kiếm lớp học..." className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-[#0cb5b2]" /></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{visible.map((item) => <button key={item.id} type="button" onClick={() => onSelect(item.id)} className="rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[#0cb5b2] hover:shadow-md"><div className="flex items-center justify-between"><Users className="size-5 text-slate-400" /></div><h3 className="mt-5 text-lg font-extrabold text-[#18345c]">{item.name}</h3><p className="mt-2 text-xs text-slate-500">{item.description}</p><p className="mt-4 text-xs font-bold text-[#0b8f8d]">{item.students_count} sinh viên</p></button>)}{!isPending && !visible.length && <EmptyState icon={GraduationCap} text="Không tìm thấy lớp học" />}</div>{filtered.length > 6 && <div className="flex justify-center gap-2"><button type="button" disabled={page === 1} onClick={() => setPage((value) => value - 1)} className="rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40">Trước</button><span className="px-2 py-1.5 text-xs text-slate-500">Trang {page} / {Math.ceil(filtered.length / 6)}</span><button type="button" disabled={page >= Math.ceil(filtered.length / 6)} onClick={() => setPage((value) => value + 1)} className="rounded-lg border px-3 py-1.5 text-xs disabled:opacity-40">Sau</button></div>}</div>;
}
