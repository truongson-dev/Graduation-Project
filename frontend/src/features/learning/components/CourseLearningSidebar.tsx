import { useState } from 'react';
import { Link } from 'react-router';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  FileText,
  Headphones,
  Lock,
  PenLine,
  Video,
} from 'lucide-react';
import { cn } from '@/core/utils/cn';
import type { LessonSummary, LessonType, SectionSummary } from '../types';

export type CourseOutlineLesson = LessonSummary & { lessonNumber: number };
export type CourseOutlineSection = Omit<SectionSummary, 'lessons'> & {
  lessons: CourseOutlineLesson[];
};

const LESSON_TYPE_LABEL: Record<LessonType, string> = {
  video: 'Video',
  theory: 'Lý thuyết',
  quiz: 'Trắc nghiệm',
  writing: 'Thực hành viết',
  postcard: 'Audio',
  document: 'Tài liệu',
};

function LessonTypeIcon({ type, className }: { type: LessonType; className?: string }) {
  if (type === 'document') return <FileText className={className} />;
  if (type === 'postcard') return <Headphones className={className} />;
  if (type === 'theory') return <BookOpen className={className} />;
  if (type === 'writing') return <PenLine className={className} />;
  if (type === 'quiz') return <ClipboardList className={className} />;
  return <Video className={className} />;
}

export interface CourseLearningSidebarProps {
  courseSlug: string;
  sections: CourseOutlineSection[];
  selectedLessonId?: number;
  activeMode?: 'video' | 'exercise';
  completedLessons: number;
  totalLessons: number;
  progressPercentage: number;
  onSelectLesson: (lessonId: number, mode?: 'video' | 'exercise') => void;
}

