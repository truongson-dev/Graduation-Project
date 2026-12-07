import { Link } from 'react-router';
import { ArrowRight, Flag, Lock, MessageSquare, Mic, Star, Trophy } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getTierSpriteMeta } from '@/features/community/api/tournament';
import type {
  StudentDashboardAchievement,
  StudentDashboardOverview,
  StudentDashboardRecentSession,
} from '../../api/useStudentDashboard';

interface RecentSessionsAndBadgesRowProps {
  recentSessions: StudentDashboardRecentSession[];
  achievements: StudentDashboardAchievement[];
  overview: StudentDashboardOverview;
}

const ALL_MILESTONES: Array<{
  id: string;
  name: string;
  hint: string;
  icon: typeof Flag;
}> = [
  { id: 'starter', name: 'Bước chân đầu tiên', hint: 'Hoàn tất 1 phiên thuyết trình', icon: Flag },
  { id: 'top_speaker', name: 'Diễn giả xuất sắc', hint: 'Đạt điểm trung bình từ 80/100', icon: Star },
  { id: 'practice_master', name: 'Chăm chỉ luyện tập', hint: 'Hoàn tất 5 phiên thuyết trình', icon: Trophy },
  { id: 'community_voice', name: 'Thành viên năng nổ', hint: 'Đăng 1 bài chia sẻ cộng đồng', icon: MessageSquare },
];

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0');
  const secs = (seconds % 60).toString().padStart(2, '0');
  return `${mins}:${secs}`;
}

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function sessionStatusBadge(status: string) {
  if (status === 'completed') {
    return (
      <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">
        Đã chấm
      </Badge>
    );
  }
  if (status === 'processing') {
    return (
      <Badge variant="outline" className="border-blue-200 bg-[#f0f5fa] text-[#0055dd]">
        Đang xử lý
      </Badge>
    );
  }
  return (
    <Badge variant="outline" className="border-rose-200 bg-rose-50 text-rose-700">
      Cần thử lại
    </Badge>
  );
}

