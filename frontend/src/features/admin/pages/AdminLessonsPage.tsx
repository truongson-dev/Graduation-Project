import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  FileText,
  GraduationCap,
  Layers,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react';
import { cn } from 'cn';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DataTable,
  DataTableColumnHeader,
  createDataTableColumnHelper,
} from '@/components/ui/data-table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/sonner';
import { getApiError } from '@/core/api/client';
import { isPublishedCourseVisible } from '@/features/learning/courseVisibility';
import {
  useAdminCourses,
  useAdminLessons,
  useCreateLesson,
  useDeleteLesson,
  type AdminLesson,
  type LessonType,
} from '../api/adminCurriculum';
import { AdminShell } from '../components/AdminShell';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { getLessonTypeMeta } from '../curriculum/curriculumMeta';

const TYPE_FILTERS: Array<{ label: string; value: string }> = [
  { label: 'Tất cả loại', value: '' },
  { label: 'Video', value: 'video' },
  { label: 'Lý thuyết', value: 'theory' },
  { label: 'Trắc nghiệm', value: 'quiz' },
  { label: 'Thực hành viết', value: 'writing' },
  { label: 'Postcard', value: 'postcard' },
  { label: 'Tài liệu', value: 'document' },
];

const TYPE_BADGE_CLASS: Record<LessonType, string> = {
  video: 'border-brand-200 bg-brand-50 text-brand-700',
  theory: 'border-brand-200 bg-brand-50 text-brand-700',
  quiz: 'border-purple-200 bg-purple-50 text-purple-700',
  writing: 'border-amber-200 bg-amber-50 text-amber-700',
  postcard: 'border-rose-200 bg-rose-50 text-rose-700',
  document: 'border-emerald-200 bg-emerald-50 text-emerald-700',
};

const TOOLBAR_SELECT_CLASS =
  'h-8 shrink-0 cursor-pointer rounded-lg border border-slate-200 bg-white pl-8 pr-6 text-xs font-medium text-slate-700 shadow-2xs outline-none transition hover:bg-slate-50 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400';

function getLessonEditUrl(lesson: AdminLesson): string {
  const courseId = lesson.section?.course_id ?? lesson.section?.course?.id;
  return courseId ? `/admin/courses/${courseId}/lessons/${lesson.id}` : '/admin/courses';
}

