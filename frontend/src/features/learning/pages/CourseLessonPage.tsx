import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { AppIcon as Icon } from '@/components/layout/AppIcon';
import { LandingNavbar } from '@/features/landing/components/LandingNavbar';
import { I18nProvider } from '@/features/landing/i18n';
import { useLearningPathQuery, useSectionQuery } from '../api/useLearningPath';
import { useLessonQuery } from '../api/useLesson';
import { useLessonAttemptMutation } from '../api/useLessonAttempt';
import {
  HorizontalLessonRoadmap,
  type RoadLessonNode,
} from '../components/HorizontalLessonRoadmap';
import { VideoContent } from '../components/VideoContent';
import { TheoryContent } from '../components/TheoryContent';
import { QuizContent } from '../components/QuizContent';
import { WritingContent } from '../components/WritingContent';
import { ResourceContent } from '../components/ResourceContent';
import type { AttemptResult } from '../types';

export const CourseLessonPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { slug = 'ky-nang-mem' } = useParams<{ slug?: string }>();
  const [searchParams] = useSearchParams();
  const isLessonRoute = location.pathname.endsWith('/lesson');
  const requestedMode = searchParams.get('mode') === 'game' ? 'game' : 'video';

  const pathQuery = useLearningPathQuery(slug);
  const sections = useMemo(
    () =>
      [...(pathQuery.data?.sections ?? [])].sort(
        (a, b) => a.sort_order - b.sort_order,
      ),
    [pathQuery.data?.sections],
  );

  const requestedLessonId = Number(searchParams.get('lesson')) || undefined;
  const initialSection = sections[0];
  const hasEmbeddedLessons = sections.some((s) => Array.isArray(s.lessons));
  const sectionQuery = useSectionQuery(
    hasEmbeddedLessons ? undefined : initialSection?.id,
  );

  const roadNodes: RoadLessonNode[] = useMemo(() => {
    const collected: RoadLessonNode[] = [];
    let lessonCounter = 0;

    for (const section of sections) {
      const sectionLessons = Array.isArray(section.lessons)
        ? [...section.lessons].sort((a, b) => a.sort_order - b.sort_order)
        : section.id === initialSection?.id
          ? [...(sectionQuery.data?.lessons ?? [])].sort(
              (a, b) => a.sort_order - b.sort_order,
            )
          : [];

      for (const lesson of sectionLessons) {
        lessonCounter += 1;
        collected.push({
          key: `lesson-${lesson.id}`,
          kind: 'lesson',
          lesson,
          section,
          lessonNumber: lessonCounter,
          globalIndex: collected.length,
        });

        if (lesson.type === 'video' && (lesson.has_checkpoints || (lesson.review_game_count ?? 0) > 0)) {
          collected.push({
            key: `game-${lesson.id}`,
            kind: 'video-game',
            lesson,
            section,
            lessonNumber: lessonCounter,
            globalIndex: collected.length,
          });
        }
      }
    }
    return collected;
  }, [sections, initialSection?.id, sectionQuery.data?.lessons]);

  const lessonOnlyNodes = useMemo(
    () => roadNodes.filter((n) => n.kind === 'lesson'),
    [roadNodes],
  );

  const progressPercentage = useMemo(() => {
    if (lessonOnlyNodes.length === 0) return 0;
    const passedCount = lessonOnlyNodes.filter((n) => n.lesson.status === 'passed').length;
    return Math.round((passedCount / lessonOnlyNodes.length) * 100);
  }, [lessonOnlyNodes]);

  const firstAvailableNode = useMemo(
    () =>
      lessonOnlyNodes.find(
        (node) => node.lesson.status !== 'locked' && node.lesson.status !== 'passed',
      ) ?? lessonOnlyNodes.find((node) => node.lesson.status !== 'locked'),
    [lessonOnlyNodes],
  );

  const selectedLessonId = requestedLessonId ?? firstAvailableNode?.lesson.id;
  const lessonQuery = useLessonQuery(isLessonRoute ? selectedLessonId : undefined);
  const attemptMutation = useLessonAttemptMutation(selectedLessonId);
  const [completion, setCompletion] = useState<AttemptResult | null>(null);

  const lesson = lessonQuery.data;
  const lessonNumber = useMemo(() => {
    const matched = lessonOnlyNodes.find((item) => item.lesson.id === selectedLessonId);
    return matched?.lessonNumber ?? 1;
  }, [lessonOnlyNodes, selectedLessonId]);

  const openLessonPage = (lessonId: number, mode: 'video' | 'game' = 'video') => {
    const modeSuffix = mode === 'game' ? '&mode=game' : '';
    navigate(`/courses/${slug}/learn/lesson?lesson=${lessonId}${modeSuffix}`);
  };

  const advanceAfterCompletion = (result: AttemptResult) => {
    setCompletion(result);
  };

  const backToRoadmap = () => {
    setCompletion(null);
    navigate(`/courses/${slug}/learn`);
  };

  const continueAfterCompletion = () => {
    const nextLessonId = completion?.next_lesson?.id;
    setCompletion(null);
    if (nextLessonId) {
      navigate(`/courses/${slug}/learn/lesson?lesson=${nextLessonId}`);
    } else {
      navigate(`/courses/${slug}/learn`);
    }
  };

  const submitAttempt = (payload: Parameters<typeof attemptMutation.mutate>[0]) => {
    attemptMutation.mutate(payload, { onSuccess: advanceAfterCompletion });
  };

  return (
    <I18nProvider>
      <div className="min-h-screen bg-[#f0f5fa] text-slate-800">
        <LandingNavbar />

        {isLessonRoute ? (
          <main
            id="main-content"
            className="mx-auto w-full max-w-[1400px] px-4 pb-4 pt-3 sm:px-6 lg:px-8"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <Link
                  to={`/courses/${slug}/learn`}
                  aria-label="Quay lại lộ trình"
                  className="flex size-9 items-center justify-center rounded-full border border-[#0cb5b2] bg-white text-[#087f7c] transition hover:bg-[#e9fbfa]"
                >
                  <Icon name="arrow_back" className="text-base" />
                </Link>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#0b8f8d]">
                    {pathQuery.data?.title ?? 'Khóa học'} ·{' '}
                    {requestedMode === 'game'
                      ? `GAME ÔN TẬP BÀI ${lessonNumber}`
                      : `BÀI HỌC ${lessonNumber}`}
                  </p>
                  <h1 className="text-lg font-extrabold text-[#19345d] sm:text-xl">
                    {lesson?.title ?? 'Đang tải bài học...'}
                  </h1>
                </div>
              </div>

              {lesson && (
                <span className="rounded-full bg-[#e9fbfa] px-3 py-1 text-xs font-bold text-[#087f7c]">
                  +{lesson.xp_reward} XP
                </span>
              )}
            </div>

            <section
              aria-label="Nội dung bài học"
              className="mx-auto w-full max-w-[1060px] rounded-3xl border border-[#0cb5b2]/20 bg-white p-4 shadow-[0_18px_50px_-38px_rgba(7,86,201,.45)] sm:p-5"
            >
              {lessonQuery.isLoading ? (
                <div className="flex h-72 items-center justify-center text-sm text-slate-400">
                  Đang tải nội dung bài học...
                </div>
              ) : lessonQuery.error || !lesson ? (
                <div className="flex h-72 flex-col items-center justify-center gap-3 text-center text-sm text-slate-500">
                  <p>Bài học chưa được mở khóa hoặc không tồn tại.</p>
                  <Link
                    to={`/courses/${slug}/learn`}
                    className="rounded-xl bg-[#0cb5b2] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0aa39f]"
                  >
                    Quay lại lộ trình
                  </Link>
                </div>
              ) : (
                <>
                  {lesson.type === 'video' && (
                    <VideoContent
                      content={lesson.content}
                      title={lesson.title}
                      initialMode={requestedMode}
                      isAlreadyPassed={lesson.status === 'passed'}
                      onComplete={() => submitAttempt({ completed: true })}
                      onBackToRoadmap={backToRoadmap}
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
                      onSubmit={(answers) => submitAttempt({ answers })}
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
                </>
              )}
            </section>
          </main>
        ) : (
          <main
            id="main-content"
            className="mx-auto w-full max-w-[1480px] px-4 pb-12 pt-6 sm:px-6 lg:px-8"
          >
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Link
                  to="/courses"
                  aria-label="Quay lại các khóa học"
                  className="flex size-10 items-center justify-center rounded-full border border-[#0cb5b2] bg-white text-[#087f7c] transition hover:bg-[#e9fbfa]"
                >
                  <Icon name="arrow_back" className="text-lg" />
                </Link>
                <div>
                  <h1 className="text-xl font-extrabold text-[#19345d] sm:text-2xl">
                    {pathQuery.data?.title ?? 'Khóa học'}
                  </h1>
                  <p className="text-xs text-slate-500">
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
                  <circle
                    cx="24"
                    cy="24"
                    r="19"
                    fill="none"
                    stroke="#dff5f3"
                    strokeWidth="4.5"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r="19"
                    fill="none"
                    stroke="#0cb5b2"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray={2 * Math.PI * 19}
                    strokeDashoffset={
                      2 * Math.PI * 19 * (1 - progressPercentage / 100)
                    }
                    className="transition-[stroke-dashoffset] duration-500 ease-out"
                  />
                </svg>
                <span className="absolute text-[11px] font-extrabold tabular-nums text-[#19345d]">
                  {progressPercentage}%
                </span>
              </div>
            </div>

            <HorizontalLessonRoadmap
              nodes={roadNodes}
              selectedLessonId={selectedLessonId}
              isLoading={pathQuery.isLoading}
              onSelectLesson={(lessonId, _sectionId, mode) =>
                openLessonPage(lessonId, mode)
              }
            />
          </main>
        )}

        {completion && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/35 p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="lesson-complete-title"
          >
            <div className="w-full max-w-md rounded-3xl border border-[#9de5dc] bg-white p-6 text-center shadow-2xl">
              <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-[#e9fbfa] text-[#0cb5b2]">
                <Icon name="celebration" className="text-3xl" />
              </div>
              <h2
                id="lesson-complete-title"
                className="mt-4 text-2xl font-extrabold text-[#19345d]"
              >
                Chúc mừng bạn!
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Bạn đã hoàn thành bài học và nhận được{' '}
                <strong className="text-[#087f7c]">+{completion.xp_earned} XP</strong>.
              </p>
              {(completion.xp_bonus ?? 0) > 0 && (
                <p className="mt-1 text-xs font-bold text-amber-600">
                  Combo trả lời đúng: +{completion.xp_bonus} XP
                </p>
              )}
              {(completion.milestone_bonus ?? 0) > 0 && (
                <p className="mt-1 text-xs font-bold text-emerald-600">
                  Hoàn thành chặng: +{completion.milestone_bonus} XP
                </p>
              )}
              {completion.next_lesson?.title && (
                <p className="mt-2 text-sm font-semibold text-[#19345d]">
                  Bài tiếp theo: {completion.next_lesson.title}
                </p>
              )}
              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={backToRoadmap}
                  className="rounded-xl bg-[#0cb5b2] px-5 py-2.5 text-sm font-extrabold text-white shadow-md transition hover:bg-[#0aa39f] cursor-pointer"
                >
                  Quay lại lộ trình
                </button>
                {completion.next_lesson?.id && (
                  <button
                    type="button"
                    onClick={continueAfterCompletion}
                    className="rounded-xl border border-[#0cb5b2]/35 bg-white px-4 py-2.5 text-sm font-bold text-[#087f7c] transition hover:bg-[#e9fbfa] cursor-pointer"
                  >
                    Học tiếp bài mới
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </I18nProvider>
  );
};
