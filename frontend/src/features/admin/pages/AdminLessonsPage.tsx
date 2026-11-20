import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  FileText,
  HelpCircle,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { getApiError } from '@/core/api/client';
import {
  useAdminLearningPaths,
  useAdminLessons,
  useCreateLesson,
  useDeleteLesson,
  useUpdateLesson,
  type AdminLesson,
  type LessonType,
} from '../api/adminCurriculum';
import { AdminShell } from '../components/AdminShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PaginationBar } from '../components/PaginationBar';
import { LessonEditorModal } from '../curriculum/LessonEditorModal/LessonEditorModal';

const TYPE_FILTERS: Array<{ label: string; value: string }> = [
  { label: 'Tất cả loại bài', value: '' },
  { label: 'Lý thuyết', value: 'theory' },
  { label: 'Trắc nghiệm', value: 'quiz' },
  { label: 'Thực hành viết', value: 'writing' },
];

export function AdminLessonsPage() {
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [page, setPage] = useState(1);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const queryParams = useMemo(
    () => ({
      search: debouncedSearch || undefined,
      type: typeFilter || undefined,
      page,
      per_page: 15,
    }),
    [debouncedSearch, typeFilter, page]
  );

  const { data: lessonsResponse, isLoading } = useAdminLessons(queryParams);
  const { data: paths = [] } = useAdminLearningPaths();

  // Flatten all sections for Section dropdown in modal
  const allSections = useMemo(() => {
    const list: Array<{ id: number; title: string }> = [];
    paths.forEach((p) => {
      p.sections?.forEach((s) => {
        list.push({ id: s.id, title: `${p.title} ➔ ${s.title}` });
      });
    });
    return list;
  }, [paths]);

  // Modal & Confirm states
  const [editorModalOpen, setEditorModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<AdminLesson | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<AdminLesson | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Mutations
  const createLessonMutation = useCreateLesson();
  const updateLessonMutation = useUpdateLesson();
  const deleteLessonMutation = useDeleteLesson();

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleteError(null);
      await deleteLessonMutation.mutateAsync(deleteTarget.id);
      toast.success('Xóa bài học thành công.');
      setDeleteTarget(null);
    } catch (err) {
      const msg = getApiError(err).message || 'Không thể xóa vì đã có học viên làm bài.';
      setDeleteError(msg);
      toast.error(msg);
    }
  };

  const renderTypeBadge = (type: LessonType) => {
    switch (type) {
      case 'theory':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700 border border-blue-200">
            <BookOpen className="w-3 h-3" /> Lý thuyết
          </span>
        );
      case 'quiz':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-purple-50 px-2 py-0.5 text-xs font-bold text-purple-700 border border-purple-200">
            <HelpCircle className="w-3 h-3" /> Trắc nghiệm
          </span>
        );
      case 'writing':
        return (
          <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700 border border-amber-200">
            <FileText className="w-3 h-3" /> Thực hành viết
          </span>
        );
      default:
        return null;
    }
  };

  const lessonsList = lessonsResponse?.data || [];

  return (
    <AdminShell
      title="Quản lý bài học"
      description="Tra cứu, tìm kiếm và chỉnh sửa nội dung bài học lý thuyết, trắc nghiệm và bài viết tự luận."
      action={
        <button
          type="button"
          onClick={() => {
            setEditingLesson(null);
            setEditorModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-blue-700 transition"
        >
          <Plus className="w-4 h-4" />
          Tạo bài học mới
        </button>
      }
    >
      <div className="space-y-6">
        {/* Toolbar & Filters */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex flex-1 items-center gap-3 min-w-[280px]">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm kiếm bài học theo tiêu đề..."
                className="w-full h-10 pl-10 pr-4 text-xs font-medium rounded-xl border border-slate-200 bg-slate-50/50 focus:bg-white focus:outline-none focus:border-blue-600 transition"
              />
            </div>
          </div>

          {/* Type Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {TYPE_FILTERS.map((f) => {
              const active = typeFilter === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => {
                    setTypeFilter(f.value);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 text-xs font-bold rounded-xl transition shrink-0 ${
                    active
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Lessons Table Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center p-16">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
              <p className="mt-3 text-sm text-slate-500 font-medium">Đang tải danh sách bài học...</p>
            </div>
          ) : lessonsList.length === 0 ? (
            <div className="text-center p-16">
              <FileText className="w-12 h-12 text-slate-400 mx-auto mb-3" />
              <h3 className="text-base font-extrabold text-[#19345d]">Không tìm thấy bài học nào</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {debouncedSearch || typeFilter
                  ? 'Không có bài học nào khớp với bộ lọc tìm kiếm hiện tại.'
                  : 'Chưa có bài học nào trong hệ thống.'}
              </p>
              {(debouncedSearch || typeFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput('');
                    setDebouncedSearch('');
                    setTypeFilter('');
                  }}
                  className="mt-4 px-4 py-2 text-xs font-bold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-xl transition"
                >
                  Xóa bộ lọc
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-700">
                <thead className="border-b border-slate-200 bg-slate-50/75 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">
                      # ID
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      Tiêu đề bài học
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      Loại bài
                    </th>
                    <th scope="col" className="px-5 py-3.5">
                      Phần học / Lộ trình
                    </th>
                    <th scope="col" className="px-5 py-3.5 text-center">
                      Điểm đạt
                    </th>
                    <th scope="col" className="px-5 py-3.5 text-center">
                      Thưởng XP
                    </th>
                    <th scope="col" className="px-5 py-3.5 text-right">
                      Thao tác
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lessonsList.map((lesson) => {
                    const sectionTitle = lesson.section?.title;
                    const pathTitle = lesson.section?.learning_path?.title;

                    return (
                      <tr key={lesson.id} className="hover:bg-slate-50/80 transition">
                        <td className="px-5 py-3.5 text-xs font-bold text-slate-400">
                          #{lesson.id}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-extrabold text-[#19345d]">{lesson.title}</p>
                          <p className="text-xs text-slate-400">Thứ tự: {lesson.sort_order}</p>
                        </td>
                        <td className="px-5 py-3.5">{renderTypeBadge(lesson.type)}</td>
                        <td className="px-5 py-3.5 text-xs">
                          {sectionTitle ? (
                            <div>
                              <p className="font-bold text-slate-700">{sectionTitle}</p>
                              {pathTitle && <p className="text-slate-400">{pathTitle}</p>}
                            </div>
                          ) : (
                            <span className="text-slate-400 italic">Chưa gán</span>
                          )}
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <span className="inline-block rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                            {lesson.pass_threshold}%
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <span className="inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-extrabold text-emerald-700 border border-emerald-200">
                            +{lesson.xp_reward} XP
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingLesson(lesson);
                                setEditorModalOpen(true);
                              }}
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition"
                              title="Chỉnh sửa bài học"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setDeleteError(null);
                                setDeleteTarget(lesson);
                              }}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                              title="Xóa bài học"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {lessonsResponse && (
            <div className="p-4 border-t border-slate-100">
              <PaginationBar
                currentPage={lessonsResponse.current_page}
                totalPages={lessonsResponse.last_page}
                total={lessonsResponse.total}
                perPage={lessonsResponse.per_page}
                onPageChange={(p) => setPage(p)}
              />
            </div>
          )}
        </div>
      </div>

      {/* Lesson Editor Modal */}
      <LessonEditorModal
        isOpen={editorModalOpen}
        onClose={() => setEditorModalOpen(false)}
        lesson={editingLesson}
        sections={allSections}
        onSave={async (payload) => {
          if (editingLesson) {
            await updateLessonMutation.mutateAsync({
              id: editingLesson.id,
              ...payload,
            });
            toast.success('Cập nhật bài học thành công.');
          } else {
            await createLessonMutation.mutateAsync({
              ...payload,
              section_id: payload.section_id || allSections[0]?.id || 1,
            });
            toast.success('Tạo bài học mới thành công.');
          }
        }}
      />

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => {
          setDeleteTarget(null);
          setDeleteError(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Xác nhận xóa bài học"
        description={
          deleteError ? (
            <div className="p-3 mt-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {deleteError}
            </div>
          ) : (
            `Bạn có chắc chắn muốn xóa bài học "${deleteTarget?.title}"? Hành động này không thể hoàn tác.`
          )
        }
        confirmLabel="Xóa bài học"
        variant="danger"
        isLoading={deleteLessonMutation.isPending}
      />
    </AdminShell>
  );
}
