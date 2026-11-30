import { useState } from 'react';
import { StudentPageLayout } from '@/components/layout/StudentPageLayout';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { useMe } from '@/features/auth/api/auth';
import { useLeaderboardQuery } from '@/features/learning/api/useGamification';
import { Trophy } from 'lucide-react';

type Rank = {
  name: string;
  school: string;
  xp: number;
  initials: string;
  color: string;
};

const weeklyRanking: Rank[] = [
  { name: 'Minh Anh', school: 'ĐH Ngoại Thương', xp: 1480, initials: 'MA', color: 'bg-rose-100 text-rose-700' },
  { name: 'Đức Huy', school: 'ĐH Bách Khoa Hà Nội', xp: 1320, initials: 'ĐH', color: 'bg-sky-100 text-sky-700' },
  { name: 'Thu Hà', school: 'ĐH Kinh Tế Quốc Dân', xp: 1190, initials: 'TH', color: 'bg-amber-100 text-amber-700' },
  { name: 'Trương Thanh Sơn', school: 'Học viên SoftSkill AI', xp: 1080, initials: 'TS', color: 'bg-blue-100 text-blue-700' },
  { name: 'Bảo Trâm', school: 'ĐH Ngoại Thương', xp: 960, initials: 'BT', color: 'bg-fuchsia-100 text-fuchsia-700' },
  { name: 'Quốc Trung', school: 'ĐH Bách Khoa TP.HCM', xp: 870, initials: 'QT', color: 'bg-teal-100 text-teal-700' },
  { name: 'Hải Yến', school: 'Học viện SoftSkill AI', xp: 810, initials: 'HY', color: 'bg-orange-100 text-orange-700' },
  { name: 'Gia Bảo', school: 'ĐH Kinh Tế TP.HCM', xp: 745, initials: 'GB', color: 'bg-indigo-100 text-indigo-700' },
  { name: 'Khánh Linh', school: 'ĐH FPT', xp: 690, initials: 'KL', color: 'bg-emerald-100 text-emerald-700' },
  { name: 'Hoàng Long', school: 'ĐH Công Nghệ', xp: 640, initials: 'HL', color: 'bg-violet-100 text-violet-700' },
];

const rankings: Record<string, Rank[]> = {
  'Tuần này': weeklyRanking,
  'Tháng này': weeklyRanking.map((person, index) => ({ ...person, xp: person.xp * 4 - index * 35 })),
  'Tất cả': weeklyRanking.map((person, index) => ({ ...person, xp: person.xp * 12 - index * 120 })),
};

function RankMarker({ place }: { place: number }) {
  if (place > 3) {
    return <span className="w-8 text-center text-sm font-extrabold tabular-nums text-slate-500">{place}</span>;
  }

  const medalColor = {
    1: { fill: '#facc15', ribbon: '#eab308', stroke: '#ca8a04' },
    2: { fill: '#cbd5e1', ribbon: '#94a3b8', stroke: '#64748b' },
    3: { fill: '#fdba74', ribbon: '#f97316', stroke: '#c2410c' },
  }[place as 1 | 2 | 3];

  return (
    <span className="flex h-8 w-8 items-center justify-center" aria-label={`Hạng ${place}`}>
      <svg aria-hidden="true" viewBox="0 0 32 36" className="h-8 w-7 drop-shadow-sm">
        <path d="M8 19 7 34l9-5 9 5-1-15" fill={medalColor.ribbon} />
        <circle cx="16" cy="13" r="11" fill={medalColor.fill} stroke={medalColor.stroke} strokeWidth="2" />
        <text x="16" y="17" textAnchor="middle" fontSize="12" fontWeight="800" fill={medalColor.stroke}>
          {place}
        </text>
      </svg>
    </span>
  );
}