export function CourseLearningSidebar({
  courseSlug,
  sections,
  selectedLessonId,
  activeMode = 'video',
  completedLessons,
  totalLessons,
  progressPercentage,
  onSelectLesson,
}: CourseLearningSidebarProps) {
  const [collapsedSections, setCollapsedSections] = useState<Record<number, boolean>>({});

  const toggleSection = (sectionId: number) => {
    setCollapsedSections((prev) => ({ ...prev, [sectionId]: !prev[sectionId] }));
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <div className="border-b border-slate-200 px-4 py-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
            Nội dung khóa học
          </p>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 tabular-nums">
            {completedLessons}/{totalLessons} bài
          </span>
        </div>

        <div className="mt-3 flex items-center gap-2.5">
          <div
            role="progressbar"
            aria-label="Tiến độ khóa học trong danh sách bài học"
            aria-valuenow={progressPercentage}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100"
          >
            <div
              className="h-full rounded-full bg-[#1447e6] transition-[width] duration-500 ease-out"
              style={{ width: `${progressPercentage}%` }}
            />
          </div>
          <span className="shrink-0 text-[11px] font-bold text-slate-500 tabular-nums">
            {progressPercentage}%
          </span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-3">
        {sections.map((section, sectionIndex) => {
          const isCollapsed = Boolean(collapsedSections[section.id]);
          const sectionPanelId = `course-section-panel-${section.id}`;

          return (
            <div key={section.id} className="mb-2">
              <button
                type="button"
                onClick={() => toggleSection(section.id)}
                aria-expanded={!isCollapsed}
                aria-controls={sectionPanelId}
                aria-label={`Chương ${sectionIndex + 1}: ${section.title}`}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors hover:bg-slate-50"
              >
                <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[11px] font-bold text-slate-500">
                  {sectionIndex + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-slate-800">
                    {section.title}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-slate-400">
                    {section.lessons.length} bài học
                  </span>
                </span>
                <ChevronDown
                  className={cn(
                    'size-4 shrink-0 text-slate-400 transition-transform duration-200',
                    isCollapsed && '-rotate-90',
                  )}
                  aria-hidden="true"
                />
              </button>

              {!isCollapsed && (
                <ul id={sectionPanelId} className="mt-1 space-y-0.5 pl-1">
                  {section.lessons.map((lesson) => {
                    const isLocked = lesson.status === 'locked';
                    const isPassed = lesson.status === 'passed';
                    const isSelectedLesson =
                      selectedLessonId === lesson.id && activeMode !== 'exercise';
                    const isExerciseActive =
                      selectedLessonId === lesson.id && activeMode === 'exercise' && isPassed;
                    const hasExercise =
                      Boolean(lesson.exercise_enabled) || (lesson.review_game_count ?? 0) > 0;

                    return (
                      <li key={lesson.id}>
                        <button
                          type="button"
                          disabled={isLocked}
                          onClick={() => onSelectLesson(lesson.id)}
                          aria-label={`Bài ${lesson.lessonNumber}: ${lesson.title}`}
                          aria-current={isSelectedLesson ? 'page' : undefined}
                          className={cn(
                            'group flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors',
                            isLocked
                              ? 'cursor-not-allowed opacity-55'
                              : 'cursor-pointer hover:bg-slate-50',
                            isSelectedLesson && 'bg-[#eef2fe] hover:bg-[#eef2fe]',
                          )}
                        >
                          <span
                            className={cn(
                              'mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg border',
                              isPassed
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-600'
                                : isSelectedLesson
                                  ? 'border-[#1447e6]/20 bg-white text-[#1447e6]'
                                  : 'border-slate-200 bg-white text-slate-500',
                            )}
                          >
                            {isLocked ? (
                              <Lock className="size-3.5" aria-hidden="true" />
                            ) : isPassed ? (
                              <CheckCircle2 className="size-3.5" aria-hidden="true" />
                            ) : (
                              <LessonTypeIcon type={lesson.type} className="size-3.5" />
                            )}
                          </span>

                          <span className="min-w-0 flex-1">
                            <span
                              className={cn(
                                'line-clamp-2 block text-xs font-semibold leading-snug',
                                isSelectedLesson ? 'text-[#0d34a8]' : 'text-slate-700',
                              )}
                            >
                              {lesson.title}
                            </span>
                            <span className="mt-0.5 flex items-center gap-1 text-[10px] font-medium text-slate-400">
                              <span>{LESSON_TYPE_LABEL[lesson.type]}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-amber-600">
                                +{lesson.xp_reward} XP
                              </span>
                            </span>
                          </span>
                        </button>

                        {hasExercise && !isLocked && (
                          <button
                            type="button"
                            disabled={!isPassed}
                            onClick={() => {
                              if (isPassed) {
                                onSelectLesson(lesson.id, 'exercise');
                              }
                            }}
                            aria-label={`Bài tập Bài ${lesson.lessonNumber}: ${lesson.title}`}
                            aria-current={isExerciseActive ? 'page' : undefined}
                            title={!isPassed ? 'Hoàn thành bài học trước khi làm bài tập' : undefined}
                            className={cn(
                              'ml-10 mt-1 inline-flex h-7 items-center gap-1.5 rounded-lg border px-2 text-[11px] font-semibold transition-colors',
                              isPassed ? 'cursor-pointer' : 'cursor-not-allowed opacity-55',
                              isExerciseActive
                                ? 'border-[#1447e6] bg-[#1447e6] text-white'
                                : isPassed
                                  ? 'border-slate-200 bg-white text-slate-500 hover:border-[#1447e6]/30 hover:bg-[#eef2fe] hover:text-[#0d34a8]'
                                  : 'border-slate-200 bg-white text-slate-400',
                            )}
                          >
                            {isPassed ? (
                              <ClipboardList className="size-3.5" aria-hidden="true" />
                            ) : (
                              <Lock className="size-3.5" aria-hidden="true" />
                            )}
                            Bài tập
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </div>

      <div className="border-t border-slate-200 p-3">
        <Link
          to={`/courses/${courseSlug}`}
          className="flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
        >
          Quay lại khóa học
        </Link>
      </div>
    </div>
  );
}
