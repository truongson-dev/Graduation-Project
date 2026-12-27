import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  FileText,
  Gamepad2,
  Headphones,
  Lock,
  Play,
  Trophy,
  Video,
  PenLine,
} from 'lucide-react';
import type { LessonSummary, LessonType, SectionSummary } from '../types';

export type RoadLessonNode = {
  key: string;
  kind: 'lesson' | 'video-game';
  lesson: LessonSummary;
  section: SectionSummary;
  lessonNumber: number;
};

type NodePoint = {
  x: number;
  y: number;
  isTop: boolean;
};

const ROAD_HEIGHT = 436;
const STEP_X = 248;
const PAD_X = 165;
const TOP_Y = 152;
const BOTTOM_Y = 268;

function getLessonTypeLabel(type: LessonType): string {
  switch (type) {
    case 'video':
      return 'Video';
    case 'quiz':
      return 'Game ôn tập';
    case 'writing':
      return 'Thực hành';
    case 'theory':
      return 'Lý thuyết';
    case 'postcard':
      return 'Audio';
    case 'document':
      return 'Tài liệu';
    default:
      return 'Bài học';
  }
}

function LessonTypeIcon({ type, className }: { type: LessonType; className?: string }) {
  if (type === 'document') return <FileText className={className} />;
  if (type === 'postcard') return <Headphones className={className} />;
  if (type === 'theory') return <BookOpen className={className} />;
  if (type === 'writing') return <PenLine className={className} />;
  if (type === 'quiz') return <Gamepad2 className={className} />;
  return <Video className={className} />;
}

function buildWindingRoadPath(points: NodePoint[], totalWidth?: number): string {
  if (points.length === 0) return '';

  const first = points[0];
  const entryY = 224;
  const entryCtrl1X = Math.max(20, first.x * 0.35);
  const entryCtrl2X = Math.max(40, first.x * 0.65);

  const segments: string[] = [
    `M -36 ${entryY}`,
    `C ${entryCtrl1X} ${entryY}, ${entryCtrl2X} ${first.y}, ${first.x} ${first.y}`,
  ];

  for (let i = 0; i < points.length - 1; i += 1) {
    const curr = points[i];
    const next = points[i + 1];
    const midX = (curr.x + next.x) / 2;
    segments.push(`C ${midX} ${curr.y}, ${midX} ${next.y}, ${next.x} ${next.y}`);
  }

  if (totalWidth !== undefined) {
    const last = points[points.length - 1];
    const exitX = totalWidth + 36;
    const exitY = last.isTop ? 198 : 218;
    const exitMidX = (last.x + exitX) / 2;
    segments.push(`C ${exitMidX} ${last.y}, ${exitMidX} ${exitY}, ${exitX} ${exitY}`);
  }

  return segments.join(' ');
}

