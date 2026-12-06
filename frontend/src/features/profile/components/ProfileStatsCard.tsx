import React from 'react';
import { Clock, Mic, Trophy } from 'lucide-react';
import type { ProfileStats } from '../types/profile';

export interface ProfileStatsCardProps {
  stats: ProfileStats;
  gamification?: {
    total_xp?: number;
    current_streak?: number;
    tournament_tier?: string;
  };
}

export const ProfileStatsCard: React.FC<ProfileStatsCardProps> = ({ stats }) => {
  return (
    <div className="rounded-[28px] border border-[#0cb5b2]/15 bg-white p-5 shadow-[0_16px_45px_-35px_rgba(0,72,188,.5)] sm:p-6">
      <div className="mb-5 flex items-center justify-between">
        <div>
          <p className="text-[10px] font-extrabold uppercase tracking-[.2em] text-[#0b8f8d]">Hành trình của bạn</p>
          <h2 className="mt-1 text-lg font-extrabold text-[#19345d]">
        Thống kê luyện tập
          </h2>
        </div>
        <span className="rounded-full bg-[#e9fbfa] px-3 py-1 text-xs font-extrabold text-[#087f7c]">Đang tiến bộ</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Metric 1: Average Score */}
        <div className="rounded-2xl border border-amber-100 bg-gradient-to-br from-amber-50 to-white p-4 flex items-center gap-4 transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-100 text-amber-600">
            <Trophy className="size-6" />
          </div>
          <div>
              <p className="text-xs font-semibold text-slate-500">Điểm trung bình</p>
            <p className="text-2xl font-extrabold tracking-tight text-[#19345d]">
              {stats.average_score} / 10
            </p>
          </div>
        </div>

        {/* Metric 2: Sessions count */}
        <div className="rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-4 flex items-center gap-4 transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-[#0048bc]">
            <Mic className="size-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500">Bài thuyết trình</p>
            <p className="text-2xl font-extrabold tracking-tight text-[#19345d]">
              {stats.presentation_count} bài
            </p>
          </div>
        </div>

        {/* Metric 3: Practice duration */}
        <div className="rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 to-white p-4 flex items-center gap-4 transition hover:-translate-y-0.5 hover:shadow-md">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
            <Clock className="size-6" />
          </div>
          <div>
              <p className="text-xs font-semibold text-slate-500">
              Thời lượng luyện tập
            </p>
            <p className="text-2xl font-extrabold tracking-tight text-[#19345d]">
              {stats.practice_duration_minutes} phút
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
