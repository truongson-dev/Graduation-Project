import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  ChevronsUpDown,
  Layers,
  Library,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { cn } from 'cn';
import { toast } from '@/components/ui/sonner';
import { getApiError } from '@/core/api/client';
import { isPublishedCourseVisible } from '@/features/learning/courseVisibility';
import {
  useAdminCourses,
  useDeleteCourse,
  useDeleteLesson,
  useDeleteSection,
  useReorderLessons,
  useUpdateSection,
  type AdminCourse,
  type AdminLesson,
  type AdminSection,
} from '../api/adminCurriculum';
import { AdminShell } from '../components/AdminShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CourseModal } from '../curriculum/CourseModal';
import { SectionModal } from '../curriculum/SectionModal';
import {
  countCourseLessons,
  CourseStatusBadge,
  getLessonTypeMeta,
  LessonTypeBadge,
  resolveCourseStatus,
  type CourseStatusKey,
} from '../curriculum/curriculumMeta';

const ICON_BUTTON_CLASS =
  'flex size-7 shrink-0 items-center justify-center rounded-md text-slate-400 transition outline-none hover:bg-slate-100 hover:text-slate-700 focus-visible:ring-2 focus-visible:ring-brand-600/25 disabled:pointer-events-none disabled:opacity-30';

const STATUS_TABS: Array<{ value: 'all' | CourseStatusKey; label: string }> = [
  { value: 'all', label: 'Tất cả' },
  { value: 'published', label: 'Phát hành' },
  { value: 'draft', label: 'Bản nháp' },
  { value: 'archived', label: 'Lưu trữ' },
];

