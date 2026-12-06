import { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  FileText,
  FolderPlus,
  HelpCircle,
  Layers,
  Loader2,
  MoveDown,
  MoveUp,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { toast } from '@/components/ui/sonner';
import { getApiError } from '@/core/api/client';
import {
  useAdminLearningPaths,
  useCreateLearningPath,
  useUpdateLearningPath,
  useCreateLesson,
  useDeleteLesson,
  useDeleteSection,
  useReorderLessons,
  useUpdateLesson,
  useUpdateSection,
  type AdminLearningPath,
  type AdminLesson,
  type AdminSection,
  type LessonType,
} from '../api/adminCurriculum';
import { AdminShell, type AdminNavItem } from '../components/AdminShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LessonEditorModal } from '../curriculum/LessonEditorModal/LessonEditorModal';
import { SectionModal } from '../curriculum/SectionModal';
import { isPublishedCourseVisible } from '@/features/learning/courseVisibility';

export function AdminCurriculumPage({ teacherMode = false, navItems }: { teacherMode?: boolean; navItems?: AdminNavItem[] }) {
  const { data: paths = [], isLoading } = useAdminLearningPaths();
  const visiblePaths = paths.filter((path) => isPublishedCourseVisible(path.slug));

  const [selectedPathId, setSelectedPathId] = useState<number | null>(null);
  const [createPathOpen, setCreatePathOpen] = useState(false);
  const [editingPath, setEditingPath] = useState<AdminLearningPath | null>(null);
  const [newPath, setNewPath] = useState({ title: '', slug: '', subtitle: '', description: '', cover_image_url: '', audience: '', level: '', duration: '', objectives: '' });
  const createPathMutation = useCreateLearningPath();
  const updatePathMutation = useUpdateLearningPath();
  const [coursePage, setCoursePage] = useState(1);
  const activePath: AdminLearningPath | undefined =
    visiblePaths.find((p) => p.id === selectedPathId) ?? visiblePaths[0];

  // Section collapse state (set of section IDs currently expanded)
  const [expandedSections, setExpandedSections] = useState<Record<number, boolean>>({});

  // Modals state
  const [sectionModalOpen, setSectionModalOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<AdminSection | null>(null);

  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<AdminLesson | null>(null);
  const [activeSectionIdForNewLesson, setActiveSectionIdForNewLesson] = useState<number | null>(null);

  // Confirm delete dialog states
  const [deleteSectionTarget, setDeleteSectionTarget] = useState<AdminSection | null>(null);
  const [deleteLessonTarget, setDeleteLessonTarget] = useState<AdminLesson | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // Mutations
  const updateSectionMutation = useUpdateSection();
  const deleteSectionMutation = useDeleteSection();
  const createLessonMutation = useCreateLesson();
  const updateLessonMutation = useUpdateLesson();
  const deleteLessonMutation = useDeleteLesson();
  const reorderLessonsMutation = useReorderLessons();

  const toggleSection = (sectionId: number) => {
    setExpandedSections((prev) => ({
      ...prev,
      [sectionId]: prev[sectionId] === undefined ? false : !prev[sectionId],
    }));
  };

  const isSectionExpanded = (sectionId: number) => {
    return expandedSections[sectionId] !== false; // Default expanded
  };

  // Reorder sections within current path
  const handleMoveSection = async (section: AdminSection, direction: 'up' | 'down') => {
    if (!activePath?.sections) return;
    const sorted = [...activePath.sections].sort((a, b) => a.sort_order - b.sort_order);
    const index = sorted.findIndex((s) => s.id === section.id);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === sorted.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const otherSection = sorted[targetIndex];

    try {
      const currentOrder = section.sort_order;
      const otherOrder = otherSection.sort_order;
      // swap orders
      await updateSectionMutation.mutateAsync({
        id: section.id,
        sort_order: otherOrder,
      });
      await updateSectionMutation.mutateAsync({
        id: otherSection.id,
        sort_order: currentOrder,
      });
      toast.success('Đã thay đổi thứ tự phần học.');
    } catch (err) {
      toast.error(getApiError(err).message || 'Không thể thay đổi thứ tự phần học.');
    }
  };

  // Reorder lessons within a section
  const handleMoveLesson = async (
    section: AdminSection,
    lesson: AdminLesson,
    direction: 'up' | 'down'
  ) => {
    const lessons = [...(section.lessons || [])].sort((a, b) => a.sort_order - b.sort_order);
    const index = lessons.findIndex((l) => l.id === lesson.id);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === lessons.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const otherLesson = lessons[targetIndex];

    try {
      const orders = [
        { id: lesson.id, sort_order: otherLesson.sort_order, section_id: section.id },
        { id: otherLesson.id, sort_order: lesson.sort_order, section_id: section.id },
      ];
      await reorderLessonsMutation.mutateAsync(orders);
      toast.success('Đã thay đổi thứ tự bài học.');
    } catch (err) {
      toast.error(getApiError(err).message || 'Không thể sắp xếp bài học.');
    }
  };

  // Confirm delete handlers
  const handleConfirmDeleteSection = async () => {
    if (!deleteSectionTarget) return;
    try {
      setDeleteError(null);
      await deleteSectionMutation.mutateAsync(deleteSectionTarget.id);
      toast.success('Xóa phần học thành công.');
      setDeleteSectionTarget(null);
    } catch (err) {
      const msg = getApiError(err).message || 'Không thể xóa vì đã có học viên làm bài.';
      setDeleteError(msg);
      toast.error(msg);
    }
  };

  const handleConfirmDeleteLesson = async () => {
    if (!deleteLessonTarget) return;
    try {
      setDeleteError(null);
      await deleteLessonMutation.mutateAsync(deleteLessonTarget.id);
      toast.success('Xóa bài học thành công.');
      setDeleteLessonTarget(null);
    } catch (err) {
      const msg = getApiError(err).message || 'Không thể xóa vì đã có học viên làm bài.';
      setDeleteError(msg);
      toast.error(msg);
    }
  };

  // Helper type badge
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
      case 'video':
        return <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700 border border-blue-200">Video</span>;
      case 'postcard':
        return <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">Postcard</span>;
      case 'document':
        return <span className="inline-flex items-center gap-1 rounded-md bg-violet-50 px-2 py-0.5 text-xs font-bold text-violet-700 border border-violet-200">Tài liệu</span>;
      default:
        return null;
    }
  };

  return (
    <AdminShell
      navItems={navItems}
      basePath={teacherMode ? '/teacher' : '/admin'}
      roleLabel={teacherMode ? 'Giáo viên' : 'Quản trị viên'}
      navigationLabel={teacherMode ? 'Điều hướng Giáo viên' : 'Điều hướng Admin'}
      title={teacherMode ? 'Tùy chỉnh khóa học' : 'Khung chương trình & Lộ trình học'}
      description={teacherMode ? 'Thêm video, postcard, tài liệu và câu hỏi cho từng khóa học.' : 'Quản lý cấu trúc hình cây gồm Lộ trình học, các Phần học và Bài học tương ứng.'}
      action={
        <div className="flex items-center gap-2">
          {teacherMode && selectedPathId === null ? (
            <button type="button" onClick={() => setCreatePathOpen(true)} className="inline-flex items-center gap-2 rounded-xl bg-[#0cb5b2] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0aa39f]"><Plus className="w-4 h-4" />Thêm khóa học</button>
          ) : teacherMode && selectedPathId !== null && activePath ? (
            <button type="button" onClick={() => { setEditingPath(activePath); setNewPath({ title: activePath.title, slug: activePath.slug, subtitle: activePath.subtitle || '', description: activePath.description || '', cover_image_url: activePath.cover_image_url || '', audience: activePath.audience || '', level: activePath.level || '', duration: activePath.duration || '', objectives: activePath.objectives || '' }); setCreatePathOpen(true); }} className="inline-flex items-center gap-2 rounded-xl border border-[#0cb5b2] px-4 py-2.5 text-xs font-bold text-[#0b8f8d]">Chỉnh sửa khóa học</button>
          ) : activePath && (!teacherMode || selectedPathId !== null) && (
            <button
              type="button"
              onClick={() => {
                setEditingSection(null);
                setSectionModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0cb5b2] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0aa39f]"
            >
              <FolderPlus className="w-4 h-4" />
              Thêm phần học
            </button>
          )}
        </div>
      }
    >
      <div className="space-y-6">
        {/* Path Selection Tabs */}
        {visiblePaths.length > 0 && teacherMode && selectedPathId === null && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {visiblePaths.slice((coursePage - 1) * 4, coursePage * 4).map((path) => {
                const active = (activePath?.id ?? visiblePaths[0]?.id) === path.id;
                const lessonsCount = path.sections?.reduce((sum, section) => sum + (section.lessons?.length ?? 0), 0) ?? 0;
                return <button key={path.id} type="button" onClick={() => setSelectedPathId(path.id)} className={`group min-h-44 rounded-2xl border p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md ${active ? 'border-[#0cb5b2] bg-[#e9fbfa] ring-2 ring-[#0cb5b2]/20' : 'border-slate-200 bg-white'}`}><div className="flex items-start justify-between"><span className={`flex size-11 items-center justify-center rounded-xl ${active ? 'bg-[#0cb5b2] text-white' : 'bg-slate-100 text-[#18345c]'}`}><Layers className="size-5" /></span><span className="rounded-full bg-white px-2 py-1 text-[10px] font-bold text-slate-500 shadow-sm">{path.status === 'published' ? 'Đã xuất bản' : 'Bản nháp'}</span></div><h3 className="mt-5 line-clamp-2 text-base font-extrabold text-[#18345c]">{path.title}</h3><p className="mt-1 line-clamp-2 text-xs text-slate-500">{path.subtitle || path.description || 'Khóa học SoftSkill AI'}</p><p className="mt-4 text-xs font-bold text-[#0b8f8d]">{path.sections?.length ?? 0} phần · {lessonsCount} bài học</p></button>;
              })}
            </div>
            {visiblePaths.length > 4 && <div className="flex items-center justify-center gap-2"><button type="button" disabled={coursePage === 1} onClick={() => setCoursePage((page) => page - 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 disabled:opacity-40">Trước</button><span className="text-xs font-semibold text-slate-500">Trang {coursePage} / {Math.ceil(visiblePaths.length / 4)}</span><button type="button" disabled={coursePage >= Math.ceil(visiblePaths.length / 4)} onClick={() => setCoursePage((page) => page + 1)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-600 disabled:opacity-40">Sau</button></div>}
          </div>
        )}

        {visiblePaths.length > 0 && !teacherMode && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-slate-200">
            {visiblePaths.map((path) => {
              const active = (activePath?.id ?? visiblePaths[0]?.id) === path.id;
              return (
                <button
                  key={path.id}
                  type="button"
                  onClick={() => setSelectedPathId(path.id)}
                  className={`flex items-center gap-2 px-4 py-2 text-xs font-extrabold rounded-xl transition shrink-0 ${
                    active
                      ? 'bg-[#0cb5b2] text-white shadow-xs'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  <Layers className="w-4 h-4" />
                  {path.title}
                  <span
                    className={`ml-1 rounded-full px-2 py-0.5 text-[10px] ${
                      active ? 'bg-[#0cb5b2] text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {path.sections?.length || 0} phần
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Loading state */}
        {isLoading && (
          <div className="flex flex-col items-center justify-center p-16 bg-white rounded-2xl border border-slate-200">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            <p className="mt-3 text-sm text-slate-500 font-medium">Đang tải khung chương trình...</p>
          </div>
        )}

        {/* Empty state */}
        {teacherMode && selectedPathId !== null && activePath && (
          <button type="button" onClick={() => setSelectedPathId(null)} className="inline-flex items-center gap-2 text-xs font-bold text-[#0b8f8d] hover:underline">
            ← Quay lại danh sách khóa học
          </button>
        )}

        {!isLoading && !teacherMode && (!activePath || (activePath.sections?.length ?? 0) === 0) && (
          <div className="text-center p-16 bg-white rounded-2xl border border-dashed border-slate-300">
            <BookOpen className="w-12 h-12 text-slate-400 mx-auto mb-3" />
            <h3 className="text-base font-extrabold text-[#19345d]">Chưa có phần học nào</h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              Bắt đầu xây dựng khung chương trình bằng cách thêm phần học đầu tiên cho lộ trình này.
            </p>
            {activePath && (
              <button
                type="button"
                onClick={() => {
                  setEditingSection(null);
                  setSectionModalOpen(true);
                }}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0cb5b2] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0aa39f]"
              >
                <Plus className="w-4 h-4" />
                Tạo phần học đầu tiên
              </button>
            )}
          </div>
        )}

        {/* Sections tree */}
        {!isLoading && activePath?.sections && activePath.sections.length > 0 && (!teacherMode || selectedPathId !== null) && (
          <div className="space-y-4">
            {activePath.sections
              .slice()
              .sort((a, b) => a.sort_order - b.sort_order)
              .map((section, sIndex, arr) => {
                const expanded = isSectionExpanded(section.id);
                const lessons = (section.lessons || []).slice().sort((a, b) => a.sort_order - b.sort_order);

                return (
                  <div
                    key={section.id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition"
                  >
                    {/* Section Header */}
                    <div className="flex items-center justify-between p-4 bg-slate-50/70 border-b border-slate-100">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => toggleSection(section.id)}
                          className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-200/50 transition"
                          aria-label={expanded ? 'Thu gọn phần học' : 'Mở rộng phần học'}
                        >
                          {expanded ? (
                            <ChevronDown className="w-4 h-4" />
                          ) : (
                            <ChevronRight className="w-4 h-4" />
                          )}
                        </button>

                        <div className="flex items-center gap-2">
                          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-blue-100 text-blue-700 font-extrabold text-xs">
                            {section.sort_order}
                          </span>
                          <div>
                            <h3 className="text-sm font-extrabold text-[#19345d]">{section.title}</h3>
                            {section.subtitle && (
                              <p className="text-xs text-slate-500">{section.subtitle}</p>
                            )}
                          </div>
                        </div>

                        <span className="ml-2 text-xs text-slate-400 font-medium">
                          ({lessons.length} bài học)
                        </span>
                      </div>

                      {/* Section Actions */}
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={sIndex === 0}
                          onClick={() => handleMoveSection(section, 'up')}
                          className="p-1.5 text-slate-500 hover:text-slate-700 hover:bg-white rounded-lg transition disabled:opacity-30 disabled:pointer-events-none"
                          title="Di chuyển lên"
                        >
                          <ChevronUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={sIndex === arr.length - 1}
                          onClick={() => handleMoveSection(section, 'down')}
                          className="p-1.5 text-slate-500 hover:text-slate-700 hover:bg-white rounded-lg transition disabled:opacity-30 disabled:pointer-events-none"
                          title="Di chuyển xuống"
                        >
                          <ChevronDown className="w-4 h-4" />
                        </button>

                        <div className="h-4 w-px bg-slate-200 mx-1" />

                        <button
                          type="button"
                          onClick={() => {
                            setActiveSectionIdForNewLesson(section.id);
                            setEditingLesson(null);
                            setLessonModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Thêm bài học
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingSection(section);
                            setSectionModalOpen(true);
                          }}
                          className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-white rounded-lg transition"
                          title="Chỉnh sửa phần học"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError(null);
                            setDeleteSectionTarget(section);
                          }}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
                          title="Xóa phần học"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Section Lessons List */}
                    {expanded && (
                      <div className="divide-y divide-slate-100 p-2">
                        {lessons.length === 0 ? (
                          <div className="py-6 text-center text-xs text-slate-400">
                            Chưa có bài học trong phần này. Bấm &quot;Thêm bài học&quot; để tạo bài mới.
                          </div>
                        ) : (
                          lessons.map((lesson, lIndex, lArr) => (
                            <div
                              key={lesson.id}
                              className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition group"
                            >
                              <div className="flex items-center gap-3">
                                <span className="w-6 text-center text-xs font-bold text-slate-400">
                                  {lesson.sort_order}
                                </span>
                                {renderTypeBadge(lesson.type)}
                                <span className="text-sm font-semibold text-slate-800">
                                  {lesson.title}
                                </span>
                              </div>

                              <div className="flex items-center gap-4">
                                <div className="hidden sm:flex items-center gap-3 text-xs text-slate-400">
                                  <span>Điểm đạt: {lesson.pass_threshold}%</span>
                                  <span>+{lesson.xp_reward} XP</span>
                                </div>

                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    disabled={lIndex === 0}
                                    onClick={() => handleMoveLesson(section, lesson, 'up')}
                                    className="p-1 text-slate-400 hover:text-slate-700 rounded transition disabled:opacity-20"
                                    title="Di chuyển bài lên"
                                  >
                                    <MoveUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={lIndex === lArr.length - 1}
                                    onClick={() => handleMoveLesson(section, lesson, 'down')}
                                    className="p-1 text-slate-400 hover:text-slate-700 rounded transition disabled:opacity-20"
                                    title="Di chuyển bài xuống"
                                  >
                                    <MoveDown className="w-3.5 h-3.5" />
                                  </button>

                                  <div className="h-3 w-px bg-slate-200 mx-1" />

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveSectionIdForNewLesson(section.id);
                                      setEditingLesson(lesson);
                                      setLessonModalOpen(true);
                                    }}
                                    className="p-1.5 text-slate-400 hover:text-blue-600 rounded-lg hover:bg-white transition"
                                    title="Chỉnh sửa bài học"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setDeleteError(null);
                                      setDeleteLessonTarget(lesson);
                                    }}
                                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
                                    title="Xóa bài học"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        )}
      </div>

      {/* Section Modal */}
      {activePath && (
        <SectionModal
          isOpen={sectionModalOpen}
          onClose={() => setSectionModalOpen(false)}
          learningPathId={activePath.id}
          section={editingSection}
          onSaved={() => {
            toast.success(
              editingSection ? 'Cập nhật phần học thành công.' : 'Tạo phần học mới thành công.'
            );
          }}
        />
      )}

      {/* Lesson Editor Modal */}
      <LessonEditorModal
        isOpen={lessonModalOpen}
        onClose={() => setLessonModalOpen(false)}
        sectionId={activeSectionIdForNewLesson ?? undefined}
        lesson={editingLesson}
        sections={activePath?.sections?.map((s) => ({ id: s.id, title: s.title })) ?? []}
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
              section_id: payload.section_id || activeSectionIdForNewLesson!,
            });
            toast.success('Tạo bài học mới thành công.');
          }
        }}
      />

      {/* Confirm Delete Section Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteSectionTarget)}
        onClose={() => {
          setDeleteSectionTarget(null);
          setDeleteError(null);
        }}
        onConfirm={handleConfirmDeleteSection}
        title="Xác nhận xóa phần học"
        description={
          deleteError ? (
            <div className="p-3 mt-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {deleteError}
            </div>
          ) : (
            `Bạn có chắc chắn muốn xóa phần học "${deleteSectionTarget?.title}" cùng tất cả bài học bên trong? Hành động này không thể hoàn tác.`
          )
        }
        confirmLabel="Xóa phần học"
        variant="danger"
        isLoading={deleteSectionMutation.isPending}
      />

      {createPathOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form onSubmit={async (event) => { event.preventDefault(); if (editingPath) await updatePathMutation.mutateAsync({ id: editingPath.id, ...newPath, slug: newPath.slug || undefined }); else await createPathMutation.mutateAsync({ ...newPath, slug: newPath.slug || undefined }); setCreatePathOpen(false); setEditingPath(null); setNewPath({ title: '', slug: '', subtitle: '', description: '', cover_image_url: '', audience: '', level: '', duration: '', objectives: '' }); }} className="w-full max-w-lg space-y-4 rounded-2xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-extrabold text-[#18345c]">{editingPath ? 'Chỉnh sửa khóa học' : 'Thêm khóa học'}</h3>
            <p className="text-xs text-slate-500">Nhập thông tin cơ bản để giới thiệu khóa học và bắt đầu xây dựng nội dung.</p>
            <input required value={newPath.title} onChange={(e) => setNewPath({ ...newPath, title: e.target.value })} placeholder="Tên khóa học" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
            <input value={newPath.slug} onChange={(e) => setNewPath({ ...newPath, slug: e.target.value })} placeholder="Slug (không bắt buộc)" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
            <input value={newPath.subtitle} onChange={(e) => setNewPath({ ...newPath, subtitle: e.target.value })} placeholder="Dành cho ai / phụ đề giới thiệu" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
            <input value={newPath.audience} onChange={(e) => setNewPath({ ...newPath, audience: e.target.value })} placeholder="Đối tượng học viên cụ thể" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
            <div className="grid grid-cols-3 gap-2"><input value={newPath.level} onChange={(e) => setNewPath({ ...newPath, level: e.target.value })} placeholder="Cấp độ" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /><input value={newPath.duration} onChange={(e) => setNewPath({ ...newPath, duration: e.target.value })} placeholder="Thời lượng" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /><input value={newPath.cover_image_url} onChange={(e) => setNewPath({ ...newPath, cover_image_url: e.target.value })} placeholder="URL ảnh bìa" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" /></div>
            <textarea value={newPath.description} onChange={(e) => setNewPath({ ...newPath, description: e.target.value })} placeholder="Mô tả khóa học" rows={4} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
            <textarea value={newPath.objectives} onChange={(e) => setNewPath({ ...newPath, objectives: e.target.value })} placeholder="Mục tiêu đầu ra / những gì học viên nhận được" rows={3} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm" />
            <div className="flex justify-end gap-2"><button type="button" onClick={() => setCreatePathOpen(false)} className="rounded-xl px-4 py-2 text-xs font-bold text-slate-500">Hủy</button><button disabled={createPathMutation.isPending} className="rounded-xl bg-[#0cb5b2] px-4 py-2 text-xs font-bold text-white">Tạo khóa học</button></div>
          </form>
        </div>
      )}

      {/* Confirm Delete Lesson Dialog */}
      <ConfirmDialog
        isOpen={Boolean(deleteLessonTarget)}
        onClose={() => {
          setDeleteLessonTarget(null);
          setDeleteError(null);
        }}
        onConfirm={handleConfirmDeleteLesson}
        title="Xác nhận xóa bài học"
        description={
          deleteError ? (
            <div className="p-3 mt-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
              {deleteError}
            </div>
          ) : (
            `Bạn có chắc chắn muốn xóa bài học "${deleteLessonTarget?.title}"? Hành động này không thể hoàn tác.`
          )
        }
        confirmLabel="Xóa bài học"
        variant="danger"
        isLoading={deleteLessonMutation.isPending}
      />
    </AdminShell>
  );
}
