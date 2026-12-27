import { useState } from 'react';
import { CheckCircle2, ChevronLeft, ChevronRight, Flame, RefreshCw } from 'lucide-react';
import { useMonthlyStreakQuery } from '../../api/useGamification';

const weekdays = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

function moveMonth(month: string, offset: number) {
  const [year, number] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, number - 1 + offset, 1));
  return date.toISOString().slice(0, 7);
}

function MissedDayBadge({ day }: { day: number }) {
  return (
    <span className="relative grid h-8 w-7 shrink-0 place-items-center sm:h-9 sm:w-8">
      <svg aria-hidden="true" viewBox="0 0 40 44" className="absolute inset-0 size-full">
        <path
          d="M20 1C9.3 1 2 8.7 2 19c0 7.9 4.4 13.2 9.6 21.5 1 1.6 2.6 1.6 3.7-.2l2.8-4.7H24l3.3 3.8c1.2 1.4 2.8.8 3.5-1 4.1-7.6 7.2-12.2 7.2-19.4C38 8.7 30.7 1 20 1Z"
          fill="#63cdf2"
        />
        <circle cx="20" cy="18.5" r="13.8" fill="#43b5e7" />
        <path d="M30 9a13.8 13.8 0 0 1-18.1 20.7c7.5-2.2 13.7-9.6 18.1-20.7Z" fill="#15a4df" />
        <path
          d="M7.1 21.5a13.5 13.5 0 0 1 19-14.6"
          fill="none"
          stroke="#9de0f9"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path
          d="M30.7 26.4a13 13 0 0 1-15.9 5"
          fill="none"
          stroke="#258ec8"
          strokeOpacity=".24"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </svg>
      <span className="relative -translate-y-[2px] text-xs font-bold leading-none text-white sm:text-sm">
        {day}
      </span>
    </span>
  );
}

interface MonthlyStreakCalendarProps {
  today: string;
  currentStreak: number;
  longestStreak: number;
}

export function MonthlyStreakCalendar({
  today,
  currentStreak,
  longestStreak,
}: MonthlyStreakCalendarProps) {
  const currentMonth = today.slice(0, 7);
  const [month, setMonth] = useState(currentMonth);
  const { data, isPending, isError, refetch } = useMonthlyStreakQuery(month);

  const [year, monthNumber] = month.split('-').map(Number);
  const firstWeekday = (new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  const entries = new Map(data?.days.map((day) => [day.date, day]));
  const canMoveForward = month < currentMonth;

  return (
    <section
      aria-label="Chuỗi học tập"
      className="flex h-full flex-col rounded-[20px] border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-display text-base font-bold text-[#273b3d] sm:text-lg">
          Tháng {monthNumber} năm {year}
        </h2>
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            aria-label="Tháng trước"
            className="grid size-9 cursor-pointer place-items-center rounded-lg text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-brand-600"
            onClick={() => setMonth((value) => moveMonth(value, -1))}
          >
            <ChevronLeft className="size-5" strokeWidth={1.8} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Tháng sau"
            disabled={!canMoveForward}
            className="grid size-9 cursor-pointer place-items-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent focus-visible:outline-2 focus-visible:outline-brand-600"
            onClick={() => setMonth((value) => moveMonth(value, 1))}
          >
            <ChevronRight className="size-5" strokeWidth={1.8} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="mb-3 grid grid-cols-2 gap-2">
        <div className="flex min-w-0 items-center gap-2 rounded-xl border border-orange-100 bg-orange-50/70 px-2.5 py-2.5 sm:px-3">
          <CheckCircle2
            className="size-5 shrink-0 text-[#d75f17]"
            strokeWidth={1.8}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-lg font-bold tabular-nums text-[#9a4215]">
              {data?.completed_days ?? '—'}
            </p>
            <p className="text-xs text-[#78513a]">Ngày học</p>
          </div>
        </div>
        <div className="flex min-w-0 items-center gap-2 rounded-xl border border-brand-100 bg-brand-50 px-2.5 py-2.5 sm:px-3">
          <Flame className="size-5 shrink-0 text-brand-700" strokeWidth={1.8} aria-hidden="true" />
          <div className="min-w-0">
            <p className="text-lg font-bold tabular-nums text-brand-800">{currentStreak} ngày</p>
            <p className="text-xs text-brand-800">Kỷ lục {longestStreak} ngày</p>
          </div>
        </div>
      </div>

      <div
        aria-label="Lịch học theo tháng"
        className="flex-1 rounded-2xl border border-slate-200 p-3"
      >
        <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-slate-600 sm:text-xs">
          {weekdays.map((day) => (
            <span key={day}>{day}</span>
          ))}
        </div>
        {isPending ? (
          <p role="status" className="mt-3 grid h-64 place-items-center text-sm text-slate-500">
            Đang tải lịch học…
          </p>
        ) : isError ? (
          <div
            role="status"
            className="mt-3 flex h-64 flex-col items-center justify-center gap-3 text-center text-sm text-slate-600"
          >
            <p>Không thể tải lịch học tháng này.</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 font-semibold text-brand-700 hover:bg-brand-50"
            >
              <RefreshCw className="size-4" aria-hidden="true" /> Thử lại
            </button>
          </div>
        ) : (
          <div className="mt-3 grid h-64 grid-cols-7 grid-rows-6 gap-y-2">
            {Array.from({ length: firstWeekday }, (_, index) => (
              <span key={`empty-${index}`} aria-hidden="true" />
            ))}
            {Array.from({ length: daysInMonth }, (_, index) => {
              const day = index + 1;
              const date = `${month}-${String(day).padStart(2, '0')}`;
              const record = entries.get(date);
              const completed = record?.completed === true;
              const column = (firstWeekday + index) % 7;
              const previous = `${month}-${String(day - 1).padStart(2, '0')}`;
              const next = `${month}-${String(day + 1).padStart(2, '0')}`;
              const start =
                completed && (column === 0 || entries.get(previous)?.completed !== true);
              const end = completed && (column === 6 || entries.get(next)?.completed !== true);
              const showStreakBand = completed && !(start && end);
              const isToday = date === today;
              const missed = !completed && date < today;
              const label = `${day}/${monthNumber}/${year}, ${completed ? `đã học, ${record?.xp ?? 0} XP` : date > today ? 'chưa đến ngày' : 'chưa học'}`;

              return (
                <span
                  key={date}
                  aria-label={label}
                  title={label}
                  aria-current={isToday ? 'date' : undefined}
                  className={`flex h-9 items-center justify-center text-xs font-semibold tabular-nums sm:text-sm ${completed ? 'text-[#a6450b]' : date > today ? 'text-slate-400' : 'text-slate-600'} ${showStreakBand ? 'bg-[#ffead8]' : ''} ${start ? 'rounded-l-full' : ''} ${end ? 'rounded-r-full' : ''}`}
                >
                  {missed ? (
                    <MissedDayBadge day={day} />
                  ) : (
                    <span
                      className={`grid size-8 place-items-center rounded-full ${isToday ? (completed ? 'bg-[#e66b1c] text-white' : 'bg-slate-200 text-slate-700') : ''}`}
                    >
                      {day}
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