function ChampionMedal({ person, place }: { person: Rank; place: 1 | 2 | 3 }) {
  const palette = {
    1: { ring: 'from-yellow-200 via-amber-400 to-yellow-700', face: 'bg-gradient-to-br from-yellow-200 to-amber-500', text: 'text-amber-950', label: 'HẠNG NHẤT' },
    2: { ring: 'from-slate-100 via-slate-300 to-slate-500', face: 'bg-gradient-to-br from-slate-100 to-slate-400', text: 'text-slate-700', label: 'HẠNG NHÌ' },
    3: { ring: 'from-orange-200 via-orange-400 to-orange-700', face: 'bg-gradient-to-br from-orange-200 to-orange-500', text: 'text-orange-950', label: 'HẠNG BA' },
  }[place];

  return (
    <article className={`flex flex-col items-center ${place === 1 ? 'order-2 -translate-y-2 sm:-translate-y-5' : place === 2 ? 'order-1' : 'order-3'}`}>
      <div className="relative mb-[-10px] flex h-16 w-16 justify-center gap-1 sm:h-20 sm:w-20">
        <span className="h-16 w-3 rotate-[-10deg] rounded-b-md bg-gradient-to-b from-blue-900 to-blue-500 sm:h-20 sm:w-4" />
        <span className="h-16 w-3 rotate-[10deg] rounded-b-md bg-gradient-to-b from-blue-900 to-blue-500 sm:h-20 sm:w-4" />
      </div>
      <div className={`relative flex aspect-square w-28 items-center justify-center rounded-full bg-gradient-to-br p-2 shadow-[0_12px_24px_rgba(15,23,42,0.3)] sm:w-36 ${palette.ring}`}>
        <div className={`flex h-full w-full items-center justify-center rounded-full border-4 border-white/50 ${palette.face}`}>
          <div className={`flex h-16 w-16 items-center justify-center rounded-full border-2 border-black/10 text-lg font-black sm:h-20 sm:w-20 sm:text-xl ${palette.text}`}>
            {person.initials}
          </div>
        </div>
        <span className={`absolute -bottom-2 rounded-full bg-white px-2.5 py-1 text-[10px] font-black tracking-wider shadow-md ${palette.text}`}>{place}</span>
      </div>
      <div className="mt-5 text-center">
        <p className="text-[10px] font-black tracking-[0.18em] text-white/70">{palette.label}</p>
        <h3 className="mt-1 max-w-[150px] truncate text-sm font-black text-white sm:text-base">{person.name}</h3>
        <p className="mt-1 text-xs font-bold text-cyan-100">{person.xp.toLocaleString('vi-VN')} XP</p>
      </div>
    </article>
  );
}