export function AdminLessonsPage() {
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [sectionFilter, setSectionFilter] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(15);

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
      course_id: courseFilter ? Number(courseFilter) : undefined,
      section_id: sectionFilter ? Number(sectionFilter) : undefined,
      page,
      per_page: perPage,
    }),
    [debouncedSearch, typeFilter, courseFilter, sectionFilter, page, perPage],
  );

  const { data: lessonsResponse, isLoading } = useAdminLessons(queryParams);
  const { data: courses = [] } = useAdminCourses();
  const visibleCourses = useMemo(
    () => courses.filter((course) => isPublishedCourseVisible(course.slug)),
    [courses],
  );

  const selectedCourse = visibleCourses.find((course) => String(course.id) === courseFilter);
  const availableSections = selectedCourse?.sections ?? [];

  const [deleteTarget, setDeleteTarget] = useState<AdminLesson | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const createLessonMutation = useCreateLesson();
  const deleteLessonMutation = useDeleteLesson();

  const lessonsList = lessonsResponse?.data ?? [];
  const totalLessons = lessonsResponse?.total ?? lessonsList.length;
  const totalSections = useMemo(
    () => visibleCourses.reduce((sum, course) => sum + (course.sections?.length ?? 0), 0),
    [visibleCourses],
  );
  const practiceLessonsCount = useMemo(
    () =>
      visibleCourses.reduce(
        (sum, course) =>
          sum +
          (course.sections ?? []).reduce(
            (sectionSum, section) =>
              sectionSum +
              (section.lessons ?? []).filter(
                (lesson) =>
                  lesson.type === 'quiz' || lesson.type === 'writing' || lesson.type === 'postcard',
              ).length,
            0,
          ),
        0,
      ),
    [visibleCourses],
  );

  const activeFilterCount = [searchInput.trim(), typeFilter, courseFilter, sectionFilter].filter(
    Boolean,
  ).length;
  const createLessonUrl = courseFilter
    ? `/admin/courses?course=${encodeURIComponent(courseFilter)}`
    : '/admin/courses';

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setTypeFilter('');
    setCourseFilter('');
    setSectionFilter('');
    setPage(1);
  };

  const handleCourseChange = (value: string) => {
    setCourseFilter(value);
    setSectionFilter('');
    setPage(1);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setDeleteError(null);
      await deleteLessonMutation.mutateAsync(deleteTarget.id);
      toast.success('Xóa bài học thành công.');
      setDeleteTarget(null);
    } catch (err) {
      const message = getApiError(err).message || 'Không thể xóa vì đã có học viên làm bài.';
      setDeleteError(message);
      toast.error(message);
    }
  };

  const handleOpenEdit = useCallback(
    (lesson: AdminLesson) => {
      navigate(getLessonEditUrl(lesson));
    },
    [navigate],
  );

  const handleOpenDelete = useCallback((lesson: AdminLesson) => {
    setDeleteError(null);
    setDeleteTarget(lesson);
  }, []);

  const handleDuplicateLesson = useCallback(
    async (lesson: AdminLesson) => {
      try {
        await createLessonMutation.mutateAsync({
          section_id: lesson.section_id,
          title: `${lesson.title} (bản sao)`,
          type: lesson.type,
          pass_threshold: lesson.pass_threshold,
          xp_reward: lesson.xp_reward,
          content_json: lesson.content_json,
        });
        toast.success('Đã nhân bản bài học.');
      } catch (err) {
        toast.error(getApiError(err).message || 'Không thể nhân bản bài học.');
      }
    },
    [createLessonMutation],
  );

  const renderLessonActions = useCallback(
    (lesson: AdminLesson, ariaLabel: string) => (
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label={ariaLabel}
              className="size-8 cursor-pointer text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              <MoreHorizontal className="size-4" />
            </Button>
          }
        />
        <DropdownMenuContent
          align="end"
          className="w-52 rounded-xl border border-slate-200 bg-white p-1 shadow-md"
        >
          <DropdownMenuItem
            onClick={() => handleOpenEdit(lesson)}
            className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs"
          >
            <Pencil className="size-3.5 shrink-0 text-brand-600" />
            <span>Chỉnh sửa bài học</span>
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() => void handleDuplicateLesson(lesson)}
            className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs"
          >
            <Copy className="size-3.5 shrink-0 text-slate-600" />
            <span>Nhân bản bài học</span>
          </DropdownMenuItem>
          <DropdownMenuSeparator className="my-1 border-t border-slate-100" />
          <DropdownMenuItem
            onClick={() => handleOpenDelete(lesson)}
            className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs text-rose-600 focus:bg-rose-50 focus:text-rose-700"
          >
            <Trash2 className="size-3.5 shrink-0" />
            <span>Xóa bài học</span>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    ),
    [handleDuplicateLesson, handleOpenDelete, handleOpenEdit],
  );

  // Define columns following the enterprise standard in user management
  const lessonColumns = useMemo(() => {
    const columnHelper = createDataTableColumnHelper<AdminLesson>();

    return columnHelper.columns([
      columnHelper.accessor('title', {
        id: 'title',
        header: ({ column }) => (
          <DataTableColumnHeader column={column} title="BÀI HỌC" icon={BookOpen} />
        ),
        cell: ({ row }) => {
          const lesson = row.original;
          const typeMeta = getLessonTypeMeta(lesson.type);
          const TypeIcon = typeMeta.Icon;

          return (
            <div className="flex items-center gap-3 py-1">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-brand-200/60 bg-brand-50 text-brand-600 shadow-2xs">
                <TypeIcon className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-900 transition-colors group-hover:text-brand-700">
                  {lesson.title}
                </p>
                <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-400">
                  <span>#{lesson.id}</span>
                  <span aria-hidden="true">•</span>
                  <span>Thứ tự hiển thị: {lesson.sort_order}</span>
                </p>
              </div>
            </div>
          );
        },
        meta: { title: 'Bài học' },
      }),

      columnHelper.accessor('type', {
        id: 'type',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="LOẠI BÀI HỌC"
            icon={FileText}
            className="justify-center"
          />
        ),
        cell: ({ row }) => {
          const typeMeta = getLessonTypeMeta(row.original.type);
          return (
            <div className="flex items-center justify-center">
              <Badge
                variant="outline"
                className={cn(
                  'px-2.5 py-0.5 text-xs font-bold shadow-2xs',
                  TYPE_BADGE_CLASS[row.original.type] ??
                    'border-slate-200 bg-slate-50 text-slate-600',
                )}
              >
                {typeMeta.label}
              </Badge>
            </div>
          );
        },
        meta: { title: 'Loại bài học' },
      }),

      columnHelper.accessor((row) => row.section?.title ?? '', {
        id: 'section',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="VỊ TRÍ"
            icon={Layers}
            className="justify-center"
          />
        ),
        cell: ({ row }) => {
          const sectionTitle = row.original.section?.title;
          const courseTitle = row.original.section?.course?.title;

          return (
            <div className="flex flex-col items-center justify-center text-center">
              {sectionTitle ? (
                <>
                  <span className="flex max-w-[220px] items-center gap-1.5 text-xs font-semibold text-slate-700">
                    <Layers className="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <span className="truncate">{sectionTitle}</span>
                  </span>
                  {courseTitle && (
                    <span className="mt-0.5 flex max-w-[220px] items-center gap-1.5 text-xs text-slate-400">
                      <BookOpen className="size-3 shrink-0" aria-hidden="true" />
                      <span className="truncate">{courseTitle}</span>
                    </span>
                  )}
                </>
              ) : (
                <span className="text-xs italic text-slate-400">Chưa gán</span>
              )}
            </div>
          );
        },
        meta: { title: 'Vị trí' },
      }),

      columnHelper.accessor('pass_threshold', {
        id: 'pass_threshold',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="ĐIỂM ĐẠT"
            icon={Target}
            className="justify-center"
          />
        ),
        cell: ({ getValue }) => (
          <div className="flex items-center justify-center">
            <span className="inline-flex items-center rounded-lg border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-700 tabular-nums">
              {getValue()}%
            </span>
          </div>
        ),
        meta: { title: 'Điểm đạt' },
      }),

      columnHelper.accessor('xp_reward', {
        id: 'xp_reward',
        header: ({ column }) => (
          <DataTableColumnHeader
            column={column}
            title="THƯỞNG XP"
            icon={Sparkles}
            className="justify-center"
          />
        ),
        cell: ({ row }) => (
          <div className="flex items-center justify-center">
            <Badge
              variant="outline"
              className="gap-1.5 border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 tabular-nums shadow-2xs"
            >
              <Sparkles className="size-3 shrink-0 text-amber-600" aria-hidden="true" />
              <span>+{row.original.xp_reward} XP</span>
            </Badge>
          </div>
        ),
        meta: { title: 'Thưởng XP' },
      }),

      columnHelper.display({
        id: 'actions',
        header: () => (
          <div className="text-center text-xs font-semibold uppercase tracking-wider text-slate-500">
            THAO TÁC
          </div>
        ),
        cell: ({ row }) => (
          <div className="flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
            {renderLessonActions(row.original, `Tùy chọn cho bài học ${row.original.title}`)}
          </div>
        ),
        enableHiding: false,
      }),
    ]);
  }, [renderLessonActions]);

  const lessonExportColumns = useMemo(
    () => [
      { id: 'id', header: 'Mã ID', accessor: (lesson: AdminLesson) => `#${lesson.id}` },
      { id: 'title', header: 'Tiêu đề bài học', accessor: (lesson: AdminLesson) => lesson.title },
      {
        id: 'type',
        header: 'Loại bài học',
        accessor: (lesson: AdminLesson) => getLessonTypeMeta(lesson.type).label,
      },
      {
        id: 'section',
        header: 'Phần học',
        accessor: (lesson: AdminLesson) => lesson.section?.title || 'Chưa gán',
      },
      {
        id: 'course',
        header: 'Khóa học',
        accessor: (lesson: AdminLesson) => lesson.section?.course?.title || '—',
      },
      {
        id: 'pass_threshold',
        header: 'Điểm đạt',
        accessor: (lesson: AdminLesson) => `${lesson.pass_threshold}%`,
      },
      {
        id: 'xp_reward',
        header: 'Thưởng XP',
        accessor: (lesson: AdminLesson) => `+${lesson.xp_reward} XP`,
      },
      {
        id: 'sort_order',
        header: 'Thứ tự',
        accessor: (lesson: AdminLesson) => lesson.sort_order,
      },
    ],
    [],
  );

  const renderLessonCard = (lesson: AdminLesson) => {
    const sectionTitle = lesson.section?.title;
    const courseTitle = lesson.section?.course?.title;
    const typeMeta = getLessonTypeMeta(lesson.type);
    const TypeIcon = typeMeta.Icon;

    return (
      <div className="space-y-3">
        {/* 1. Header: Icon + Tiêu đề + Menu thao tác */}
        <div className="flex items-start justify-between gap-2.5">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-brand-200/60 bg-brand-50 text-brand-600 shadow-2xs">
              <TypeIcon className="size-5" aria-hidden="true" />
            </div>
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-sm font-bold text-slate-900">{lesson.title}</span>
              <span className="truncate text-xs text-slate-500">
                #{lesson.id} • Thứ tự hiển thị: {lesson.sort_order}
              </span>
            </div>
          </div>

          <div className="shrink-0 -mr-1" onClick={(e) => e.stopPropagation()}>
            {renderLessonActions(lesson, `Tùy chọn cho bài học ${lesson.title}`)}
          </div>
        </div>

        {/* 2. Dải Badges: Loại + Điểm đạt + Thưởng XP */}
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <Badge
            variant="outline"
            className={cn(
              'rounded-full px-2.5 py-0.5 text-xs font-semibold',
              TYPE_BADGE_CLASS[lesson.type] ?? 'border-slate-200 bg-slate-50 text-slate-600',
            )}
          >
            {typeMeta.label}
          </Badge>
          <Badge
            variant="outline"
            className="gap-1 rounded-full border-brand-200 bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700 tabular-nums"
          >
            <Target className="size-3 shrink-0" aria-hidden="true" />
            <span>{lesson.pass_threshold}%</span>
          </Badge>
          <Badge
            variant="outline"
            className="gap-1 rounded-full border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 tabular-nums"
          >
            <Sparkles className="size-3 shrink-0" aria-hidden="true" />
            <span>+{lesson.xp_reward} XP</span>
          </Badge>
        </div>

        {/* 3. Vị trí: Phần học + Khóa học */}
        {sectionTitle && (
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs">
            <p className="flex items-center gap-1.5 font-medium text-slate-700">
              <Layers className="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
              <span className="truncate">{sectionTitle}</span>
            </p>
            {courseTitle && (
              <p className="mt-0.5 flex items-center gap-1.5 text-slate-500">
                <BookOpen className="size-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                <span className="truncate">{courseTitle}</span>
              </p>
            )}
          </div>
        )}

        {/* 4. Dòng đáy: Mã bài học + Lời gợi ý xem chi tiết */}
        <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <FileText className="size-3.5 text-slate-400" aria-hidden="true" />
            <span>Bài học #{lesson.id}</span>
          </div>
          <div className="flex items-center gap-1 text-xs font-semibold text-brand-600">
            <span>Chi tiết</span>
            <ChevronRight className="size-3.5" />
          </div>
        </div>
      </div>
    );
  };

  const toolbarHeader = (
    <div className="flex shrink-0 items-center gap-2">
      <div className="relative shrink-0">
        <FileText
          className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <select
          value={typeFilter}
          onChange={(event) => {
            setTypeFilter(event.target.value);
            setPage(1);
          }}
          aria-label="Lọc theo loại bài học"
          className={TOOLBAR_SELECT_CLASS}
        >
          {TYPE_FILTERS.map((filter) => (
            <option key={filter.value} value={filter.value}>
              {filter.label}
            </option>
          ))}
        </select>
      </div>

      <div className="relative shrink-0">
        <BookOpen
          className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <select
          value={courseFilter}
          onChange={(event) => handleCourseChange(event.target.value)}
          aria-label="Lọc theo khóa học"
          className={cn(TOOLBAR_SELECT_CLASS, 'w-44')}
        >
          <option value="">Tất cả khóa học</option>
          {visibleCourses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.title}
            </option>
          ))}
        </select>
      </div>

      <div className="relative shrink-0">
        <Layers
          className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <select
          value={sectionFilter}
          onChange={(event) => {
            setSectionFilter(event.target.value);
            setPage(1);
          }}
          aria-label="Lọc theo phần học"
          disabled={!courseFilter}
          title={!courseFilter ? 'Chọn khóa học trước để lọc theo phần học' : undefined}
          className={cn(TOOLBAR_SELECT_CLASS, 'w-44')}
        >
          <option value="">{courseFilter ? 'Tất cả phần học' : 'Chọn khóa học trước'}</option>
          {availableSections.map((section) => (
            <option key={section.id} value={section.id}>
              {section.title}
            </option>
          ))}
        </select>
      </div>
    </div>
  );

  const currentPage = lessonsResponse?.current_page ?? page;
  const lastPage = lessonsResponse?.last_page ?? 1;

  const paginationFooter = lessonsResponse ? (
    <div className="flex flex-col items-stretch justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-3 text-xs text-slate-600 sm:flex-row sm:items-center">
      <div className="w-full text-xs text-slate-500 sm:w-auto">
        Tổng số{' '}
        <strong className="font-semibold text-slate-800 tabular-nums">
          {(lessonsResponse.total ?? 0).toLocaleString('vi-VN')}
        </strong>{' '}
        hàng
      </div>

      <div className="flex w-full items-center justify-between gap-3 border-t border-slate-100 pt-2.5 sm:w-auto sm:justify-end sm:gap-6 sm:border-t-0 sm:pt-0">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="whitespace-nowrap text-xs font-medium text-slate-500">Hàng/trang</span>
          <select
            aria-label="Số bài học mỗi trang"
            value={perPage}
            onChange={(event) => {
              setPerPage(Number(event.target.value));
              setPage(1);
            }}
            className="h-8 cursor-pointer rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 shadow-2xs outline-none focus:border-brand-600"
          >
            {[5, 10, 15, 25, 50].map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2 sm:gap-4">
          <div className="whitespace-nowrap text-xs font-medium text-slate-700">
            Trang{' '}
            <strong className="font-semibold text-slate-900 tabular-nums">{currentPage}</strong> /{' '}
            <span className="tabular-nums">{lastPage}</span>
          </div>

          <div className="flex shrink-0 items-center space-x-1">
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setPage(1)}
              disabled={currentPage <= 1}
              title="Trang đầu"
              aria-label="Trang đầu"
              className="size-8 cursor-pointer rounded-lg border-slate-200 bg-white p-0 text-slate-600 shadow-2xs hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronsLeft className="size-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setPage(currentPage - 1)}
              disabled={currentPage <= 1}
              title="Trang trước"
              aria-label="Trang trước"
              className="size-8 cursor-pointer rounded-lg border-slate-200 bg-white p-0 text-slate-600 shadow-2xs hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setPage(currentPage + 1)}
              disabled={currentPage >= lastPage}
              title="Trang sau"
              aria-label="Trang sau"
              className="size-8 cursor-pointer rounded-lg border-slate-200 bg-white p-0 text-slate-600 shadow-2xs hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronRight className="size-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setPage(lastPage)}
              disabled={currentPage >= lastPage}
              title="Trang cuối"
              aria-label="Trang cuối"
              className="size-8 cursor-pointer rounded-lg border-slate-200 bg-white p-0 text-slate-600 shadow-2xs hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronsRight className="size-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <AdminShell
      title="Quản lý bài học"
      description="Tra cứu, lọc và mở bài học để chỉnh sửa nội dung, bài tập và cài đặt."
      action={
        <Link
          to={createLessonUrl}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition hover:bg-primary-2"
        >
          <Plus className="size-4" aria-hidden="true" />
          <span>Tạo bài học mới</span>
        </Link>
      }
    >
      <div className="space-y-6">
        {/* 1. KPI Statistics Cards placed above the table */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {/* Card 1: Tổng bài học */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4.5 shadow-xs transition-shadow hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-xl border border-brand-200/60 bg-brand-50 text-brand-600 shadow-2xs">
                <BookOpen className="size-5" />
              </span>
              <Badge
                variant="secondary"
                className="border border-slate-200/60 bg-slate-100 text-xs font-bold text-slate-600"
              >
                Toàn hệ thống
              </Badge>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black tracking-tight text-slate-900 tabular-nums">
                {isLoading ? '—' : totalLessons.toLocaleString('vi-VN')}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-slate-500">Tổng bài học</p>
            </div>
          </div>

          {/* Card 2: Khóa học đang hiển thị */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4.5 shadow-xs transition-shadow hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-xl border border-amber-200/60 bg-amber-50 text-amber-600 shadow-2xs">
                <GraduationCap className="size-5" />
              </span>
              <Badge
                variant="secondary"
                className="border border-amber-200/60 bg-amber-50 text-xs font-bold text-amber-700"
              >
                Đang phát hành
              </Badge>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black tracking-tight text-slate-900 tabular-nums">
                {visibleCourses.length.toLocaleString('vi-VN')}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-slate-500">Khóa học đang hiển thị</p>
            </div>
          </div>

          {/* Card 3: Phần học */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4.5 shadow-xs transition-shadow hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-xl border border-emerald-200/60 bg-emerald-50 text-emerald-600 shadow-2xs">
                <Layers className="size-5" />
              </span>
              <Badge
                variant="secondary"
                className="border border-emerald-200/60 bg-emerald-50 text-xs font-bold text-emerald-700"
              >
                Chương trình
              </Badge>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black tracking-tight text-slate-900 tabular-nums">
                {totalSections.toLocaleString('vi-VN')}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-slate-500">Phần học</p>
            </div>
          </div>

          {/* Card 4: Bài học thực hành */}
          <div className="rounded-2xl border border-slate-200/80 bg-white p-4.5 shadow-xs transition-shadow hover:shadow-sm">
            <div className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-xl border border-rose-200/60 bg-rose-50 text-rose-600 shadow-2xs">
                <Sparkles className="size-5" />
              </span>
              <Badge
                variant="secondary"
                className="border border-rose-200/60 bg-rose-50 text-xs font-bold text-rose-700"
              >
                Tương tác
              </Badge>
            </div>
            <div className="mt-3">
              <p className="text-2xl font-black tracking-tight text-slate-900 tabular-nums">
                {practiceLessonsCount.toLocaleString('vi-VN')}
              </p>
              <p className="mt-0.5 text-xs font-semibold text-slate-500">Bài học thực hành</p>
            </div>
          </div>
        </div>

        {/* 2. Enterprise CRM DataTable matching user management */}
        <DataTable
          header={
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-brand-200/60 bg-brand-50 text-brand-600 shadow-2xs">
                <BookOpen className="size-5" aria-hidden="true" />
              </div>
              <h2 className="text-base font-bold text-ink-1">Danh sách bài học</h2>
            </div>
          }
          columns={lessonColumns}
          data={lessonsList}
          searchValue={searchInput}
          onSearchChange={setSearchInput}
          searchPlaceholder="Tìm theo tiêu đề bài học..."
          toolbarHeader={toolbarHeader}
          hasExternalFilters={activeFilterCount > 0}
          onResetExternalFilters={resetFilters}
          enableRowSelection={false}
          enableColumnVisibility={true}
          enablePagination={false}
          enableExport={true}
          exportTitle="Danh sách bài học"
          exportFileName="danh-sach-bai-hoc"
          exportColumns={lessonExportColumns}
          pageSize={100}
          isLoading={isLoading}
          loadingRowCount={5}
          onRowClick={handleOpenEdit}
          renderCard={renderLessonCard}
          emptyState={
            <div className="px-4 py-12 text-center">
              <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl border border-slate-200/60 bg-slate-100 text-slate-500">
                <FileText className="size-6 text-slate-400" aria-hidden="true" />
              </div>
              <p className="text-sm font-semibold text-slate-800">Không tìm thấy bài học nào</p>
              <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
                {activeFilterCount > 0
                  ? 'Không có bài học nào khớp với bộ lọc tìm kiếm hiện tại.'
                  : 'Chưa có bài học nào trong hệ thống.'}
              </p>
              {activeFilterCount > 0 ? (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  Xóa bộ lọc
                </button>
              ) : (
                <Link
                  to={createLessonUrl}
                  className="mt-4 inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground transition hover:bg-primary-2"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  Tạo bài học đầu tiên
                </Link>
              )}
            </div>
          }
          footer={paginationFooter}
        />
      </div>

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
            <div className="mt-2 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-700">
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
