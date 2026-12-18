import type React from 'react';
import { useMemo, useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/core/utils/cn';
import { useStreakQuery } from '../api/useGamification';
import type { DailyStreakDay } from '../types';

const DAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;

interface StreakMetricPopoverProps {
  currentStreak: number;
  longestStreak?: number;
  triggerLabel?: string;
  triggerClassName?: string;
  children: React.ReactNode;
  align?: 'start' | 'center' | 'end';
  side?: 'top' | 'bottom' | 'left' | 'right';
}

function getTodayWeekdayIndex(): number {
  const jsDay = new Date().getDay();
  return (jsDay + 6) % 7;
}

function buildFallbackWeek(currentStreak: number): DailyStreakDay[] {
  const todayIdx = getTodayWeekdayIndex();
  const activeDaysInWeek = currentStreak > 0 ? Math.min(currentStreak, todayIdx + 1) : 0;
  const firstActiveIdx = activeDaysInWeek > 0 ? Math.max(0, todayIdx - activeDaysInWeek + 1) : -1;

  return DAY_LABELS.map((day, index) => ({
    day,
    date: '',
    completed: firstActiveIdx !== -1 && index >= firstActiveIdx && index <= todayIdx,
    xp: 0,
  }));
}

function getEncouragementMessage(currentStreak: number, longestStreak: number): string {
  if (currentStreak <= 0) {
    return 'Hoàn thành 1 bài học hôm nay để thắp lửa chuỗi streak đầu tiên của bạn!';
  }
  if (longestStreak > currentStreak) {
    const remaining = longestStreak - currentStreak;
    return `Chỉ ${remaining} ngày nữa thôi bạn sẽ đạt kỷ lục streak dài nhất của chính bạn!`;
  }
  if (currentStreak === 1 && longestStreak <= 1) {
    return 'Khởi đầu tuyệt vời! Hãy duy trì mỗi ngày để lập kỷ lục streak mới.';
  }
  return `Bạn đang giữ kỷ lục streak dài nhất (${longestStreak} ngày)! Tiếp tục phát huy nhé!`;
}

function HeroStreakFlame({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 64 72"
      className="size-14 shrink-0 drop-shadow-[0_6px_14px_rgba(249,115,22,0.22)] sm:size-16"
      aria-hidden="true"
    >
      <path
        d="M35.6 5.4c1.3-1.6 3.9-.8 4.1 1.3.7 7.6 4.4 12.2 9.1 17.5C54 30.1 58 36.2 58 44.5 58 58.6 46.8 68 32 68S6 58.6 6 44.5c0-7.7 3.6-14.2 8.7-19.6 1.2-1.3 3.4-.6 3.6 1.2.4 3.8 1.9 6.6 4.2 8.2.5-8.9 4.7-18.8 13.1-28.9Z"
        fill={active ? '#ff9600' : '#cbd5e1'}
        stroke={active ? '#fed7aa' : '#e2e8f0'}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <path
        d="M32.4 36.5c1-1.3 3-.7 3.2.9.6 4.3 2.5 7 4.7 9.6 2 2.4 3.7 4.9 3.7 8.2 0 5.9-5 10.3-12 10.3s-12-4.4-12-10.3c0-3.7 1.8-6.6 4.2-9 1-1 2.7-.4 2.9 1 .3 1.9 1.1 3.3 2.3 4.2.3-4.6 1-10.2 3-14.9Z"
        fill={active ? '#ffd900' : '#94a3b8'}
      />
    </svg>
  );
}

function MilestoneFlame({ active }: { active: boolean }) {
  return (
    <svg viewBox="0 0 28 32" className="relative z-10 size-7 shrink-0" aria-hidden="true">
      <path
        d="M15.6 2.1c.6-.7 1.8-.4 1.9.6.3 3.5 2 5.6 4.2 8 2.4 2.7 4.3 5.5 4.3 9.3C26 26.5 20.8 31 14 31S2 26.5 2 20c0-3.5 1.6-6.5 4-9 .6-.6 1.6-.3 1.7.5.2 1.7.9 3 1.9 3.8.2-4.1 2.2-8.6 6-13.2Z"
        fill={active ? '#ff9600' : '#cbd5e1'}
      />
      {active && (
        <path
          d="M14.2 16.5c.4-.6 1.4-.3 1.5.4.3 2 1.1 3.2 2.1 4.4.9 1.1 1.7 2.2 1.7 3.7 0 2.7-2.3 4.7-5.5 4.7s-5.5-2-5.5-4.7c0-1.7.8-3 1.9-4.1.4-.4 1.2-.2 1.3.4.1.9.5 1.5 1 1.9.2-2.1.5-4.6 1.5-6.7Z"
          fill="#ffd900"
        />
      )}
    </svg>
  );
}

function SparkleStar() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="relative z-10 size-5 text-white drop-shadow-[0_0_8px_rgba(255,244,190,0.95)]"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 2.2c.5 4.6 5.2 9.3 9.8 9.8-4.6.5-9.3 5.2-9.8 9.8-.5-4.6-5.2-9.3-9.8-9.8 4.6-.5 9.3-5.2 9.8-9.8Z" />
    </svg>
  );
}

