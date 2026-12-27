import { Link } from 'react-router';
import { ArrowRight, Flag, Lock, MessageSquare, Star, Trophy } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type {
  StudentDashboardAchievement,
  StudentDashboardOverview,
} from '../../api/useStudentDashboard';

interface DashboardAchievementsCardProps {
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

export function DashboardAchievementsCard({ achievements, overview }: DashboardAchievementsCardProps) {
  const unlockedIds = new Set(achievements.map((item) => item.id));

  return (
    <section aria-label="Huy hiệu và giải đấu">
      <Card className="rounded-2xl border border-line bg-white py-0 ring-0">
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
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:underline"
            >
              Hồ sơ <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </CardHeader>

        <CardContent className="grid gap-4 px-5 py-5 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          {/* Tournament Tier Box */}
          <Link
            to="/achievements"
            className="flex items-center gap-3 rounded-xl border border-line bg-brand-50 p-3 transition-[transform,border-color] duration-200 hover-fine:hover:-translate-y-0.5 hover-fine:hover:border-slate-300"
          >
            <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg bg-white/80 text-brand-600">
              <Trophy className="size-6" aria-hidden="true" />
            </span>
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
          <div className="grid gap-2.5 sm:grid-cols-2">
            {ALL_MILESTONES.map((milestone) => {
              const unlocked = unlockedIds.has(milestone.id);
              const Icon = milestone.icon;
              return (
                <div
                  key={milestone.id}
                  className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
                    unlocked
                      ? 'border-brand-600/40 bg-[#d8f3f1]/60'
                      : 'border-line bg-white opacity-75'
                  }`}
                >
                  <span
                    className={`inline-flex size-8 shrink-0 items-center justify-center rounded-lg ${
                      unlocked
                        ? 'bg-primary text-primary-foreground'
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
                    <p className="text-xs font-semibold text-slate-900">
                      {milestone.name}
                    </p>
                    <p className="text-xs text-slate-500">{milestone.hint}</p>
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
