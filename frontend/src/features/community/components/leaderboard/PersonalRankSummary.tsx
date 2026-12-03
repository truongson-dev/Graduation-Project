import { Link } from 'react-router';
import { ArrowRight, Award, Flame, Mic, Zap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { cn } from '@/core/utils/cn';
import { getZoneLabel, getZoneStatus, type ZoneStatus } from './leaderboardData';

const ZONE_PILL_CLASSES: Record<ZoneStatus, string> = {
  promotion: 'border-emerald-200 bg-emerald-50 text-emerald-700',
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
  totalXp: number;
}

export function PersonalRankSummary({
  rank,
  weeklyXp,
  totalLearners,
  thirdPlaceXp,
  leaderXp,
  currentStreak,
  totalXp,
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
    <section
      aria-label="Tổng quan thứ hạng cá nhân"
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      {/* Card 1: Rank */}
      <div className="flex flex-col justify-between rounded-2xl border border-slate-200/85 bg-white p-4 shadow-[0_4px_16px_rgba(15,23,42,0.03)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-400">
            Thứ hạng của bạn
          </span>
          <Award className="size-4 text-slate-400 stroke-[1.75]" aria-hidden="true" />
        </div>
        <div className="mt-3 flex items-baseline gap-2.5">
          <span className="font-mono text-2xl font-extrabold tracking-tight text-[#142b50] tabular-nums">
            {rank !== null ? `#${rank}` : '--'}
          </span>
          {rank !== null && (
            <Badge variant="outline" className={cn('text-[10px] font-bold px-2 py-0.5', zonePillClass)}>
              {getZoneLabel(zone)}
            </Badge>
          )}
        </div>
        <p className="mt-1.5 text-xs text-slate-500">
          {topPercent !== null ? (
            <>
              Thuộc nhóm{' '}
              <span className="font-bold text-slate-700 tabular-nums">Top {topPercent}%</span> bảng
              đấu
            </>
          ) : (
            'Chưa có thứ hạng trong kỳ này'
          )}
        </p>
      </div>

      {/* Card 2: Weekly XP */}
      <div className="flex flex-col justify-between rounded-2xl border border-slate-200/85 bg-white p-4 shadow-[0_4px_16px_rgba(15,23,42,0.03)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-400">
            Điểm XP kỳ này
          </span>
          <Zap className="size-4 text-blue-600 stroke-[1.75]" aria-hidden="true" />
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="font-mono text-2xl font-extrabold tracking-tight text-[#142b50] tabular-nums">
            {weeklyXp.toLocaleString('vi-VN')}
          </span>
          <span className="text-xs font-bold text-slate-400">XP</span>
        </div>
        <p className="mt-1.5 text-xs text-slate-500 tabular-nums">{xpGapText}</p>
      </div>

      {/* Card 3: Streak & Total XP */}
      <div className="flex flex-col justify-between rounded-2xl border border-slate-200/85 bg-white p-4 shadow-[0_4px_16px_rgba(15,23,42,0.03)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-slate-400">
            Chuỗi học tập
          </span>
          <Flame className="size-4 text-amber-500 stroke-[1.75]" aria-hidden="true" />
        </div>
        <div className="mt-3 flex items-baseline gap-1.5">
          <span className="font-mono text-2xl font-extrabold tracking-tight text-[#142b50] tabular-nums">
            {currentStreak}
          </span>
          <span className="text-xs font-bold text-slate-500">ngày liên tiếp</span>
        </div>
        <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
          Tổng tích lũy:{' '}
          <span className="font-bold text-slate-700">{totalXp.toLocaleString('vi-VN')} XP</span>
        </p>
      </div>

      {/* Card 4: Action CTA */}
      <div className="flex flex-col justify-between rounded-2xl border border-blue-900/15 bg-[#142b50] p-4 text-white shadow-[0_8px_24px_rgba(20,43,80,0.16)]">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-blue-200">
            Tăng tốc thăng hạng
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
            Hoàn thành thêm 1 bài học hoặc phiên thuyết trình AI để bứt phá thứ hạng.
          </p>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <Link
            to="/learning-path"
            className={cn(
              buttonVariants({ size: 'sm' }),
              'flex-1 rounded-xl bg-white text-[#142b50] hover:bg-blue-50 text-xs font-extrabold gap-1',
            )}
          >
            Tiếp tục học <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
          <Link
            to="/practice/setup"
            aria-label="Luyện thuyết trình AI"
            title="Luyện thuyết trình AI"
            className={cn(
              buttonVariants({ size: 'icon-sm', variant: 'ghost' }),
              'rounded-xl border border-white/15 bg-white/10 text-white hover:bg-white/20 hover:text-white',
            )}
          >
            <Mic className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
