import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { useCourseOutline } from '../api/useCourseOutline';
import {
  HorizontalLessonRoadmap,
  type RoadLessonNode,
} from '../components/HorizontalLessonRoadmap';

export function CourseRoadmapPage() {
  const { slug = '' } = useParams<{ slug?: string }>();
  const navigate = useNavigate();
  const {
    courseQuery,
    sectionQuery,
    lessonNodes,
    progressPercentage,
    firstAvailableNode,
    isLoading,
  } = useCourseOutline(slug);

  const roadNodes = useMemo<RoadLessonNode[]>(
    () =>
      lessonNodes.flatMap(({ lesson, section }) => {
        const node: RoadLessonNode = {
          key: `lesson-${lesson.id}`,
          kind: 'lesson',
          lesson,
          section,
          lessonNumber: lesson.lessonNumber,
        };

        if (lesson.type !== 'video') return [node];

        return [node, { ...node, key: `game-${lesson.id}`, kind: 'video-game' }];
      }),
    [lessonNodes],
  );

  const courseError = courseQuery.isError || sectionQuery.isError;
  const circumference = 2 * Math.PI * 19;

  return (
    <div className="min-h-screen bg-[#edf3f9] text-slate-800">
      <main id="main-content" className="mx-auto w-full max-w-[1740px] px-4 pb-10 pt-6 sm:px-6">
        <header className="mb-5 flex items-center justify-between gap-3 sm:mb-7">
          <div className="flex min-w-0 items-center gap-3">
            <Link
              to="/courses"
              aria-label="Quay lại các khóa học"
              className="flex size-10 shrink-0 items-center justify-center rounded-full border border-[#0cb5b2] bg-white text-[#087f7c] transition-colors hover:bg-[#e9fbfa] focus-visible:outline-2 focus-visible:outline-brand-600"
            >
              <ArrowLeft className="size-6" aria-hidden="true" />
            </Link>
            <div className="min-w-0">
              <h1 className="font-display text-xl font-extrabold text-[#19345d] sm:text-2xl">
                {courseQuery.data?.title ?? 'Khóa học'}
              </h1>
              <p className="mt-1 text-xs text-slate-600 sm:text-sm">
                Chọn bài học video hoặc game ôn tập trên lộ trình để luyện tập
              </p>
            </div>
          </div>

          <div
            role="progressbar"
            aria-label="Tiến độ hoàn thành khóa học"
            aria-valuenow={progressPercentage}
            aria-valuemin={0}
            aria-valuemax={100}
            className="relative flex size-14 shrink-0 items-center justify-center rounded-full bg-white shadow-sm"
          >
            <svg viewBox="0 0 48 48" className="size-14 -rotate-90" aria-hidden="true">
              <circle cx="24" cy="24" r="19" fill="none" stroke="#dff5f3" strokeWidth="4.5" />
              <circle
                cx="24"
                cy="24"
                r="19"
                fill="none"
                stroke="#0cb5b2"
                strokeWidth="4.5"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progressPercentage / 100)}
                className="motion-safe:transition-[stroke-dashoffset] motion-safe:duration-500"
              />
            </svg>
            <span className="absolute text-[11px] font-extrabold tabular-nums text-[#19345d]">
              {progressPercentage}%
            </span>
          </div>
        </header>

        {courseError && roadNodes.length === 0 ? (
          <section className="flex min-h-64 flex-col items-center justify-center rounded-3xl border border-slate-200 bg-white p-6 text-center">
            <p role="alert" className="font-semibold text-slate-800">
              Không thể tải lộ trình khóa học.
            </p>
            <button
              type="button"
              onClick={() => {
                if (courseQuery.isError) void courseQuery.refetch();
                if (sectionQuery.isError) void sectionQuery.refetch();
              }}
              className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground"
            >
              <RefreshCw className="size-4" /> Thử lại
            </button>
          </section>
        ) : (
          <HorizontalLessonRoadmap
            nodes={roadNodes}
            selectedLessonId={firstAvailableNode?.lesson.id}
            isLoading={isLoading}
            onSelectLesson={(lessonId, mode) =>
              navigate(
                `/courses/${slug}/learn/lesson?lesson=${lessonId}${mode === 'exercise' ? '&mode=exercise' : ''}`,
              )
            }
          />
        )}
      </main>
    </div>
  );
}