export function HorizontalLessonRoadmap({
  nodes,
  selectedLessonId,
  isLoading = false,
  onSelectLesson,
}: {
  nodes: RoadLessonNode[];
  selectedLessonId?: number;
  isLoading?: boolean;
  onSelectLesson: (lessonId: number, mode: 'video' | 'exercise') => void;
}) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const nodeButtonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const dragStartRef = useRef<{ x: number; scrollLeft: number } | null>(null);
  const didDragRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  const totalWidth = useMemo(() => {
    if (nodes.length === 0) return 900;
    return Math.max(920, PAD_X * 2 + (nodes.length - 1) * STEP_X);
  }, [nodes.length]);

  const points: NodePoint[] = useMemo(
    () =>
      nodes.map((_, index) => ({
        x: PAD_X + index * STEP_X,
        y: index % 2 === 0 ? BOTTOM_Y : TOP_Y,
        isTop: index % 2 === 1,
      })),
    [nodes],
  );

  const roadPath = useMemo(() => buildWindingRoadPath(points, totalWidth), [points, totalWidth]);

  const lessonOnlyNodes = useMemo(() => nodes.filter((n) => n.kind === 'lesson'), [nodes]);

  const completedRoadPath = useMemo(() => {
    if (
      lessonOnlyNodes.length > 0 &&
      lessonOnlyNodes.every(({ lesson }) => lesson.status === 'passed')
    ) {
      return roadPath;
    }

    let lastCompletedIndex = -1;
    for (let index = 0; index < nodes.length; index += 1) {
      const node = nodes[index];
      if (node.kind !== 'lesson') continue;
      if (node.lesson.status !== 'passed') break;
      lastCompletedIndex = index;
    }

    return lastCompletedIndex < 0
      ? ''
      : buildWindingRoadPath(points.slice(0, lastCompletedIndex + 1));
  }, [nodes, points, lessonOnlyNodes, roadPath]);

  const scrollToNodeKey = useCallback((nodeKey: string) => {
    const target = nodeButtonRefs.current[nodeKey];
    const container = scrollContainerRef.current;
    if (!target || !container) return;

    const targetLeft = target.offsetLeft - container.clientWidth / 2 + target.offsetWidth / 2;
    container.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: 'smooth',
    });
  }, []);

  useEffect(() => {
    if (!selectedLessonId) return;
    const timer = window.setTimeout(() => scrollToNodeKey(`lesson-${selectedLessonId}`), 120);
    return () => window.clearTimeout(timer);
  }, [selectedLessonId, scrollToNodeKey]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const container = scrollContainerRef.current;
    if (!container || e.pointerType !== 'mouse' || e.button !== 0) return;
    dragStartRef.current = { x: e.clientX, scrollLeft: container.scrollLeft };
    didDragRef.current = false;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !dragStartRef.current || !scrollContainerRef.current) return;
    const deltaX = e.clientX - dragStartRef.current.x;
    if (Math.abs(deltaX) > 6) {
      if (!didDragRef.current) {
        didDragRef.current = true;
        setIsDragging(true);
        if (!e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.setPointerCapture(e.pointerId);
        }
      }
      scrollContainerRef.current.scrollLeft = dragStartRef.current.scrollLeft - deltaX;
    }
  };

  const endDrag = () => {
    dragStartRef.current = null;
    setIsDragging(false);
  };

  if (isLoading) {
    return (
      <div className="flex h-[320px] items-center justify-center rounded-3xl border border-[#0cb5b2]/20 bg-white text-sm font-medium text-slate-500 shadow-xs">
        Đang tải lộ trình bài học...
      </div>
    );
  }

  if (nodes.length === 0) {
    return (
      <div className="flex h-[240px] flex-col items-center justify-center rounded-3xl border border-dashed border-[#0cb5b2]/30 bg-white px-6 text-center shadow-xs">
        <Video className="size-8 text-[#0cb5b2]" />
        <p className="mt-3 text-sm font-bold text-[#19345d]">Khóa học chưa có bài học nào</p>
        <p className="mt-1 max-w-md text-xs text-slate-500">
          Các bài học sẽ xuất hiện trên lộ trình khi nội dung được xuất bản.
        </p>
      </div>
    );
  }

  const lastLessonNumber = lessonOnlyNodes[lessonOnlyNodes.length - 1]?.lessonNumber ?? 1;

  return (
    <section
      aria-label="Lộ trình bài học theo chiều ngang"
      className="overflow-hidden rounded-3xl border border-[#0cb5b2]/20 bg-white shadow-[0_18px_50px_-38px_rgba(12,181,178,0.65)]"
    >
      {/* Scrollable Seamless Horizontal Winding Road (no visible bottom scrollbar) */}
      <div
        ref={scrollContainerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onPointerLeave={endDrag}
        onLostPointerCapture={endDrag}
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(12, 181, 178, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(12, 181, 178, 0.06) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
        className={`relative w-full overflow-x-auto overscroll-x-contain bg-[#f7fbfb] select-none [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div className="relative" style={{ width: `${totalWidth}px`, height: `${ROAD_HEIGHT}px` }}>
          {/* Single Continuous C1-Smooth SVG Road */}
          <svg
            width={totalWidth}
            height={ROAD_HEIGHT}
            viewBox={`0 0 ${totalWidth} ${ROAD_HEIGHT}`}
            fill="none"
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
          >
            <defs>
              <linearGradient
                id="softskill-road-grad"
                gradientUnits="userSpaceOnUse"
                x1={0}
                y1={0}
                x2={totalWidth}
                y2={0}
              >
                <stop offset="0%" stopColor="#0048bc" />
                <stop offset="35%" stopColor="#0cb5b2" />
                <stop offset="70%" stopColor="#0aa39f" />
                <stop offset="100%" stopColor="#0048bc" />
              </linearGradient>
            </defs>

            <path
              d={roadPath}
              stroke="#64748b"
              strokeOpacity={0.14}
              strokeWidth={46}
              strokeLinecap="round"
              strokeLinejoin="round"
              transform="translate(0, 7)"
            />

            <path
              d={roadPath}
              stroke="#ffffff"
              strokeWidth={50}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            <path
              data-testid="road-unfinished"
              d={roadPath}
              stroke="#cbd5e1"
              strokeWidth={40}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {completedRoadPath && (
              <path
                data-testid="road-completed"
                d={completedRoadPath}
                stroke="url(#softskill-road-grad)"
                strokeWidth={40}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            <path
              d={roadPath}
              stroke="#ffffff"
              strokeOpacity={0.82}
              strokeWidth={2.5}
              strokeDasharray="11 11"
              strokeLinecap="round"
            />
          </svg>

          {/* Dynamic Lesson & Post-Video Game Nodes */}
          {nodes.map((node, index) => {
            const point = points[index];
            const { lesson, section, kind, lessonNumber } = node;
            const isVideoGameNode = kind === 'video-game';
            const isPassed = lesson.status === 'passed';
            const questionCount = lesson.review_game_count ?? 0;
            const hasExercise = (lesson.exercise_enabled ?? questionCount > 0) && questionCount > 0;
            const lessonLocked = lesson.status === 'locked';
            const isLocked = lessonLocked || (isVideoGameNode && (!isPassed || !hasExercise));
            const isSelected = !isVideoGameNode && lesson.id === selectedLessonId;
            const isGameNode = isVideoGameNode || lesson.type === 'quiz';
            const isSummaryLesson =
              !isVideoGameNode &&
              ((lessonOnlyNodes.length > 1 && lessonNumber === lastLessonNumber) ||
                /tổng kết/i.test(lesson.title) ||
                /tổng kết/i.test(section.title));

            const targetMode: 'video' | 'exercise' = isVideoGameNode ? 'exercise' : 'video';

            const pillColor = isSelected
              ? 'bg-[#0048bc] text-white'
              : isSummaryLesson && !isLocked
                ? 'bg-amber-500 text-white'
                : isGameNode && !isLocked
                  ? 'bg-[#0048bc] text-white'
                  : isLocked
                    ? 'bg-slate-400 text-white'
                    : 'bg-[#0cb5b2] text-white';

            const nodeBadge = isSummaryLesson ? (
              <Trophy
                data-testid="summary-trophy-icon"
                className={`size-5 ${isLocked ? 'text-slate-500' : 'text-amber-300'}`}
              />
            ) : isLocked ? (
              <Lock className="size-4" />
            ) : isGameNode ? (
              <Gamepad2 className="size-5" />
            ) : isPassed && !isSelected ? (
              <Check className="size-5 stroke-[2.75]" />
            ) : (
              <Play className="size-4 fill-current translate-x-0.5" />
            );

            const nodeAriaLabel = isVideoGameNode
              ? `Game ôn tập Bài ${lessonNumber}: ${lesson.title}`
              : `Bài ${lessonNumber}: ${lesson.title}`;

            const cardTitle = isVideoGameNode ? `Ôn tập kiến thức: ${lesson.title}` : lesson.title;

            return (
              <div key={node.key}>
                <span
                  aria-hidden="true"
                  style={{
                    left: `${point.x}px`,
                    top: point.isTop ? `${point.y - 34}px` : `${point.y + 22}px`,
                  }}
                  className={`pointer-events-none absolute h-3 w-0.5 -translate-x-1/2 ${
                    isSelected || (isGameNode && !isLocked)
                      ? 'bg-[#0048bc]'
                      : isLocked
                        ? 'bg-slate-300'
                        : 'bg-[#0cb5b2]/70'
                  }`}
                />

                <button
                  ref={(el) => {
                    nodeButtonRefs.current[node.key] = el;
                  }}
                  type="button"
                  disabled={isLocked}
                  aria-label={nodeAriaLabel}
                  onClick={(event) => {
                    if ((event.detail === 0 || !didDragRef.current) && !isLocked) {
                      onSelectLesson(lesson.id, targetMode);
                    }
                  }}
                  style={{ left: `${point.x}px`, top: `${point.y}px` }}
                  className={`absolute z-20 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-[3.5px] border-white shadow-lg transition-all duration-200 ${
                    isLocked
                      ? 'cursor-not-allowed bg-slate-200 text-slate-500 ring-2 ring-slate-200/70'
                      : isSelected || (isGameNode && !isLocked)
                        ? 'cursor-pointer bg-[#0048bc] text-white ring-4 ring-[#0cb5b2]/40 hover:scale-105'
                        : isPassed
                          ? 'cursor-pointer bg-[#0cb5b2] text-white ring-4 ring-[#9de5dc]/75 hover:scale-105'
                          : 'cursor-pointer bg-[#0cb5b2] text-white ring-4 ring-[#0cb5b2]/30 hover:scale-105'
                  }`}
                >
                  {nodeBadge}
                </button>

                <button
                  type="button"
                  disabled={isLocked}
                  tabIndex={-1}
                  onClick={(event) => {
                    if ((event.detail === 0 || !didDragRef.current) && !isLocked) {
                      onSelectLesson(lesson.id, targetMode);
                    }
                  }}
                  style={{
                    left: `${point.x}px`,
                    top: point.isTop ? '24px' : `${point.y + 46}px`,
                  }}
                  className={`group absolute z-10 w-[216px] -translate-x-1/2 rounded-2xl border bg-white px-3.5 py-2.5 text-left shadow-[0_12px_28px_-14px_rgba(12,181,178,0.35)] transition-all duration-200 ${
                    isLocked
                      ? 'cursor-not-allowed border-slate-200 opacity-75'
                      : isSelected
                        ? 'cursor-pointer border-[#0048bc] ring-2 ring-[#0048bc]/20'
                        : isGameNode
                          ? 'cursor-pointer border-[#0048bc]/30 hover:-translate-y-0.5 hover:border-[#0048bc]'
                          : 'cursor-pointer border-[#0cb5b2]/25 hover:-translate-y-0.5 hover:border-[#0cb5b2]'
                  }`}
                >
                  <div className="-mt-4 mb-1.5 flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-[10px] font-extrabold tracking-wider uppercase shadow-xs ${pillColor}`}
                    >
                      {isSummaryLesson ? (
                        <Trophy className="size-3" />
                      ) : isGameNode ? (
                        <Gamepad2 className="size-3" />
                      ) : (
                        <LessonTypeIcon type={lesson.type} className="size-3" />
                      )}
                      {isVideoGameNode
                        ? `GAME ${lessonNumber}`
                        : isGameNode
                          ? 'GAME'
                          : `BÀI ${lessonNumber}`}
                    </span>
                    <span className="rounded-full bg-[#f0f5fa] px-2 py-0.5 text-[10px] font-bold text-[#19345d]">
                      {isVideoGameNode ? `${questionCount} thử thách` : `+${lesson.xp_reward} XP`}
                    </span>
                  </div>

                  <p className="line-clamp-2 min-h-[32px] text-xs font-bold leading-snug text-[#19345d]">
                    {cardTitle}
                  </p>

                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] font-semibold">
                    <span className="truncate text-slate-500">{section.title}</span>
                    <span
                      className={`shrink-0 ${
                        isLocked
                          ? 'text-slate-400'
                          : isVideoGameNode
                            ? 'text-[#0048bc]'
                            : isPassed
                              ? 'text-[#0aa39f]'
                              : 'text-[#0048bc]'
                      }`}
                    >
                      {lessonLocked
                        ? 'Đã khóa'
                        : isVideoGameNode && !hasExercise
                          ? 'Chưa có bài ôn tập'
                          : isVideoGameNode && !isPassed
                            ? 'Học video trước'
                            : isVideoGameNode
                              ? 'Ôn tập thêm'
                              : isPassed
                                ? 'Hoàn thành'
                                : getLessonTypeLabel(lesson.type)}
                    </span>
                  </div>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