export function RecentSessionsAndBadgesRow({
  recentSessions,
  achievements,
  overview,
}: RecentSessionsAndBadgesRowProps) {
  const unlockedIds = new Set(achievements.map((item) => item.id));
  const tierSprite = getTierSpriteMeta(overview.tournament_tier);

  return (
    <section
      aria-label="Hoạt động gần đây và thành tích"
      className="grid grid-cols-1 gap-5 lg:grid-cols-12"
    >
      {/* Left: Recent AI Presentation Sessions Table */}
      <Card className="rounded-2xl border border-[#dfdfdf] bg-white py-0 ring-0 lg:col-span-8">
        <CardHeader className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="font-display text-lg font-semibold text-slate-900">
                Phiên thuyết trình gần đây
              </CardTitle>
              <CardDescription className="mt-0.5 text-xs text-slate-500">
                Theo dõi kết quả chấm điểm AI và mở nhanh báo cáo chi tiết
              </CardDescription>
            </div>
            <Link
              to="/practice/setup"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#dfdfdf] bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover-fine:hover:bg-slate-50"
            >
              Luyện phiên mới
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {recentSessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <div className="flex size-11 items-center justify-center rounded-full border border-[#dfdfdf] bg-[#f6f6f4] text-slate-500">
                <Mic className="size-5" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-900">
                Chưa có phiên thuyết trình nào
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Các bài luyện nói cùng AI sẽ xuất hiện tại đây để bạn theo dõi tiến bộ.
              </p>
              <Link
                to="/practice/setup"
                className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0055dd] px-4 text-xs font-semibold text-white transition hover-fine:hover:bg-[#0046b8]"
              >
                Luyện thuyết trình AI
              </Link>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-slate-100 bg-[#f6f6f4]/70 hover:bg-[#f6f6f4]/70">
                  <TableHead className="pl-5 text-xs font-semibold text-slate-600">
                    Bài thuyết trình
                  </TableHead>
                  <TableHead className="text-xs font-semibold text-slate-600">Trạng thái</TableHead>
                  <TableHead className="text-right text-xs font-semibold text-slate-600">
                    Thời lượng
                  </TableHead>
                  <TableHead className="text-right text-xs font-semibold text-slate-600">
                    Điểm AI
                  </TableHead>
                  <TableHead className="pr-5 text-right text-xs font-semibold text-slate-600">
                    Thao tác
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentSessions.map((session) => (
                  <TableRow key={session.id}>
                    <TableCell className="pl-5 py-3">
                      <div className="min-w-0">
                        <p className="max-w-[240px] truncate text-sm font-semibold text-slate-900">
                          {session.title}
                        </p>
                        <p className="text-[11px] text-slate-400 tabular-nums">
                          {formatDate(session.created_at)}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>{sessionStatusBadge(session.status)}</TableCell>
                    <TableCell className="text-right text-xs font-medium text-slate-600 tabular-nums">
                      {formatDuration(session.duration_seconds)}
                    </TableCell>
                    <TableCell className="text-right text-sm font-semibold text-slate-900 tabular-nums">
                      {session.overall_score !== null ? `${session.overall_score}/100` : '—'}
                    </TableCell>
                    <TableCell className="pr-5 text-right">
                      <Link
                        to={`/practice/review/${session.id}`}
                        state={{ isHistoricalReview: true }}
                        className="inline-flex min-h-[36px] items-center rounded-lg px-2.5 text-xs font-semibold text-[#0055dd] transition hover:bg-[#f0f5fa]"
                      >
                        Xem phân tích
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Right: Achievements & Tournament Snapshot */}
      <Card className="flex flex-col justify-between rounded-2xl border border-[#dfdfdf] bg-white py-0 ring-0 lg:col-span-4">
        <CardHeader className="border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle className="font-display text-lg font-semibold text-slate-900">
                Huy hiệu & Giải đấu
              </CardTitle>
              <CardDescription className="mt-0.5 text-xs text-slate-500 tabular-nums">
                Đã mở {achievements.length}/{ALL_MILESTONES.length} huy hiệu
              </CardDescription>
            </div>
            <Link
              to="/profile"
              className="text-xs font-semibold text-[#0055dd] hover:underline"
            >
              Hồ sơ →
            </Link>
          </div>
        </CardHeader>

        <CardContent className="flex flex-1 flex-col justify-between gap-4 px-5 py-5 sm:px-6">
          {/* Tournament Tier Box */}
          <Link
            to="/achievements"
            className="flex items-center gap-3 rounded-xl border border-[#dfdfdf] bg-[#f6f6f4] p-3 transition-[transform,border-color] duration-200 hover-fine:hover:-translate-y-0.5 hover-fine:hover:border-slate-300"
          >
            <span
              role="img"
              aria-label={`Huy hiệu giải đấu ${overview.tournament_tier}`}
              className="size-12 shrink-0 bg-no-repeat"
              style={{
                backgroundImage: "url('/achievement-tiers.png')",
                backgroundSize: '500% 200%',
                backgroundPosition: `${tierSprite.column * 25}% ${tierSprite.row * 100}%`,
              }}
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900">
                Giải đấu {overview.tournament_tier}
              </p>
              <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                {overview.tournament_rank > 0
                  ? `Hạng #${overview.tournament_rank} · Còn ${overview.days_remaining} ngày`
                  : `Còn ${overview.days_remaining} ngày kết thúc tuần`}
              </p>
            </div>
            <ArrowRight className="size-4 shrink-0 text-slate-400" aria-hidden="true" />
          </Link>

          {/* 4 Achievement Milestones */}
          <div className="space-y-2.5">
            {ALL_MILESTONES.map((milestone) => {
              const unlocked = unlockedIds.has(milestone.id);
              const Icon = milestone.icon;
              return (
                <div
                  key={milestone.id}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
                    unlocked
                      ? 'border-[#0cb5b2]/40 bg-[#e6faf9]/60'
                      : 'border-[#dfdfdf] bg-white opacity-75'
                  }`}
                >
                  <span
                    className={`inline-flex size-8 shrink-0 items-center justify-center rounded-lg ${
                      unlocked
                        ? 'bg-[#0cb5b2] text-white'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    {unlocked ? (
                      <Icon className="size-4" aria-hidden="true" />
                    ) : (
                      <Lock className="size-3.5" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-900">
                      {milestone.name}
                    </p>
                    <p className="truncate text-[11px] text-slate-500">{milestone.hint}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </section>
  );
}
