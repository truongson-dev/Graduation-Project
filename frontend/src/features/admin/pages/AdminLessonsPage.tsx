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
  Video,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DataTableExport } from '@/components/ui/data-table-export';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/sonner';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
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
import { isPublishedCourseVisible } from '@/features/learning/courseVisibility';

const TYPE_FILTERS: Array<{ label: string; value: string }> = [
  { label: 'Tất cả loại bài', value: '' },
  { label: 'Video bài giảng', value: 'video' },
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
    [debouncedSearch, typeFilter, page],
  );

  const { data: lessonsResponse, isLoading } = useAdminLessons(queryParams);
  const { data: paths = [] } = useAdminLearningPaths();
  const visiblePaths = paths.filter((path) => isPublishedCourseVisible(path.slug));

  // Flatten all sections for Section dropdown in modal
  const allSections = useMemo(() => {
    const list: Array<{ id: number; title: string }> = [];
    visiblePaths.forEach((p) => {
      p.sections?.forEach((s) => {
        list.push({ id: s.id, title: `${p.title} ➔ ${s.title}` });
      });
    });
    return list;
  }, [visiblePaths]);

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
          <Badge
            variant="outline"
            className="gap-1 rounded-md border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700"
          >
            <BookOpen className="size-3" /> Lý thuyết
          </Badge>
        );
      case 'quiz':
        return (
          <Badge
            variant="outline"
            className="gap-1 rounded-md border-purple-200 bg-purple-50 px-2 py-0.5 text-xs font-bold text-purple-700"
          >
            <HelpCircle className="size-3" /> Trắc nghiệm
          </Badge>
        );
      case 'writing':
        return (
          <Badge
            variant="outline"
            className="gap-1 rounded-md border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700"
          >
            <FileText className="size-3" /> Thực hành viết
          </Badge>
        );
      case 'video':
        return (
          <Badge
            variant="outline"
            className="gap-1 rounded-md border-teal-200 bg-teal-50 px-2 py-0.5 text-xs font-bold text-teal-700"
          >
            <Video className="size-3" /> Video
          </Badge>
        );
      default:
        return (
          <Badge
            variant="outline"
            className="gap-1 rounded-md border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-bold text-slate-600"
          >
            {type}
          </Badge>
        );
    }
  };

  const lessonsList = lessonsResponse?.data || [];

  const lessonExportColumns = useMemo(
    () => [
      { id: 'id', header: 'Mã ID', accessor: (l: AdminLesson) => `#${l.id}` },
      { id: 'title', header: 'Tiêu đề bài học', accessor: (l: AdminLesson) => l.title },
      {
        id: 'type',
        header: 'Loại bài học',
        accessor: (l: AdminLesson) =>
          l.type === 'video'
            ? 'Video'
            : l.type === 'theory'
              ? 'Lý thuyết'
              : l.type === 'quiz'
                ? 'Trắc nghiệm'
                : 'Thực hành viết',
      },
      {
        id: 'section',
        header: 'Phần học',
        accessor: (l: AdminLesson) => l.section?.title || 'Chưa gán',
      },
      {
        id: 'learning_path',
        header: 'Lộ trình',
        accessor: (l: AdminLesson) => l.section?.learning_path?.title || '—',
      },
      {
        id: 'pass_threshold',
        header: 'Điểm đạt',
        accessor: (l: AdminLesson) => `${l.pass_threshold}%`,
      },
      {
        id: 'xp_reward',
        header: 'Thưởng XP',
        accessor: (l: AdminLesson) => `+${l.xp_reward} XP`,
      },
      {
        id: 'sort_order',
        header: 'Thứ tự',
        accessor: (l: AdminLesson) => l.sort_order,
      },
    ],
    [],
  );

  return (
    <AdminShell
      title="Quản lý bài học"
      description="Tra cứu, tìm kiếm và chỉnh sửa nội dung bài học lý thuyết, trắc nghiệm và bài viết tự luận."
      action={
        <div className="flex items-center gap-2">
          <DataTableExport
            data={lessonsList}
            columns={lessonExportColumns}
            title="Danh sách bài học"
            fileName="danh-sach-bai-hoc"
          />
          <Button
            type="button"
            onClick={() => {
              setEditingLesson(null);
              setEditorModalOpen(true);
            }}
            className="gap-2 rounded-xl bg-[#0cb5b2] text-xs font-bold text-white shadow-sm hover:bg-[#0aa39f]"
          >
            <Plus className="size-4" />
            <span>Tạo bài học mới</span>
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Toolbar & Filters */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <div className="flex min-w-[280px] flex-1 items-center gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm kiếm bài học theo tiêu đề..."
                className="h-10 rounded-xl border-slate-200 bg-slate-50/50 pl-10 pr-4 text-xs font-medium transition focus:border-blue-600 focus:bg-white"
              />
            </div>
          </div>

          {/* Type Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {TYPE_FILTERS.map((f) => {
              const active = typeFilter === f.value;
              return (
                <Button
                  key={f.value}
                  type="button"
                  size="sm"
                  variant={active ? 'default' : 'secondary'}
                  onClick={() => {
                    setTypeFilter(f.value);
                    setPage(1);
                  }}
                  className={`h-8 shrink-0 rounded-xl px-3 text-xs font-bold transition ${
                    active
                      ? 'bg-[#0cb5b2] text-white shadow-xs hover:bg-[#0aa39f]'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70 hover:text-slate-900'
                  }`}
                >
                  {f.label}
                </Button>
              );
            })}
          </div>
        </div>

        {/* Lessons Table Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center p-16">
              <Loader2 className="size-8 animate-spin text-blue-600" />
              <p className="mt-3 text-sm font-medium text-slate-500">
                Đang tải danh sách bài học...
              </p>
            </div>
          ) : lessonsList.length === 0 ? (
            <div className="p-16 text-center">
              <FileText className="mx-auto mb-3 size-12 text-slate-400" />
              <h3 className="text-base font-extrabold text-[#19345d]">
                Không tìm thấy bài học nào
              </h3>
              <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
                {debouncedSearch || typeFilter
                  ? 'Không có bài học nào khớp với bộ lọc tìm kiếm hiện tại.'
                  : 'Chưa có bài học nào trong hệ thống.'}
              </p>
              {(debouncedSearch || typeFilter) && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setSearchInput('');
                    setDebouncedSearch('');
                    setTypeFilter('');
                  }}
                  className="mt-4 rounded-xl border-[#9de4e2] bg-[#e8fbfa] text-xs font-bold text-[#087f7c] hover:bg-[#d5f5f3] hover:text-[#066866]"
                >
                  Xóa bộ lọc
                </Button>
              )}
            </div>
          ) : (
            <Table className="w-full text-left text-sm text-slate-700">
              <TableHeader className="border-b border-slate-200 bg-slate-50/75 text-xs font-bold uppercase tracking-wider text-slate-500">
                <TableRow className="hover:bg-transparent">
                  <TableHead className="px-5 py-3.5"># ID</TableHead>
                  <TableHead className="px-5 py-3.5">Tiêu đề bài học</TableHead>
                  <TableHead className="px-5 py-3.5">Loại bài</TableHead>
                  <TableHead className="px-5 py-3.5">Phần học / Lộ trình</TableHead>
                  <TableHead className="px-5 py-3.5 text-center">Điểm đạt</TableHead>
                  <TableHead className="px-5 py-3.5 text-center">Thưởng XP</TableHead>
                  <TableHead className="px-5 py-3.5 text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody className="divide-y divide-slate-100">
                {lessonsList.map((lesson) => {
                  const sectionTitle = lesson.section?.title;
                  const pathTitle = lesson.section?.learning_path?.title;

                  return (
                    <TableRow key={lesson.id} className="transition hover:bg-slate-50/80">
                      <TableCell className="px-5 py-3.5 text-xs font-bold text-slate-400">
                        #{lesson.id}
                      </TableCell>
                      <TableCell className="px-5 py-3.5">
                        <p className="font-extrabold text-[#19345d]">{lesson.title}</p>
                        <p className="text-xs text-slate-400">Thứ tự: {lesson.sort_order}</p>
                      </TableCell>
                      <TableCell className="px-5 py-3.5">{renderTypeBadge(lesson.type)}</TableCell>
                      <TableCell className="px-5 py-3.5 text-xs">
                        {sectionTitle ? (
                          <div>
                            <p className="font-bold text-slate-700">{sectionTitle}</p>
                            {pathTitle && <p className="text-slate-400">{pathTitle}</p>}
                          </div>
                        ) : (
                          <span className="italic text-slate-400">Chưa gán</span>
                        )}
                      </TableCell>
                      <TableCell className="px-5 py-3.5 text-center">
                        <Badge
                          variant="secondary"
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700"
                        >
                          {lesson.pass_threshold}%
                        </Badge>
                      </TableCell>
                      <TableCell className="px-5 py-3.5 text-center">
                        <Badge
                          variant="outline"
                          className="rounded-md border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-extrabold text-emerald-700"
                        >
                          +{lesson.xp_reward} XP
                        </Badge>
                      </TableCell>
                      <TableCell className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setEditingLesson(lesson);
                              setEditorModalOpen(true);
                            }}
                            className="size-8 rounded-lg text-slate-500 hover:bg-[#e8fbfa] hover:text-[#087f7c]"
                            title="Chỉnh sửa bài học"
                          >
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setDeleteError(null);
                              setDeleteTarget(lesson);
                            }}
                            className="size-8 rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            title="Xóa bài học"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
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
