import React from 'react';
import { Clock, Flame, Mic, Trophy, Zap } from 'lucide-react';
import type { ProfileGamification, ProfileStats } from '../types/profile';

export interface ProfileStatsCardProps {
  stats: ProfileStats;
  gamification?: Partial<ProfileGamification> | null;
}

export const ProfileStatsCard: React.FC<ProfileStatsCardProps> = ({ stats, gamification }) => {
  const metrics = [
    {
      label: 'Điểm trung bình',
      value: `${stats.average_score} / 10`,
      icon: Trophy,
    },
    {
      label: 'Bài thuyết trình',
      value: `${stats.presentation_count} bài`,
      icon: Mic,
    },
    {
      label: 'Thời lượng luyện tập',
      value: `${stats.practice_duration_minutes} phút`,
      icon: Clock,
    },
  ];

  return (
    <section
      aria-label="Thống kê luyện tập"
      className="rounded-[20px] border border-slate-200/90 bg-white p-5 sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-slate-500">Hành trình của bạn</p>
          <h2 className="font-display mt-0.5 text-lg font-semibold tracking-tight text-slate-900">
            Thống kê luyện tập
          </h2>
        </div>
        <span className="inline-flex items-center rounded-full bg-[#e6f7f5] px-3 py-1 text-xs font-semibold text-[#006a61]">
          Đang tiến bộ
        </span>
      </div>

      {/* Uniform Neutral Metric Tiles (no carnival rainbow backgrounds) */}
      <div className="grid grid-cols-1 gap-3">
        {metrics.map((metric) => {
          const MetricIcon = metric.icon;
          return (
            <div
              key={metric.label}
              className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/60 px-4 py-3.5 transition-colors hover:border-slate-300/80 hover:bg-slate-50"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-[#0055dd]">
                  <MetricIcon className="size-4.5 stroke-[1.75]" aria-hidden="true" />
                </div>
                <span className="text-sm font-medium text-slate-600">{metric.label}</span>
              </div>
              <span className="font-display text-lg font-semibold tracking-tight text-slate-900 tabular-nums">
                {metric.value}
              </span>
            </div>
          );
        })}
      </div>

      {/* Optional Gamification Summary Strip */}
      {gamification && (
        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2.5 rounded-xl bg-slate-50/70 px-3 py-2.5">
            <Zap className="size-4 shrink-0 text-[#0055dd] stroke-[1.75]" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-500">Tổng điểm XP</p>
              <p className="font-display truncate text-sm font-semibold text-slate-900 tabular-nums">
                {(gamification.total_xp ?? 0).toLocaleString('vi-VN')} XP
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl bg-slate-50/70 px-3 py-2.5">
            <Flame className="size-4 shrink-0 text-amber-500 stroke-[1.75]" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-500">Chuỗi học tập</p>
              <p className="font-display truncate text-sm font-semibold text-slate-900 tabular-nums">
                {gamification.current_streak ?? 0} ngày
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
