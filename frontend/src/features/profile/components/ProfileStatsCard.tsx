import React from 'react';
import { Clock, Flame, Mic, Trophy, Zap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { getTierSpriteMeta } from '@/features/community/api/tournament';
import type { ProfileGamification, ProfileStats } from '../types/profile';

export interface ProfileStatsCardProps {
  stats: ProfileStats;
  gamification?: ProfileGamification | null;
  onOpenAchievements?: () => void;
}

function getScoreEvaluation(score: number, presentationCount: number): {
  label: string;
  badgeClass: string;
} {
  if (presentationCount === 0) {
    return {
      label: 'Chưa có bài chấm',
      badgeClass: 'border-slate-200 bg-slate-100 text-slate-600',
    };
  }
  if (score >= 8.5) {
    return {
      label: 'Xuất sắc',
      badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    };
  }
  if (score >= 7.0) {
    return {
      label: 'Khá tốt',
      badgeClass: 'border-blue-200 bg-blue-50 text-blue-700',
    };
  }
  return {
    label: 'Đang tiến bộ',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-700',
  };
}

export const ProfileStatsCard: React.FC<ProfileStatsCardProps> = ({
  stats,
  gamification,
  onOpenAchievements,
}) => {
  const scorePercent = Math.max(0, Math.min(100, Math.round((stats.average_score / 10) * 100)));
  const evaluation = getScoreEvaluation(stats.average_score, stats.presentation_count);
  const tierSprite = gamification ? getTierSpriteMeta(gamification.tournament_tier) : null;

  return (
    <section
      aria-label="Thống kê luyện tập"
      className="rounded-3xl border border-slate-200/85 bg-white p-5 shadow-[0_6px_24px_rgba(15,23,42,0.04)] sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-base font-extrabold tracking-tight text-[#142b50]">
          Thống kê luyện tập
        </h2>
        <Badge variant="outline" className={evaluation.badgeClass}>
          {evaluation.label}
        </Badge>
      </div>

      {/* Featured Score Meter */}
      <div className="rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-amber-500 shadow-2xs">
              <Trophy className="size-5 stroke-[1.75]" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Điểm trung bình</p>
              <p className="font-mono text-xl font-extrabold tracking-tight text-[#142b50] tabular-nums">
                {stats.average_score} / 10
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-bold text-slate-500 tabular-nums">
            {scorePercent}%
          </span>
        </div>
        <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
          <div
            className="h-full rounded-full bg-[#142b50] transition-all duration-300"
            style={{ width: `${scorePercent}%` }}
          />
        </div>
      </div>

      {/* Practice Volume Grid */}
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-slate-400">
              Bài thuyết trình
            </span>
            <Mic className="size-4 text-blue-600 stroke-[1.75]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-lg font-extrabold text-[#142b50] tabular-nums">
            {stats.presentation_count} bài
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-slate-400">
              Thời lượng luyện tập
            </span>
            <Clock className="size-4 text-emerald-600 stroke-[1.75]" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-lg font-extrabold text-[#142b50] tabular-nums">
            {stats.practice_duration_minutes} phút
          </p>
        </div>
      </div>

      {/* Gamification Summary Strip */}
      {gamification && tierSprite && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-400">
              Hồ sơ giải đấu & XP
            </span>
            {onOpenAchievements && (
              <button
                type="button"
                onClick={onOpenAchievements}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
              >
                Bảng xếp hạng
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-slate-200/75 bg-slate-50/60 px-3 py-2.5">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-400">
                <Zap className="size-3 text-blue-600" aria-hidden="true" />
                Tổng XP
              </div>
              <p className="mt-1 font-mono text-sm font-extrabold text-[#142b50] tabular-nums">
                {gamification.total_xp.toLocaleString('vi-VN')}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/75 bg-slate-50/60 px-3 py-2.5">
              <div className="flex items-center gap-1 text-[10px] font-bold uppercase text-slate-400">
                <Flame className="size-3 text-amber-500" aria-hidden="true" />
                Chuỗi ngày
              </div>
              <p className="mt-1 font-mono text-sm font-extrabold text-[#142b50] tabular-nums">
                {gamification.current_streak} ngày
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/75 bg-slate-50/60 px-3 py-2.5">
              <div className="text-[10px] font-bold uppercase text-slate-400">Giải đấu</div>
              <div className="mt-1 flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block h-4 w-4 shrink-0 bg-no-repeat"
                  style={{
                    backgroundImage: "url('/achievement-tiers.png')",
                    backgroundSize: '500% 200%',
                    backgroundPosition: `${tierSprite.column * 25}% ${tierSprite.row * 100}%`,
                  }}
                />
                <span className="truncate text-xs font-extrabold text-[#142b50]">
                  {gamification.tournament_tier}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