export function AchievementsPage() {
  const [period, setPeriod] = useState('Tuần này');
  const { data: me } = useMe();
  const currentUserName = me?.name ?? 'Bạn';
  const leaderboardQuery = useLeaderboardQuery();
  const leaderboard = leaderboardQuery.data;

  // Use dynamic rankings from backend if available, fallback to mock list
  const dynamicWeeklyRanking: Rank[] = leaderboard?.rankings?.length
    ? leaderboard.rankings.map((r) => {
        const isCurrent = r.user_id === me?.id || r.user_name === currentUserName;
        return {
          name: isCurrent ? currentUserName : r.user_name,
          school: isCurrent ? 'Học viên SoftSkill AI' : 'Học viên',
          xp: r.xp_this_week,
          initials: (r.user_name || 'HV').slice(0, 2).toUpperCase(),
          color: isCurrent ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700',
        };
      })
    : weeklyRanking;

  const currentRankings: Record<string, Rank[]> = {
    'Tuần này': dynamicWeeklyRanking,
    'Tháng này': dynamicWeeklyRanking.map((person, index) => ({ ...person, xp: person.xp * 4 - index * 35 })),
    'Tất cả': dynamicWeeklyRanking.map((person, index) => ({ ...person, xp: person.xp * 12 - index * 120 })),
  };

  const ranking = currentRankings[period] ?? dynamicWeeklyRanking;
  const topThree = [ranking[1] ?? ranking[0], ranking[0], ranking[2] ?? ranking[0]];

  return (
    <StudentPageLayout active="/achievements" title="Thành tích & Vinh danh" maxWidth="max-w-none">
      <div className="-mx-2 w-[calc(100%+1rem)] pb-10 sm:-mx-3 sm:w-[calc(100%+1.5rem)] lg:-mx-4 lg:w-[calc(100%+2rem)]">
        <section className="rounded-3xl border border-slate-200/90 bg-white shadow-[0_18px_45px_rgba(30,64,175,0.08)] overflow-hidden">
          <header className="relative isolate overflow-hidden bg-gradient-to-br from-[#061b52] via-[#0756c9] to-[#0cb5b2] px-4 pb-10 pt-8 text-center sm:px-8 sm:pt-10">
            <div className="pointer-events-none absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_20%_20%,white_0,transparent_25%),radial-gradient(circle_at_80%_10%,#67e8f9_0,transparent_25%)]" />
            <div className="relative">
              <p className="flex items-center justify-center gap-1.5 text-xs font-black uppercase tracking-[0.18em] text-cyan-100">
                <Trophy className="size-4 text-yellow-300" /> Vinh danh thành tích
              </p>
              <h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-5xl">TOP 3 HỌC VIÊN XUẤT SẮC</h1>
              <p className="mx-auto mt-2 max-w-xl text-xs font-medium text-blue-100 sm:text-sm">Những người dẫn đầu bảng xếp hạng với nỗ lực luyện tập nổi bật trong {period.toLowerCase()}.</p>
              <div className="mt-8 flex items-end justify-center gap-3 sm:gap-10">
                {topThree.map((person, index) => (
                  <ChampionMedal key={`${person.name}-${index}`} person={person} place={([2, 1, 3] as const)[index]} />
                ))}
              </div>
            </div>
          </header>

          {/* Leaderboard Controls (Tabs) */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 sm:px-7 bg-slate-50/50">
            <div>
              <h2 className="text-base font-bold text-[#18345d]">Thứ hạng giải đấu</h2>
              <p className="text-xs text-slate-500">Cập nhật theo XP đạt được qua các bài luyện tập</p>
            </div>

            <Tabs value={period} onValueChange={setPeriod}>
              <TabsList className="bg-slate-200/70 p-1 rounded-xl h-auto">
                {Object.keys(rankings).map((name) => (
                  <TabsTrigger
                    key={name}
                    value={name}
                    className="rounded-lg px-3 py-1.5 text-xs font-bold data-active:bg-white data-active:text-blue-700 data-active:shadow-2xs"
                  >
                    {name}
                  </TabsTrigger>
                ))}
              </TabsList>
            </Tabs>
          </div>

          {/* Ranking List with Zones */}
          <div className="space-y-1.5 px-3 py-3 sm:px-6" aria-label="Bảng xếp hạng">
            {ranking.map((person, index) => {
              const place = index + 1;
              const isCurrentUser = person.name === currentUserName;
              const isPromotion = place <= 3;
              const isRelegation = place >= 8;

              return (
                <div
                  key={person.name}
                  className={`flex items-center gap-3 rounded-2xl px-3 py-3 transition sm:px-4 ${
                    isCurrentUser
                      ? 'bg-blue-50 ring-2 ring-blue-500/30'
                      : index % 2 === 0
                        ? 'bg-slate-50/80'
                        : 'bg-white'
                  }`}
                >
                  <RankMarker place={place} />
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-extrabold shadow-2xs ${person.color}`}
                  >
                    {person.initials}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="truncate text-sm font-bold text-slate-800">{person.name}</p>
                      {isCurrentUser && (
                        <Badge className="bg-blue-600 text-white text-[9px] px-1.5 py-0 font-extrabold uppercase">
                          Bạn
                        </Badge>
                      )}
                      {isPromotion && (
                        <Badge variant="outline" className="text-[9px] px-1.5 py-0 text-emerald-700 bg-emerald-50 border-emerald-200 hidden sm:inline-flex">
                          Thăng hạng
                        </Badge>
                      )}
                      {isRelegation && (
                        <Badge variant="outline" className="text-[9px] px-1.5 py-0 text-rose-700 bg-rose-50 border-rose-200 hidden sm:inline-flex">
                          Nguy cơ
                        </Badge>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400 font-medium">{person.school}</p>
                  </div>
                  <span className="shrink-0 text-sm font-black tabular-nums text-[#18345d]">
                    {person.xp.toLocaleString('vi-VN')} <span className="text-xs font-semibold text-slate-400">XP</span>
                  </span>
                </div>
              );
            })}
          </div>

        </section>
      </div>
    </StudentPageLayout>
  );
}