export function AdminCurriculumPage() {
  const { data: courses = [], isLoading } = useAdminCourses();
  const visibleCourses = useMemo(
    () => courses.filter((course) => isPublishedCourseVisible(course.slug)),
    [courses],
  );

  const [searchParams] = useSearchParams();
  const initialCourseId = Number(searchParams.get('course'));
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(
    Number.isFinite(initialCourseId) && initialCourseId > 0 ? initialCourseId : null,
  );
  const [courseSearch, setCourseSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CourseStatusKey>('all');

  const statusCounts = useMemo(() => {
    const counts: Record<'all' | CourseStatusKey, number> = {
      all: visibleCourses.length,
      published: 0,
      draft: 0,
      archived: 0,
    };
    visibleCourses.forEach((course) => {
      counts[resolveCourseStatus(course)] += 1;
    });
    return counts;
  }, [visibleCourses]);

  const filteredCourses = useMemo(() => {
    const keyword = courseSearch.trim().toLowerCase();
    return visibleCourses.filter((course) => {
      if (statusFilter !== 'all' && resolveCourseStatus(course) !== statusFilter) {
        return false;
      }
      if (!keyword) return true;
      return (
        course.title.toLowerCase().includes(keyword) ||
        (course.subtitle ?? '').toLowerCase().includes(keyword)
      );
    });
  }, [visibleCourses, courseSearch, statusFilter]);

  const activeCourse: AdminCourse | undefined =
    filteredCourses.find((course) => course.id === selectedCourseId) ?? filteredCourses[0];

  const activeSections = useMemo(
    () => (activeCourse?.sections ?? []).slice().sort((a, b) => a.sort_order - b.sort_order),
    [activeCourse],
  );

  const activeLessonCount = activeSections.reduce(
    (sum, section) => sum + (section.lessons?.length ?? 0),
    0,
  );
  const activeXp = activeSections.reduce(
    (sum, section) =>
      sum + (section.lessons ?? []).reduce((lessonSum, lesson) => lessonSum + lesson.xp_reward, 0),
    0,
  );

  const [collapsedSections, setCollapsedSections] = useState<Record<number, boolean>>({});
  const isSectionExpanded = (sectionId: number) => !collapsedSections[sectionId];
  const toggleSection = (sectionId: number) =>
    setCollapsedSections((prev) => ({ ...prev, [sectionId]: !prev[sectionId] }));
  const allExpanded =
    activeSections.length > 0 && activeSections.every((section) => !collapsedSections[section.id]);
  const toggleAllSections = () => {
    if (allExpanded) {
      const next: Record<number, boolean> = {};
      activeSections.forEach((section) => {
        next[section.id] = true;
      });
      setCollapsedSections(next);
    } else {
      setCollapsedSections({});
    }
  };

  const [courseModalOpen, setCourseModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<AdminCourse | null>(null);
  const [sectionModalOpen, setSectionModalOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<AdminSection | null>(null);

  const [deleteCourseTarget, setDeleteCourseTarget] = useState<AdminCourse | null>(null);
  const [deleteSectionTarget, setDeleteSectionTarget] = useState<AdminSection | null>(null);
  const [deleteLessonTarget, setDeleteLessonTarget] = useState<AdminLesson | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const updateSectionMutation = useUpdateSection();
  const deleteSectionMutation = useDeleteSection();
  const deleteLessonMutation = useDeleteLesson();
  const deleteCourseMutation = useDeleteCourse();
  const reorderLessonsMutation = useReorderLessons();

  const openCreateCourse = () => {
    setEditingCourse(null);
    setCourseModalOpen(true);
  };

  const openEditCourse = (course: AdminCourse) => {
    setEditingCourse(course);
    setCourseModalOpen(true);
  };

  const openCreateSection = () => {
    setEditingSection(null);
    setSectionModalOpen(true);
  };

  const openEditSection = (section: AdminSection) => {
    setEditingSection(section);
    setSectionModalOpen(true);
  };

  const handleMoveSection = async (section: AdminSection, direction: 'up' | 'down') => {
    const index = activeSections.findIndex((item) => item.id === section.id);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === activeSections.length - 1) return;

    const otherSection = activeSections[direction === 'up' ? index - 1 : index + 1];

    try {
      await updateSectionMutation.mutateAsync({
        id: section.id,
        sort_order: otherSection.sort_order,
      });
      await updateSectionMutation.mutateAsync({
        id: otherSection.id,
        sort_order: section.sort_order,
      });
      toast.success('Đã thay đổi thứ tự phần học.');
    } catch (err) {
      toast.error(getApiError(err).message || 'Không thể thay đổi thứ tự phần học.');
    }
  };

  const handleMoveLesson = async (
    section: AdminSection,
    lesson: AdminLesson,
    direction: 'up' | 'down',
  ) => {
    const lessons = (section.lessons || []).slice().sort((a, b) => a.sort_order - b.sort_order);
    const index = lessons.findIndex((item) => item.id === lesson.id);
    if (index === -1) return;
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === lessons.length - 1) return;

    const otherLesson = lessons[direction === 'up' ? index - 1 : index + 1];

    try {
      await reorderLessonsMutation.mutateAsync([
        { id: lesson.id, sort_order: otherLesson.sort_order, section_id: section.id },
        { id: otherLesson.id, sort_order: lesson.sort_order, section_id: section.id },
      ]);
      toast.success('Đã thay đổi thứ tự bài học.');
    } catch (err) {
      toast.error(getApiError(err).message || 'Không thể sắp xếp bài học.');
    }
  };

  const handleConfirmDeleteCourse = async () => {
    if (!deleteCourseTarget) return;
    try {
      setDeleteError(null);
      await deleteCourseMutation.mutateAsync(deleteCourseTarget.id);
      toast.success('Xóa khóa học thành công.');
      if (selectedCourseId === deleteCourseTarget.id) {
        setSelectedCourseId(null);
      }
      setDeleteCourseTarget(null);
    } catch (err) {
      const message = getApiError(err).message || 'Không thể xóa vì đã có học viên làm bài.';
      setDeleteError(message);
      toast.error(message);
    }
  };

  const handleConfirmDeleteSection = async () => {
    if (!deleteSectionTarget) return;
    try {
      setDeleteError(null);
      await deleteSectionMutation.mutateAsync(deleteSectionTarget.id);
      toast.success('Xóa phần học thành công.');
      setDeleteSectionTarget(null);
    } catch (err) {
      const message = getApiError(err).message || 'Không thể xóa vì đã có học viên làm bài.';
      setDeleteError(message);
      toast.error(message);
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
      const message = getApiError(err).message || 'Không thể xóa vì đã có học viên làm bài.';
      setDeleteError(message);
      toast.error(message);
    }
  };

  const hasCourseFilter = courseSearch.trim().length > 0 || statusFilter !== 'all';
  const clearCourseFilters = () => {
    setCourseSearch('');
    setStatusFilter('all');
  };

  return (
    <AdminShell
      title="Chương trình đào tạo"
      description="Thiết kế khóa học, phần học và bài học theo đúng trình tự giảng dạy."
      action={
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/lessons"
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
          >
            <Library className="size-4" aria-hidden="true" />
            Thư viện bài học
          </Link>
          <button
            type="button"
            onClick={openCreateCourse}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition hover:bg-primary-2"
          >
            <Plus className="size-4" aria-hidden="true" />
            Tạo khóa học
          </button>
        </div>
      }
    >
      {isLoading ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-16">
          <Loader2 className="size-6 animate-spin text-slate-400" aria-hidden="true" />
          <p className="mt-3 text-sm text-slate-500">Đang tải chương trình đào tạo...</p>
        </div>
      ) : visibleCourses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center">
          <h2 className="text-base font-semibold text-slate-900">Chưa có khóa học nào</h2>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
            Tạo khóa học đầu tiên để bắt đầu thêm phần học và bài học cho học viên.
          </p>
          <button
            type="button"
            onClick={openCreateCourse}
            className="mt-5 inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition hover:bg-primary-2"
          >
            <Plus className="size-4" aria-hidden="true" />
            Tạo khóa học đầu tiên
          </button>
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
          <aside className="min-w-0 xl:sticky xl:top-[84px] xl:self-start">
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
              <div className="space-y-2.5 border-b border-slate-200 p-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[13px] font-semibold text-slate-900">Khóa học</h2>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {visibleCourses.length}
                  </span>
                </div>

                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={courseSearch}
                    onChange={(event) => setCourseSearch(event.target.value)}
                    placeholder="Tìm khóa học..."
                    aria-label="Tìm khóa học"
                    className="h-9 w-full rounded-lg border border-slate-200 bg-white pr-7 pl-8 text-[13px] text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15"
                  />
                  {courseSearch && (
                    <button
                      type="button"
                      onClick={() => setCourseSearch('')}
                      aria-label="Xóa tìm kiếm"
                      className="absolute top-1/2 right-1.5 flex size-5 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>

                <div
                  role="group"
                  aria-label="Lọc khóa học theo trạng thái"
                  className="flex flex-wrap gap-1"
                >
                  {STATUS_TABS.map((tab) => {
                    const active = statusFilter === tab.value;
                    return (
                      <button
                        key={tab.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setStatusFilter(tab.value)}
                        className={cn(
                          'inline-flex h-7 items-center gap-1.5 rounded-md border px-2 text-xs font-medium transition',
                          active
                            ? 'border-slate-300 bg-slate-100 text-slate-900'
                            : 'border-transparent text-slate-500 hover:bg-slate-50 hover:text-slate-800',
                        )}
                      >
                        {tab.label}
                        <span className="text-xs text-slate-400 tabular-nums">
                          {statusCounts[tab.value]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <ul className="max-h-[calc(100vh-320px)] min-h-[120px] space-y-0.5 overflow-y-auto p-1.5">
                {filteredCourses.map((course) => {
                  const isActive = activeCourse?.id === course.id;
                  return (
                    <li key={course.id}>
                      <button
                        type="button"
                        onClick={() => setSelectedCourseId(course.id)}
                        aria-current={isActive ? 'true' : undefined}
                        className={cn(
                          'w-full rounded-lg px-2.5 py-2.5 text-left transition',
                          isActive ? 'bg-slate-100' : 'hover:bg-slate-50',
                        )}
                      >
                        <p className="truncate text-[13px] font-medium text-slate-900">
                          {course.title}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {course.subtitle || 'Chưa có mô tả ngắn'}
                        </p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <CourseStatusBadge course={course} />
                          <span className="text-xs text-slate-400">
                            {course.sections?.length ?? 0} phần · {countCourseLessons(course)} bài
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>

              {filteredCourses.length === 0 && (
                <div className="border-t border-slate-100 px-3 py-5 text-center">
                  <p className="text-[13px] text-slate-500">Không tìm thấy khóa học phù hợp.</p>
                  {hasCourseFilter && (
                    <button
                      type="button"
                      onClick={clearCourseFilters}
                      className="mt-1.5 text-xs font-medium text-brand-600 hover:underline"
                    >
                      Xóa bộ lọc
                    </button>
                  )}
                </div>
              )}

              <div className="border-t border-slate-200 p-1.5">
                <button
                  type="button"
                  onClick={openCreateCourse}
                  className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  Thêm khóa học mới
                </button>
              </div>
            </div>
          </aside>

          <div className="min-w-0 space-y-4">
            {activeCourse ? (
              <>
                <section className="rounded-xl border border-slate-200 bg-white px-4 py-4 sm:px-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold tracking-tight text-slate-900">
                          {activeCourse.title}
                        </h2>
                        <CourseStatusBadge course={activeCourse} />
                      </div>
                      <p className="mt-1 max-w-2xl text-sm text-slate-500">
                        {activeCourse.subtitle ||
                          activeCourse.description ||
                          'Chưa có mô tả. Nhấn “Chỉnh sửa” để bổ sung thông tin khóa học.'}
                      </p>
                      {(activeCourse.level || activeCourse.audience || activeCourse.duration) && (
                        <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                          {activeCourse.level && <span>Trình độ: {activeCourse.level}</span>}
                          {activeCourse.level && activeCourse.audience && (
                            <span className="text-slate-300" aria-hidden="true">
                              ·
                            </span>
                          )}
                          {activeCourse.audience && <span>Đối tượng: {activeCourse.audience}</span>}
                          {(activeCourse.level || activeCourse.audience) &&
                            activeCourse.duration && (
                              <span className="text-slate-300" aria-hidden="true">
                                ·
                              </span>
                            )}
                          {activeCourse.duration && (
                            <span>Thời lượng: {activeCourse.duration}</span>
                          )}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEditCourse(activeCourse)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        Chỉnh sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteError(null);
                          setDeleteCourseTarget(activeCourse);
                        }}
                        aria-label="Xóa khóa học"
                        title="Xóa khóa học"
                        className={cn(
                          ICON_BUTTON_CLASS,
                          'size-8 border border-slate-200 bg-white hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600',
                        )}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </section>

                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Cấu trúc chương trình</h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {activeSections.length} phần học · {activeLessonCount} bài học · +{activeXp}{' '}
                      XP
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={toggleAllSections}
                      disabled={activeSections.length === 0}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:pointer-events-none disabled:opacity-40"
                    >
                      <ChevronsUpDown className="size-3.5" aria-hidden="true" />
                      {allExpanded ? 'Thu gọn tất cả' : 'Mở rộng tất cả'}
                    </button>
                    <button
                      type="button"
                      onClick={openCreateSection}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground transition hover:bg-primary-2"
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                      Thêm phần học
                    </button>
                  </div>
                </div>

                {activeSections.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-10 text-center">
                    <h4 className="text-sm font-medium text-slate-900">Chưa có phần học nào</h4>
                    <p className="mx-auto mt-1 max-w-sm text-[13px] text-slate-500">
                      Thêm phần học đầu tiên để bắt đầu sắp xếp các bài học trong khóa.
                    </p>
                    <button
                      type="button"
                      onClick={openCreateSection}
                      className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground transition hover:bg-primary-2"
                    >
                      <Plus className="size-3.5" aria-hidden="true" />
                      Tạo phần học đầu tiên
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {activeSections.map((section, sectionIndex) => {
                      const expanded = isSectionExpanded(section.id);
                      const lessons = (section.lessons || [])
                        .slice()
                        .sort((a, b) => a.sort_order - b.sort_order);
                      const newLessonUrl = `/admin/courses/${activeCourse.id}/lessons/new?sectionId=${section.id}`;

                      return (
                        <article
                          key={section.id}
                          className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                        >
                          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3 py-2.5 sm:px-4">
                            <div className="flex min-w-0 flex-1 items-center gap-2">
                              <button
                                type="button"
                                onClick={() => toggleSection(section.id)}
                                aria-label={expanded ? 'Thu gọn phần học' : 'Mở rộng phần học'}
                                aria-expanded={expanded}
                                className={ICON_BUTTON_CLASS}
                              >
                                {expanded ? (
                                  <ChevronDown className="size-4" aria-hidden="true" />
                                ) : (
                                  <ChevronRight className="size-4" aria-hidden="true" />
                                )}
                              </button>
                              <span className="w-4 shrink-0 text-center text-xs text-slate-400 tabular-nums">
                                {sectionIndex + 1}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                  <h4 className="truncate text-sm font-medium text-slate-900">
                                    {section.title}
                                  </h4>
                                  <span className="text-xs text-slate-400">
                                    {lessons.length} bài học
                                  </span>
                                </div>
                                {section.subtitle && (
                                  <p className="mt-0.5 truncate text-xs text-slate-500">
                                    {section.subtitle}
                                  </p>
                                )}
                              </div>
                            </div>

                            <div className="flex shrink-0 flex-wrap items-center justify-end gap-0.5">
                              <button
                                type="button"
                                disabled={sectionIndex === 0}
                                onClick={() => handleMoveSection(section, 'up')}
                                className={ICON_BUTTON_CLASS}
                                aria-label="Di chuyển phần học lên"
                                title="Di chuyển lên"
                              >
                                <ArrowUp className="size-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                disabled={sectionIndex === activeSections.length - 1}
                                onClick={() => handleMoveSection(section, 'down')}
                                className={ICON_BUTTON_CLASS}
                                aria-label="Di chuyển phần học xuống"
                                title="Di chuyển xuống"
                              >
                                <ArrowDown className="size-3.5" aria-hidden="true" />
                              </button>

                              <span className="mx-1 h-4 w-px bg-slate-200" aria-hidden="true" />

                              <Link
                                to={newLessonUrl}
                                className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                              >
                                <Plus className="size-3.5" aria-hidden="true" />
                                Thêm bài học
                              </Link>
                              <button
                                type="button"
                                onClick={() => openEditSection(section)}
                                className={ICON_BUTTON_CLASS}
                                aria-label="Chỉnh sửa phần học"
                                title="Chỉnh sửa phần học"
                              >
                                <Pencil className="size-3.5" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDeleteError(null);
                                  setDeleteSectionTarget(section);
                                }}
                                className={cn(
                                  ICON_BUTTON_CLASS,
                                  'hover:bg-rose-50 hover:text-rose-600',
                                )}
                                aria-label="Xóa phần học"
                                title="Xóa phần học"
                              >
                                <Trash2 className="size-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </header>

                          {expanded && (
                            <div>
                              {lessons.length === 0 ? (
                                <div className="px-4 py-6 text-center">
                                  <p className="text-[13px] text-slate-500">
                                    Phần này chưa có bài học nào.
                                  </p>
                                  <Link
                                    to={newLessonUrl}
                                    className="mt-2.5 inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                                  >
                                    <Plus className="size-3.5" aria-hidden="true" />
                                    Thêm bài học đầu tiên
                                  </Link>
                                </div>
                              ) : (
                                <ul className="divide-y divide-slate-100">
                                  {lessons.map((lesson, lessonIndex) => {
                                    const meta = getLessonTypeMeta(lesson.type);
                                    const TypeIcon = meta.Icon;
                                    const editLessonUrl = `/admin/courses/${activeCourse.id}/lessons/${lesson.id}`;

                                    return (
                                      <li
                                        key={lesson.id}
                                        className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 transition hover:bg-slate-50/70 sm:px-4"
                                      >
                                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                                          <span className="w-4 shrink-0 text-right text-xs text-slate-400 tabular-nums">
                                            {lessonIndex + 1}
                                          </span>
                                          <TypeIcon
                                            className="size-4 shrink-0 text-slate-400"
                                            aria-hidden="true"
                                          />
                                          <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                                              <Link
                                                to={editLessonUrl}
                                                className="truncate text-[13px] font-medium text-slate-800 transition hover:text-brand-600 hover:underline"
                                              >
                                                {lesson.title}
                                              </Link>
                                              <LessonTypeBadge
                                                type={lesson.type}
                                                showIcon={false}
                                              />
                                            </div>
                                            <p className="mt-0.5 text-xs text-slate-400">
                                              Điểm đạt {lesson.pass_threshold}% · +
                                              {lesson.xp_reward} XP
                                            </p>
                                          </div>
                                        </div>

                                        <div className="flex shrink-0 items-center gap-0.5">
                                          <button
                                            type="button"
                                            disabled={lessonIndex === 0}
                                            onClick={() => handleMoveLesson(section, lesson, 'up')}
                                            className={ICON_BUTTON_CLASS}
                                            aria-label="Di chuyển bài học lên"
                                            title="Di chuyển bài lên"
                                          >
                                            <ArrowUp className="size-3.5" aria-hidden="true" />
                                          </button>
                                          <button
                                            type="button"
                                            disabled={lessonIndex === lessons.length - 1}
                                            onClick={() =>
                                              handleMoveLesson(section, lesson, 'down')
                                            }
                                            className={ICON_BUTTON_CLASS}
                                            aria-label="Di chuyển bài học xuống"
                                            title="Di chuyển bài xuống"
                                          >
                                            <ArrowDown className="size-3.5" aria-hidden="true" />
                                          </button>
                                          <span
                                            className="mx-1 h-3.5 w-px bg-slate-200"
                                            aria-hidden="true"
                                          />
                                          <Link
                                            to={editLessonUrl}
                                            className={ICON_BUTTON_CLASS}
                                            aria-label="Chỉnh sửa bài học"
                                            title="Chỉnh sửa bài học"
                                          >
                                            <Pencil className="size-3.5" aria-hidden="true" />
                                          </Link>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setDeleteError(null);
                                              setDeleteLessonTarget(lesson);
                                            }}
                                            className={cn(
                                              ICON_BUTTON_CLASS,
                                              'hover:bg-rose-50 hover:text-rose-600',
                                            )}
                                            aria-label="Xóa bài học"
                                            title="Xóa bài học"
                                          >
                                            <Trash2 className="size-3.5" aria-hidden="true" />
                                          </button>
                                        </div>
                                      </li>
                                    );
                                  })}
                                </ul>
                              )}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center">
                <Layers className="mx-auto size-8 text-slate-300" aria-hidden="true" />
                <h3 className="mt-3 text-sm font-medium text-slate-900">
                  Không tìm thấy khóa học phù hợp
                </h3>
                <p className="mx-auto mt-1 max-w-sm text-[13px] text-slate-500">
                  Thử từ khóa khác hoặc xóa bộ lọc để xem toàn bộ khóa học.
                </p>
                <button
                  type="button"
                  onClick={clearCourseFilters}
                  className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  <X className="size-3.5" aria-hidden="true" />
                  Xóa bộ lọc
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <CourseModal
        isOpen={courseModalOpen}
        onClose={() => setCourseModalOpen(false)}
        course={editingCourse}
        onSaved={(saved) => {
          setSelectedCourseId(saved.id);
          setCourseSearch('');
          setStatusFilter('all');
          toast.success(
            editingCourse ? 'Cập nhật khóa học thành công.' : 'Tạo khóa học mới thành công.',
          );
        }}
      />

      {activeCourse && (
        <SectionModal
          isOpen={sectionModalOpen}
          onClose={() => setSectionModalOpen(false)}
          courseId={activeCourse.id}
          section={editingSection}
          onSaved={() =>
            toast.success(
              editingSection ? 'Cập nhật phần học thành công.' : 'Tạo phần học mới thành công.',
            )
          }
        />
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteCourseTarget)}
        onClose={() => {
          setDeleteCourseTarget(null);
          setDeleteError(null);
        }}
        onConfirm={handleConfirmDeleteCourse}
        title="Xóa khóa học?"
        description={
          deleteError ? (
            <div className="mt-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
              {deleteError}
            </div>
          ) : (
            `Bạn có chắc muốn xóa khóa học "${deleteCourseTarget?.title}"? Hành động này không thể hoàn tác.`
          )
        }
        confirmLabel="Xóa khóa học"
        variant="danger"
        isLoading={deleteCourseMutation.isPending}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteSectionTarget)}
        onClose={() => {
          setDeleteSectionTarget(null);
          setDeleteError(null);
        }}
        onConfirm={handleConfirmDeleteSection}
        title="Xóa phần học?"
        description={
          deleteError ? (
            <div className="mt-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
              {deleteError}
            </div>
          ) : (
            `Bạn có chắc muốn xóa phần học "${deleteSectionTarget?.title}"? Hành động này không thể hoàn tác.`
          )
        }
        confirmLabel="Xóa phần học"
        variant="danger"
        isLoading={deleteSectionMutation.isPending}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteLessonTarget)}
        onClose={() => {
          setDeleteLessonTarget(null);
          setDeleteError(null);
        }}
        onConfirm={handleConfirmDeleteLesson}
        title="Xóa bài học?"
        description={
          deleteError ? (
            <div className="mt-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
              {deleteError}
            </div>
          ) : (
            `Bạn có chắc muốn xóa bài học "${deleteLessonTarget?.title}"? Hành động này không thể hoàn tác.`
          )
        }
        confirmLabel="Xóa bài học"
        variant="danger"
        isLoading={deleteLessonMutation.isPending}
      />
    </AdminShell>
  );
}
