import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileText,
  GripVertical,
  Headphones,
  Loader2,
  Lock,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  PenLine,
  Trophy,
  Video,
  X,
  type LucideIcon,
} from 'lucide-react';
import { BrandMark } from '@/components/layout/BrandMark';
import { cn } from '@/core/utils/cn';
import { useGamificationQuery } from '../api/useGamification';
import { useCourseQuery, useSectionQuery } from '../api/useCourse';
import { useLessonQuery } from '../api/useLesson';
import { useLessonAttemptMutation } from '../api/useLessonAttempt';
import {
  CourseLearningSidebar,
  type CourseOutlineSection,
} from '../components/CourseLearningSidebar';
import { GamificationMetricsBar } from '../components/GamificationMetricsBar';
import { LessonExercise } from '../components/LessonExercise';
import { QuizContent } from '../components/QuizContent';
import { ResourceContent } from '../components/ResourceContent';
import { TheoryContent } from '../components/TheoryContent';
import { VideoContent } from '../components/VideoContent';
import { WritingContent } from '../components/WritingContent';
import type {
  AttemptResult,
  LessonExerciseResult,
  LessonSummary,
  LessonType,
} from '../types';

const LESSON_TYPE_META: Record<
  LessonType,
  {
    label: string;
    icon: LucideIcon;
    subtitle: (passThreshold: number) => string;
  }
> = {
  video: {
    label: 'Video',
    icon: Video,
    subtitle: () => 'Xem video bài giảng và hoàn thành bài tập ôn tập kiến thức.',
  },
  theory: {
    label: 'Lý thuyết',
    icon: BookOpen,
    subtitle: () => 'Đọc kỹ nội dung và đánh dấu hoàn thành khi đã nắm vững.',
  },
  quiz: {
    label: 'Trắc nghiệm',
    icon: ClipboardList,
    subtitle: (passThreshold) => `Cần đạt tối thiểu ${passThreshold}% để hoàn thành bài học.`,
  },
  writing: {
    label: 'Thực hành viết',
    icon: PenLine,
    subtitle: () => 'Viết câu trả lời và nhận nhận xét chi tiết từ AI Giảng Viên.',
  },
  postcard: {
    label: 'Audio',
    icon: Headphones,
    subtitle: () => 'Nghe nội dung bài học và đánh dấu hoàn thành khi đã sẵn sàng.',
  },
  document: {
    label: 'Tài liệu',
    icon: FileText,
    subtitle: () => 'Xem tài liệu học tập và đánh dấu hoàn thành.',
  },
};

function sortLessons(lessons: LessonSummary[]): LessonSummary[] {
  return [...lessons].sort((a, b) => a.sort_order - b.sort_order || a.id - b.id);
}

const SIDEBAR_WIDTH_STORAGE_KEY = 'softskill_course_sidebar_width';
const SIDEBAR_COLLAPSED_STORAGE_KEY = 'softskill_course_sidebar_collapsed';
const DEFAULT_SIDEBAR_WIDTH = 320;
const MIN_SIDEBAR_WIDTH = 240;
const MAX_SIDEBAR_WIDTH = 460;

function clampSidebarWidth(width: number): number {
  return Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, Math.round(width)));
}

function readStoredSidebarWidth(): number {
  if (typeof window === 'undefined') return DEFAULT_SIDEBAR_WIDTH;
  try {
    const stored = Number(window.localStorage.getItem(SIDEBAR_WIDTH_STORAGE_KEY));
    return Number.isFinite(stored) && stored > 0
      ? clampSidebarWidth(stored)
      : DEFAULT_SIDEBAR_WIDTH;
  } catch {
    return DEFAULT_SIDEBAR_WIDTH;
  }
}

function readStoredSidebarCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export const CourseLessonPage: React.FC = () => {
  const navigate = useNavigate();
  const { slug = 'ky-nang-mem' } = useParams<{ slug?: string }>();
  const [searchParams] = useSearchParams();
  const modeParam = searchParams.get('mode');
  const requestedMode: 'video' | 'exercise' =
    modeParam === 'exercise' || modeParam === 'game' ? 'exercise' : 'video';
  const [isOutlineOpen, setIsOutlineOpen] = useState(false);
  const [sidebarWidth, setSidebarWidth] = useState(readStoredSidebarWidth);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(readStoredSidebarCollapsed);
  const [isResizingSidebar, setIsResizingSidebar] = useState(false);

  const courseQuery = useCourseQuery(slug);
  const sortedSections = useMemo(
    () => [...(courseQuery.data?.sections ?? [])].sort((a, b) => a.sort_order - b.sort_order),
    [courseQuery.data?.sections],
  );

  const initialSection = sortedSections[0];
  const hasEmbeddedLessons = sortedSections.some((section) => Array.isArray(section.lessons));
  const sectionQuery = useSectionQuery(hasEmbeddedLessons ? undefined : initialSection?.id);

  const normalizedSections = useMemo<CourseOutlineSection[]>(() => {
    let lessonCounter = 0;

    return sortedSections.map((section) => {
      const sourceLessons = Array.isArray(section.lessons)
        ? section.lessons
        : section.id === initialSection?.id
          ? (sectionQuery.data?.lessons ?? [])
          : [];

      const lessons = sortLessons(sourceLessons).map((lesson) => {
        lessonCounter += 1;
        return { ...lesson, lessonNumber: lessonCounter };
      });

      return { ...section, lessons };
    });
  }, [sortedSections, initialSection?.id, sectionQuery.data?.lessons]);

  const lessonNodes = useMemo(
    () =>
      normalizedSections.flatMap((section) =>
        section.lessons.map((lesson) => ({ lesson, section })),
      ),
    [normalizedSections],
  );

  const totalLessons = lessonNodes.length;
  const completedLessons = lessonNodes.filter(({ lesson }) => lesson.status === 'passed').length;
  const progressPercentage =
    totalLessons > 0
      ? Math.round((completedLessons / totalLessons) * 100)
      : (courseQuery.data?.summary.percentage ?? 0);

  const firstAvailableNode = useMemo(
    () =>
      lessonNodes.find(({ lesson }) => lesson.status !== 'locked' && lesson.status !== 'passed') ??
      lessonNodes.find(({ lesson }) => lesson.status !== 'locked'),
    [lessonNodes],
  );

  const requestedLessonId = Number(searchParams.get('lesson')) || undefined;
  const selectedLessonId = requestedLessonId ?? firstAvailableNode?.lesson.id;
  const lessonQuery = useLessonQuery(selectedLessonId);
  const attemptMutation = useLessonAttemptMutation(selectedLessonId);
  const { data: gamification } = useGamificationQuery();
  const [completion, setCompletion] = useState<AttemptResult | null>(null);

  const lesson = lessonQuery.data;
  const selectedNode = lessonNodes.find(({ lesson: item }) => item.id === selectedLessonId);
  const lessonNumber = selectedNode?.lesson.lessonNumber ?? 1;
  const currentLessonIndex = lessonNodes.findIndex(
    ({ lesson: item }) => item.id === selectedLessonId,
  );
  const previousNode = currentLessonIndex > 0 ? lessonNodes[currentLessonIndex - 1] : null;
  const nextNode =
    currentLessonIndex >= 0 && currentLessonIndex < lessonNodes.length - 1
      ? lessonNodes[currentLessonIndex + 1]
      : null;
  const canGoPrevious = Boolean(previousNode && previousNode.lesson.status !== 'locked');
  const canGoNext = Boolean(nextNode && nextNode.lesson.status !== 'locked');

  const effectiveType = lesson?.type ?? selectedNode?.lesson.type ?? 'video';
  const typeMeta = LESSON_TYPE_META[effectiveType];
  const TypeIcon = typeMeta.icon;
  const hasExercise = Boolean(
    lesson
      ? lesson.content.exercise_enabled &&
          ((lesson.content.review_game?.length ?? 0) > 0 || lesson.content.exercisable === true)
      : selectedNode?.lesson.exercise_enabled ||
          (selectedNode?.lesson.review_game_count ?? 0) > 0,
  );
  const isLessonPassed = lesson?.status === 'passed';
  const isExerciseMode = requestedMode === 'exercise' && hasExercise && isLessonPassed;
  const exerciseQuestionCount = lesson?.content.review_game?.length ?? 0;
  const canCompleteVideoDirectly = lesson?.type === 'video' && lesson.status !== 'passed';

  useEffect(() => {
    if (!isOutlineOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOutlineOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOutlineOpen]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(sidebarWidth));
    } catch {
      // Ignore storage failures in restricted browsing contexts.
    }
  }, [sidebarWidth]);

  useEffect(() => {
    try {
      window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(isSidebarCollapsed));
    } catch {
      // Ignore storage failures in restricted browsing contexts.
    }
  }, [isSidebarCollapsed]);

  const startResizingSidebar = (event: React.PointerEvent<HTMLDivElement>) => {
    if (isSidebarCollapsed) return;
    event.preventDefault();

    const startX = event.clientX;
    const startWidth = sidebarWidth;
    setIsResizingSidebar(true);

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const rawWidth = startWidth + moveEvent.clientX - startX;
      if (rawWidth < MIN_SIDEBAR_WIDTH - 60) {
        setIsSidebarCollapsed(true);
        stopResizing();
        return;
      }
      setSidebarWidth(clampSidebarWidth(rawWidth));
    };

    const stopResizing = () => {
      setIsResizingSidebar(false);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', stopResizing);
      window.removeEventListener('pointercancel', stopResizing);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', stopResizing);
    window.addEventListener('pointercancel', stopResizing);
  };

  const handleSidebarResizeKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setSidebarWidth((current) => clampSidebarWidth(current - 16));
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      setSidebarWidth((current) => clampSidebarWidth(current + 16));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setSidebarWidth(DEFAULT_SIDEBAR_WIDTH);
    } else if (event.key === 'End') {
      event.preventDefault();
      setSidebarWidth(MAX_SIDEBAR_WIDTH);
    }
  };

  const openLessonPage = (lessonId: number, mode: 'video' | 'exercise' = 'video') => {
    const modeSuffix = mode === 'exercise' ? '&mode=exercise' : '';
    navigate(`/courses/${slug}/learn/lesson?lesson=${lessonId}${modeSuffix}`);
    setIsOutlineOpen(false);
  };

  const goToNextOrCourse = () => {
    if (nextNode && nextNode.lesson.status !== 'locked') {
      openLessonPage(nextNode.lesson.id);
      return;
    }

    navigate(`/courses/${slug}`);
  };

  const closeCompletion = () => {
    setCompletion(null);
  };

  const continueAfterCompletion = () => {
    const nextLessonId = completion?.next_lesson?.id;
    setCompletion(null);

    if (nextLessonId) {
      navigate(`/courses/${slug}/learn/lesson?lesson=${nextLessonId}`);
    } else {
      navigate(`/courses/${slug}`);
    }
  };

  const submitAttempt = (payload: Parameters<typeof attemptMutation.mutate>[0]) => {
    attemptMutation.mutate(payload, {
      onSuccess: (result) => setCompletion(result),
    });
  };

  const handleQuizSubmit = (answers: number[], sessionId: string) => {
    submitAttempt({ answers, session_id: sessionId });
  };

  const handleExerciseCompleted = (result: LessonExerciseResult) => {
    if (result.xp_earned > 0) {
      setCompletion(result);
      return;
    }
    goToNextOrCourse();
  };

  if (courseQuery.isLoading && !courseQuery.data) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f6f8fc]">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-500">
          <Loader2 className="size-5 animate-spin text-[#1447e6]" aria-hidden="true" />
          <span>Đang tải khóa học...</span>
        </div>
      </div>
    );
  }

  if (sortedSections.length === 0 || totalLessons === 0) {
    return (
      <div className="min-h-screen bg-[#f6f8fc] text-slate-900">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex h-16 max-w-[1200px] items-center gap-3 px-4 sm:px-6">
            <Link
              to="/courses"
              aria-label="Về danh sách khóa học"
              className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
            </Link>
            <BrandMark className="size-7 shrink-0" />
            <span className="truncate text-sm font-bold text-slate-900">
              {courseQuery.data?.title ?? 'Khóa học'}
            </span>
          </div>
        </header>

        <main className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
          <div className="flex size-14 items-center justify-center rounded-2xl border border-slate-200 bg-white text-[#1447e6] shadow-xs">
            <BookOpen className="size-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 font-display text-xl font-semibold tracking-tight text-slate-900">
            Khóa học chưa có bài học nào
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-500">
            Các bài học sẽ xuất hiện tại đây ngay khi quản trị viên xuất bản nội dung khóa học.
          </p>
          <Link
            to="/courses"
            className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#1447e6] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0d33b3]"
          >
            Quay lại các khóa học
          </Link>
        </main>
      </div>
    );
  }

  const livesCount = gamification?.lives_count ?? 5;
  const livesMax = gamification?.lives_max ?? 5;

  return (
    <div className="min-h-screen bg-[#f6f8fc] text-slate-900">
      <header className="sticky top-0 z-40 h-16 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/85">
        <div className="flex h-full items-center gap-3 px-3 sm:px-5">
          <Link
            to={`/courses/${slug}`}
            aria-label="Về trang khóa học"
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
          </Link>

          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark className="hidden size-7 shrink-0 sm:block" />
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#0d34a8]">
                Đang học
              </p>
              <p className="truncate text-sm font-bold text-slate-900">
                {courseQuery.data?.title ?? 'Khóa học'}
              </p>
            </div>
          </div>

          <div className="mx-auto hidden max-w-md flex-1 items-center gap-3 md:flex">
            <div className="flex-1">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                <span>Tiến độ khóa học</span>
                <span className="font-semibold text-slate-700 tabular-nums">
                  {completedLessons}/{totalLessons} bài
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Tiến độ hoàn thành khóa học"
                aria-valuenow={progressPercentage}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100"
              >
                <div
                  className="h-full rounded-full bg-[#1447e6] transition-[width] duration-500 ease-out"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
            </div>
            <span className="text-sm font-bold text-[#1447e6] tabular-nums">
              {progressPercentage}%
            </span>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsSidebarCollapsed((current) => !current)}
              aria-label={isSidebarCollapsed ? 'Mở rộng thanh bài học' : 'Thu gọn thanh bài học'}
              aria-controls="course-learning-sidebar"
              aria-expanded={!isSidebarCollapsed}
              title={isSidebarCollapsed ? 'Mở rộng thanh bài học' : 'Thu gọn thanh bài học'}
              className="hidden size-9 cursor-pointer items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 lg:inline-flex"
            >
              {isSidebarCollapsed ? (
                <PanelLeftOpen className="size-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="size-4" aria-hidden="true" />
              )}
            </button>

            <div className="hidden md:block">
              <GamificationMetricsBar
                compact
                currentStreak={gamification?.current_streak ?? 0}
                longestStreak={gamification?.longest_streak ?? 0}
                totalXp={gamification?.total_xp ?? 0}
                xpMultiplier={gamification?.xp_multiplier ?? 1}
                livesCount={livesCount}
                livesMax={livesMax}
                livesRefillAt={gamification?.lives_refill_at}
              />
            </div>

            <button
              type="button"
              onClick={() => setIsOutlineOpen(true)}
              aria-label="Mở danh sách bài học"
              className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 lg:hidden"
            >
              <Menu className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <div className={cn('flex min-h-[calc(100vh-4rem)]', isResizingSidebar && 'select-none')}>
        {!isSidebarCollapsed && (
          <aside
            id="course-learning-sidebar"
            aria-hidden={isOutlineOpen ? true : undefined}
            style={{ width: sidebarWidth }}
            className={cn(
              'relative hidden shrink-0 border-r border-slate-200 bg-white lg:block',
              !isResizingSidebar && 'transition-[width] duration-200 ease-out',
            )}
          >
            <div className="sticky top-16 h-[calc(100vh-4rem)]">
              <CourseLearningSidebar
                courseSlug={slug}
                sections={normalizedSections}
                selectedLessonId={selectedLessonId}
                activeMode={isExerciseMode ? 'exercise' : 'video'}
                completedLessons={completedLessons}
                totalLessons={totalLessons}
                progressPercentage={progressPercentage}
                onSelectLesson={openLessonPage}
              />
            </div>

            <div
              role="separator"
              aria-orientation="vertical"
              aria-label="Kéo để thay đổi độ rộng danh sách bài học"
              aria-valuemin={MIN_SIDEBAR_WIDTH}
              aria-valuemax={MAX_SIDEBAR_WIDTH}
              aria-valuenow={sidebarWidth}
              tabIndex={0}
              onPointerDown={startResizingSidebar}
              onKeyDown={handleSidebarResizeKeyDown}
              onDoubleClick={() => setSidebarWidth(DEFAULT_SIDEBAR_WIDTH)}
              title="Kéo để thay đổi độ rộng · Nháy đúp để đặt lại"
              className="absolute inset-y-0 right-0 z-10 flex w-2.5 cursor-col-resize items-center justify-center outline-none transition-colors hover:bg-[#1447e6]/5 focus-visible:bg-[#1447e6]/5"
            >
              <span className="flex h-8 w-4 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 shadow-xs transition-colors hover:border-slate-300">
                <GripVertical className="size-3" aria-hidden="true" />
              </span>
            </div>
          </aside>
        )}

        <main data-learning-main className="min-w-0 flex-1">
          <div className="mx-auto w-full max-w-[1040px] px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <nav
                aria-label="Breadcrumb"
                className="flex min-w-0 items-center gap-1.5 text-xs text-slate-500"
              >
                <Link to="/courses" className="transition-colors hover:text-[#1447e6]">
                  Khóa học
                </Link>
                <ChevronRight className="size-3.5 shrink-0 text-slate-300" aria-hidden="true" />
                <span className="truncate">{courseQuery.data?.title ?? 'Khóa học'}</span>
                {selectedNode?.section.title && (
                  <>
                    <ChevronRight className="size-3.5 shrink-0 text-slate-300" aria-hidden="true" />
                    <span className="truncate">{selectedNode.section.title}</span>
                  </>
                )}
              </nav>

              <div className="flex items-center gap-2">
                {lesson && (
                  <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 tabular-nums">
                    Bài {lessonNumber}/{totalLessons}
                  </span>
                )}
                {lesson && (
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700 tabular-nums">
                    +{lesson.xp_reward} XP
                  </span>
                )}
              </div>
            </div>

            {effectiveType !== 'video' && (
              <header className="mt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#0d34a8] ring-1 ring-[#1447e6]/15">
                    <TypeIcon className="size-3.5" aria-hidden="true" />
                    {typeMeta.label.toUpperCase()}
                  </span>
                  {lesson?.status === 'passed' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                      <CheckCircle2 className="size-3.5" aria-hidden="true" />
                      Đã hoàn thành
                    </span>
                  )}
                </div>

                <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-[32px] sm:leading-tight">
                  {lesson?.title ?? 'Đang tải bài học...'}
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
                  {typeMeta.subtitle(lesson?.pass_threshold ?? 70)}
                </p>
              </header>
            )}

            <section aria-label="Nội dung bài học" className="mt-5">
              {lessonQuery.isLoading ? (
                <div className="flex min-h-[360px] items-center justify-center rounded-2xl border border-slate-200 bg-white text-sm text-slate-400">
                  <span className="inline-flex items-center gap-2">
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Đang tải nội dung bài học...
                  </span>
                </div>
              ) : lessonQuery.error || !lesson ? (
                <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
                  <p>Bài học chưa được mở khóa hoặc không tồn tại.</p>
                  <button
                    type="button"
                    onClick={() => navigate(`/courses/${slug}`)}
                    className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl bg-[#1447e6] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0d33b3]"
                  >
                    Về trang khóa học
                  </button>
                </div>
              ) : isExerciseMode ? (
                <LessonExercise
                  key={`exercise-${lesson.id}`}
                  lessonId={lesson.id}
                  title={lesson.title}
                  isAlreadyPassed={isLessonPassed}
                  onCompleted={handleExerciseCompleted}
                  onExit={() => openLessonPage(lesson.id, 'video')}
                />
              ) : (
                  <>
                    {lesson.type === 'video' && (
                      <VideoContent
                        content={lesson.content}
                        title={lesson.title}
                        isAlreadyPassed={lesson.status === 'passed'}
                        hasExercise={hasExercise}
                        onComplete={() => submitAttempt({ completed: true })}
                        onExerciseRequested={() => {
                          if (isLessonPassed) {
                            openLessonPage(lesson.id, 'exercise');
                          }
                        }}
                        isSubmitting={attemptMutation.isPending}
                      />
                    )}
                    {lesson.type === 'theory' && (
                      <TheoryContent
                        content={lesson.content}
                        onComplete={() => submitAttempt({ completed: true })}
                        isSubmitting={attemptMutation.isPending}
                      />
                    )}
                    {lesson.type === 'quiz' && (
                      <QuizContent
                        lessonId={lesson.id}
                        questions={lesson.content.questions || []}
                        onSubmit={handleQuizSubmit}
                        isSubmitting={attemptMutation.isPending}
                      />
                    )}
                    {lesson.type === 'writing' && (
                      <WritingContent
                        content={lesson.content}
                        onSubmit={(content) => submitAttempt({ content })}
                        isSubmitting={attemptMutation.isPending}
                      />
                    )}
                    {(lesson.type === 'postcard' || lesson.type === 'document') && (
                      <ResourceContent
                        content={lesson.content}
                        type={lesson.type}
                        onComplete={() => submitAttempt({ completed: true })}
                        isSubmitting={attemptMutation.isPending}
                      />
                    )}

                    {hasExercise && (
                      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1447e6]/20 bg-[#eef2fe]/60 px-4 py-4">
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 text-sm font-extrabold text-[#0b1f52]">
                            <ClipboardList className="size-4 text-[#1447e6]" aria-hidden="true" />
                            Bài tập ôn tập sau bài học
                          </p>
                          <p className="mt-1 text-xs text-slate-600">
                            {!isLessonPassed
                              ? 'Hoàn thành bài học trước để mở khóa bài tập ôn tập.'
                              : exerciseQuestionCount > 0
                                ? `${exerciseQuestionCount} câu hỏi · Mỗi câu trả lời sai trừ 1 tim.`
                                : 'Mỗi câu trả lời sai trừ 1 tim.'}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={!isLessonPassed}
                          onClick={() => {
                            if (isLessonPassed) {
                              openLessonPage(lesson.id, 'exercise');
                            }
                          }}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#1447e6] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#0f39c4] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 disabled:shadow-none"
                        >
                          {!isLessonPassed && <Lock className="size-3.5" aria-hidden="true" />}
                          {isLessonPassed ? 'Ôn tập lại' : 'Làm bài tập'}
                          <ArrowRight className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </>
              )}
            </section>

            {lesson && !lessonQuery.isLoading && !lessonQuery.error && (
              <nav
                aria-label="Điều hướng bài học"
                className="mt-8 flex flex-col gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-stretch"
              >
                <button
                  type="button"
                  disabled={!canGoPrevious}
                  onClick={() => previousNode && openLessonPage(previousNode.lesson.id)}
                  title={previousNode?.lesson.title}
                  className="flex min-h-[60px] min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-left transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ChevronLeft className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                      Bài trước
                    </span>
                    <span className="block truncate text-xs font-semibold text-slate-700">
                      {previousNode?.lesson.title ?? 'Đây là bài đầu tiên'}
                    </span>
                  </span>
                </button>

                {canCompleteVideoDirectly && (
                  <button
                    type="button"
                    onClick={() => submitAttempt({ completed: true })}
                    disabled={attemptMutation.isPending}
                    className="inline-flex min-h-[60px] shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-[#1447e6] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0d33b3] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                    <span className="whitespace-nowrap">
                      {attemptMutation.isPending ? 'Đang lưu...' : 'Hoàn thành bài học'}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={!canGoNext}
                  onClick={() => nextNode && openLessonPage(nextNode.lesson.id)}
                  title={nextNode?.lesson.title}
                  className="flex min-h-[60px] min-w-0 flex-1 cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-right transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block whitespace-nowrap text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
                      Bài tiếp theo
                    </span>
                    <span className="block truncate text-xs font-semibold text-slate-700">
                      {nextNode?.lesson.title ?? 'Đã hết bài học'}
                    </span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
                </button>
              </nav>
            )}
          </div>
        </main>
      </div>

      {isOutlineOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Danh sách bài học"
        >
          <div
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-xs"
            onClick={() => setIsOutlineOpen(false)}
            aria-hidden="true"
          />
          <div className="relative flex h-full w-[min(88vw,340px)] flex-col bg-white shadow-2xl">
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 px-4">
              <span className="truncate text-sm font-bold text-slate-900">
                {courseQuery.data?.title ?? 'Nội dung khóa học'}
              </span>
              <button
                type="button"
                onClick={() => setIsOutlineOpen(false)}
                aria-label="Đóng danh sách bài học"
                className="inline-flex size-9 cursor-pointer items-center justify-center rounded-full text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <CourseLearningSidebar
                courseSlug={slug}
                sections={normalizedSections}
                selectedLessonId={selectedLessonId}
                activeMode={isExerciseMode ? 'exercise' : 'video'}
                completedLessons={completedLessons}
                totalLessons={totalLessons}
                progressPercentage={progressPercentage}
                onSelectLesson={openLessonPage}
              />
            </div>
          </div>
        </div>
      )}

      {completion && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lesson-complete-title"
        >
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl">
            <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <Trophy className="size-7" aria-hidden="true" />
            </div>
            <h2
              id="lesson-complete-title"
              className="mt-4 font-display text-2xl font-semibold tracking-tight text-slate-900"
            >
              Chúc mừng bạn!
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Bạn đã hoàn thành bài học và nhận được{' '}
              <strong className="text-[#0d34a8]">+{completion.xp_earned} XP</strong>.
            </p>
            {(completion.xp_bonus ?? 0) > 0 && (
              <p className="mt-1 text-xs font-bold text-amber-600">
                Thưởng chuỗi trả lời đúng: +{completion.xp_bonus} XP
              </p>
            )}
            {(completion.milestone_bonus ?? 0) > 0 && (
              <p className="mt-1 text-xs font-bold text-emerald-600">
                Hoàn thành chặng: +{completion.milestone_bonus} XP
              </p>
            )}
            {completion.next_lesson?.title && (
              <p className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700">
                Bài tiếp theo: {completion.next_lesson.title}
              </p>
            )}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={closeCompletion}
                className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                Ở lại bài học
              </button>
              {completion.next_lesson?.id ? (
                <button
                  type="button"
                  onClick={continueAfterCompletion}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1447e6] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0d33b3]"
                >
                  Học tiếp bài mới
                  <ArrowRight className="size-4" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setCompletion(null);
                    navigate(`/courses/${slug}`);
                  }}
                  className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#1447e6] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0d33b3]"
                >
                  Về trang khóa học
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
