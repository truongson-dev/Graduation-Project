import React from 'react';
import { Link } from 'react-router';
import { ArrowRight, Award, ChevronRight } from 'lucide-react';
import { AppIcon } from '@/components/layout/AppIcon';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/core/utils/cn';
import type { ProfileAchievement } from '../types/profile';

export interface ProfileAchievementsProps {
  achievements: ProfileAchievement[];
  isOwnProfile?: boolean;
}

function formatAchievementDate(isoString?: string | null): string | null {
  if (!isoString) return null;
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleDateString('vi-VN');
  } catch {
    return null;
  }
}

export const ProfileAchievements: React.FC<ProfileAchievementsProps> = ({
  achievements,
  isOwnProfile = false,
}) => {
  return (
    <section
      aria-label="Huy hiệu và thành tựu"
      className="rounded-[20px] border border-slate-200/90 bg-white p-5 sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Award className="size-4.5 text-amber-500 stroke-[1.75]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold tracking-tight text-slate-900">
            Huy hiệu & Thành tựu
          </h2>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 tabular-nums">
            {achievements.length}
          </span>
        </div>

        <Link
          to="/achievements"
          className="inline-flex items-center gap-1 text-xs font-semibold text-[#0055dd] transition-colors hover:text-[#0046b8]"
        >
          <span>Xem tất cả</span>
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>

      {achievements.length > 0 ? (
        <div className="grid grid-cols-2 gap-3">
          {achievements.map((item) => {
            const dateStr = formatAchievementDate(item.unlocked_at);
            return (
              <div
                key={item.id}
                className="group relative flex flex-col items-center rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 text-center transition-[transform,border-color,background-color] duration-150 ease-out hover:-translate-y-0.5 hover:border-amber-300/80 hover:bg-amber-50/40"
              >
                <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-amber-500 transition-transform duration-150 group-hover:scale-105">
                  <AppIcon name={item.icon} className="size-5 text-amber-500" />
                </div>
                <h3 className="line-clamp-1 text-xs font-semibold text-slate-900">{item.name}</h3>
                {dateStr && (
                  <p className="mt-1 text-[11px] text-slate-500 tabular-nums">{dateStr}</p>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-7 text-center">
          <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
            <Award className="size-5 stroke-[1.75]" aria-hidden="true" />
          </div>
          <p className="font-display text-sm font-semibold text-slate-800">
            Chưa có huy hiệu nào
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">
            Hãy tích cực luyện tập thuyết trình để mở khóa các danh hiệu!
          </p>
          {isOwnProfile && (
            <Link
              to="/practice/setup"
              className={cn(
                buttonVariants({ size: 'sm', variant: 'outline' }),
                'mt-4 h-9 rounded-xl border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:border-slate-300 hover:bg-slate-50',
              )}
            >
              Luyện thuyết trình ngay <ArrowRight className="ml-1 size-3.5" aria-hidden="true" />
            </Link>
          )}
        </div>
      )}
    </section>
  );
};