export interface StreakCardBodyProps {
  currentStreak: number;
  longestStreak?: number;
  weekDays: DailyStreakDay[];
  todayIndex?: number;
}

export function StreakCardBody({
  currentStreak,
  longestStreak = 0,
  weekDays,
  todayIndex = getTodayWeekdayIndex(),
}: StreakCardBodyProps) {
  const displayLongest = Math.max(longestStreak, currentStreak);
  const isActive = currentStreak > 0;
  const encouragement = getEncouragementMessage(currentStreak, displayLongest);

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg font-extrabold tracking-tight text-slate-900 tabular-nums sm:text-xl">
            {currentStreak} ngày streak
          </h3>
          <p className="mt-1.5 text-pretty text-[13px] leading-snug font-medium text-slate-600">
            {encouragement}
          </p>
        </div>
        <HeroStreakFlame active={isActive} />
      </div>

      {/* 7-day light-theme tracker pill (T2 -> CN) */}
      <div
        className={cn(
          'mt-4 rounded-2xl border px-3 py-3',
          isActive
            ? 'border-orange-100 bg-orange-50/70'
            : 'border-slate-200/80 bg-slate-50',
        )}
        aria-label="Tiến độ chuỗi học trong tuần"
      >
        <div className="grid grid-cols-7 items-center gap-0">
          {weekDays.map((dayItem, index) => {
            const isToday = index === todayIndex;
            return (
              <span
                key={dayItem.day}
                className={cn(
                  'text-center text-xs font-extrabold tracking-wide',
                  dayItem.completed
                    ? 'text-[#ea580c]'
                    : isToday
                      ? 'text-slate-900'
                      : 'text-slate-400',
                )}
              >
                {dayItem.day}
              </span>
            );
          })}
        </div>

        <div className="relative mt-2.5 grid h-8 grid-cols-7 items-center">
          {/* Base continuous rounded bar from T2 center to CN */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-1 start-[7%] end-[7%] rounded-full bg-slate-200/90"
          />

          {weekDays.map((dayItem, index) => {
            const prevCompleted = index > 0 && weekDays[index - 1]?.completed;
            const nextCompleted = index < weekDays.length - 1 && weekDays[index + 1]?.completed;
            const isSunday = index === weekDays.length - 1;

            return (
              <div
                key={dayItem.day}
                title={`${dayItem.day}: ${dayItem.completed ? 'Đã hoàn thành' : 'Chưa hoàn thành'}`}
                className="relative flex h-8 items-center justify-center"
              >
                {dayItem.completed && prevCompleted && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-1 start-0 w-1/2 bg-[#ff9600]"
                  />
                )}
                {dayItem.completed && nextCompleted && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-1 end-0 w-1/2 bg-[#ff9600]"
                  />
                )}

                {isSunday ? (
                  <div className="relative flex items-center justify-center">
                    {dayItem.completed && (
                      <span
                        aria-hidden="true"
                        className="absolute size-7 rounded-full bg-amber-300/50 blur-[5px]"
                      />
                    )}
                    <MilestoneFlame active={dayItem.completed} />
                  </div>
                ) : dayItem.completed ? (
                  <div className="relative flex size-6 items-center justify-center">
                    <span
                      aria-hidden="true"
                      className="absolute -inset-1 rounded-full bg-amber-400/35 blur-[5px]"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-0 rounded-full bg-[#ff9600] shadow-xs"
                    />
                    <SparkleStar />
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}

export function StreakMetricPopover({
  currentStreak,
  longestStreak = 0,
  triggerLabel,
  triggerClassName,
  children,
  align = 'start',
  side = 'bottom',
}: StreakMetricPopoverProps) {
  const [open, setOpen] = useState(false);
  const { data: streakData } = useStreakQuery(open);

  const displayStreak = streakData?.current_streak ?? currentStreak;
  const displayLongest = Math.max(
    streakData?.longest_streak ?? longestStreak,
    displayStreak,
  );
  const weekDays = useMemo(() => {
    if (streakData?.this_week && streakData.this_week.length === 7) {
      return streakData.this_week;
    }
    return buildFallbackWeek(displayStreak);
  }, [streakData?.this_week, displayStreak]);

  const todayIdx = getTodayWeekdayIndex();
  const isActive = displayStreak > 0;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        type="button"
        openOnHover
        delay={100}
        closeDelay={160}
        aria-label={triggerLabel ?? `Chuỗi ${displayStreak} ngày`}
        className={cn('cursor-pointer touch-manipulation', triggerClassName)}
      >
        {children}
      </PopoverTrigger>

      <PopoverContent
        align={align}
        side={side}
        sideOffset={8}
        collisionPadding={12}
        className={cn(
          'w-[min(calc(100vw-2rem),340px)] overflow-hidden rounded-[22px] border p-4 shadow-[0_20px_44px_-14px_rgba(15,23,42,0.18)]',
          isActive
            ? 'border-orange-200 bg-[linear-gradient(165deg,#fff7ed_0%,#ffffff_55%)] text-slate-800'
            : 'border-slate-200 bg-white text-slate-800',
        )}
      >
        <StreakCardBody
          currentStreak={displayStreak}
          longestStreak={displayLongest}
          weekDays={weekDays}
          todayIndex={todayIdx}
        />
      </PopoverContent>
    </Popover>
  );
}
