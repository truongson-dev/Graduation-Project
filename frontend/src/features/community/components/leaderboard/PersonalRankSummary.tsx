import { Link } from 'react-router';
import { ArrowRight, Award, Flame, Mic, Zap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { UserAvatar } from '@/components/layout/UserAvatar';
import { cn } from '@/core/utils/cn';
import { GamificationMetricsBar } from '@/features/learning/components/GamificationMetricsBar';
import { getInitials, getZoneLabel, getZoneStatus, type ZoneStatus } from './leaderboardData';

const ZONE_PILL_CLASSES: Record<ZoneStatus, string> = {
  promotion: 'border-emerald-200 bg-[#e6f7f5] text-[#006a61]',
  relegation: 'border-rose-200 bg-rose-50 text-rose-700',
  safe: 'border-sky-200 bg-sky-50 text-sky-700',
};

function getXpGapDescription(
  rank: number | null,
  weeklyXp: number,
  xpGapToFirst: number,
  xpGapToTop3: number,
): string {
  if (rank === null || (weeklyXp === 0 && xpGapToFirst === 0)) {
    return 'Hoàn thành bài học để bắt đầu ghi điểm kỳ này';
  }
  if (rank === 1) {
    return 'Đang giữ vị trí dẫn đầu bảng!';
  }
  if (rank <= 3) {
    return `Cách hạng #1 đúng ${xpGapToFirst.toLocaleString('vi-VN')} XP`;
  }
  return `Cần thêm ${xpGapToTop3.toLocaleString('vi-VN')} XP để vào Top 3`;
}

interface PersonalRankSummaryProps {
  rank: number | null;
  weeklyXp: number;
  totalLearners: number;
  thirdPlaceXp: number;
  leaderXp: number;
  currentStreak: number;
  longestStreak?: number;
  totalXp: number;
  xpMultiplier?: number;
  livesCount?: number;
  livesMax?: number;
  livesRefillAt?: string | null;
  userName?: string;
  avatarUrl?: string | null;
}

export function PersonalRankSummary({
  rank,
  weeklyXp,
  totalLearners,
  thirdPlaceXp,
  leaderXp,
  currentStreak,
  longestStreak = 0,
  totalXp,
  xpMultiplier = 1,
  livesCount = 5,
  livesMax = 5,
  livesRefillAt,
  userName = 'Học viên',
  avatarUrl,
}: PersonalRankSummaryProps) {
  const zone: ZoneStatus = rank !== null ? getZoneStatus(rank) : 'safe';
  const topPercent =
    rank !== null
      ? Math.max(1, Math.min(100, Math.ceil((rank / Math.max(1, totalLearners)) * 100)))
      : null;
  const xpGapToTop3 = Math.max(
    0,
    thirdPlaceXp - weeklyXp + (rank !== null && rank > 3 && thirdPlaceXp === weeklyXp ? 1 : 0),
  );
  const xpGapToFirst = Math.max(0, leaderXp - weeklyXp);
  const zonePillClass = ZONE_PILL_CLASSES[zone];
  const xpGapText = getXpGapDescription(rank, weeklyXp, xpGapToFirst, xpGapToTop3);

  return (
    <aside
      aria-label="Tổng quan thứ hạng cá nhân"
      className="flex min-w-0 flex-col gap-4 lg:sticky lg:top-[84px]"
    >
      {/* Synchronized Top Quick Metrics Bar: Streak, Total XP, Lives */}
      <GamificationMetricsBar
        currentStreak={currentStreak}
        longestStreak={longestStreak}
        totalXp={totalXp}
        xpMultiplier={xpMultiplier}
        livesCount={livesCount}
        livesMax={livesMax}
        livesRefillAt={livesRefillAt}
      />

      {/* Personal Rank & Score Info Card */}
      <div className="rounded-[20px] border border-slate-200/90 bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-3">
            <UserAvatar
              avatarUrl={avatarUrl}
              name={userName}
              initials={getInitials(userName)}
              size="h-10 w-10 shrink-0"
              color="bg-blue-100 text-[#0055dd]"
            />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold text-slate-900">
                {userName}
              </p>
              <p className="text-xs text-slate-500">Thông tin điểm & thứ hạng</p>
            </div>
          </div>
          <Award className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
        </div>

        {/* Highlighted Rank Box */}
        <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[13px] font-medium text-slate-500">Thứ hạng hiện tại</span>
            {rank !== null && (
              <Badge
                variant="outline"
                className={cn('px-2.5 py-0.5 text-xs font-semibold', zonePillClass)}
              >
                {getZoneLabel(zone)}
              </Badge>
            )}
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="font-display text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {rank !== null ? `#${rank}` : '--'}
            </span>
            <span className="text-sm text-slate-500">
              {topPercent !== null ? (
                <>
                  Thuộc nhóm{' '}
                  <strong className="font-semibold text-slate-700 tabular-nums">
                    Top {topPercent}%
                  </strong>
                </>
              ) : (
                'Chưa có thứ hạng kỳ này'
              )}
            </span>
          </div>
        </div>

        {/* Score Details */}
        <dl className="mt-4 divide-y divide-slate-100 text-sm">
          <div className="py-3">
            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-2 text-slate-600">
                <span className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-[#0055dd]">
                  <Zap className="size-4" aria-hidden="true" />
                </span>
                <span className="font-medium">Điểm XP kỳ này</span>
              </dt>
              <dd className="flex items-baseline gap-1 font-display text-lg font-semibold text-slate-900 tabular-nums">
                <span>{weeklyXp.toLocaleString('vi-VN')}</span>
                <span className="text-xs font-medium text-slate-500">XP</span>
              </dd>
            </div>
            <p className="mt-1.5 pl-10 text-xs text-slate-500 tabular-nums">{xpGapText}</p>
          </div>

          <div className="py-3">
            <div className="flex items-center justify-between gap-2">
              <dt className="flex items-center gap-2 text-slate-600">
                <span className="flex size-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                  <Flame className="size-4" aria-hidden="true" />
                </span>
                <span className="font-medium">Chuỗi học tập</span>
              </dt>
              <dd className="flex items-baseline gap-1 font-display text-lg font-semibold text-slate-900 tabular-nums">
                <span>{currentStreak}</span>
                <span className="text-xs font-medium text-slate-500">ngày liên tiếp</span>
              </dd>
            </div>
            <p className="mt-1.5 pl-10 text-xs text-slate-500 tabular-nums">
              Tổng tích lũy:{' '}
              <strong className="font-semibold text-slate-700">
                {totalXp.toLocaleString('vi-VN')} XP
              </strong>
            </p>
          </div>
        </dl>
      </div>

      {/* Action Card */}
      <div className="rounded-[20px] border border-blue-200/70 bg-[#f5f8ff] p-4">
        <p className="font-display text-sm font-semibold text-slate-900">Tăng tốc thăng hạng</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          Hoàn thành thêm bài học hoặc luyện thuyết trình AI để tích lũy XP vào Top 3.
        </p>

        <div className="mt-3.5 flex flex-col gap-2">
          <Link
            to="/learning-path"
            className="group inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0055dd] px-4 text-sm font-semibold text-white transition-all duration-150 ease-out hover:-translate-y-px hover:bg-[#0046b8] active:translate-y-px active:scale-[0.985]"
          >
            <span>Tiếp tục học</span>
            <ArrowRight
              className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
          <Link
            to="/practice/setup"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
          >
            <Mic className="size-4 text-[#0055dd]" aria-hidden="true" />
            <span>Luyện thuyết trình AI</span>
          </Link>
        </div>
      </div>
    </aside>
  );
}
