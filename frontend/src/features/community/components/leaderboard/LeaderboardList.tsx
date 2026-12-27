import { useId } from 'react';
import { Link } from 'react-router';
import { ArrowDown, ArrowRight, ArrowUp, Trophy } from 'lucide-react';
import { UserAvatar } from '@/components/layout/UserAvatar';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/core/utils/cn';
import { getZoneStatus, type LeaderboardEntry, type LeaderboardPeriod } from './leaderboardData';

const MEDAL_PALETTES = {
  1: {
    label: 'Huy chương vàng hạng 1',
    highlight: '#fff9db',
    light: '#ffe9a3',
    mid: '#e8b84c',
    deep: '#ad6816',
    shadow: '#92601f',
    logo: '#b88624',
  },
  2: {
    label: 'Huy chương bạc hạng 2',
    highlight: '#faffff',
    light: '#e1edf2',
    mid: '#a9bec9',
    deep: '#718b99',
    shadow: '#58717f',
    logo: '#778b99',
  },
  3: {
    label: 'Huy chương đồng hạng 3',
    highlight: '#fff2e4',
    light: '#f7c5a5',
    mid: '#d58b62',
    deep: '#9a4f2f',
    shadow: '#824127',
    logo: '#b66b42',
  },
} as const;

function RankMedal({
  place,
  className = '',
  decorative = false,
}: {
  place: 1 | 2 | 3;
  className?: string;
  decorative?: boolean;
}) {
  const palette = MEDAL_PALETTES[place];
  const id = useId();
  const logoRgb = [1, 3, 5].map(
    (index) => parseInt(palette.logo.slice(index, index + 2), 16) / 255,
  );
  const logoMatrix = [...logoRgb.map((value) => `${1 - value} 0 0 0 ${value}`), '0 0 0 1 0'].join(
    ' ',
  );
  const outline =
    'M44 4 Q50 0 56 4 L91 24 Q97 28 97 35 V70 Q97 77 91 81 L56 101 Q50 105 44 101 L9 81 Q3 77 3 70 V35 Q3 28 9 24Z';
  const inset =
    'M45 15 Q50 12 55 15 L81 30 Q87 33 87 39 V65 Q87 71 81 74 L55 89 Q50 92 45 89 L19 74 Q13 71 13 65 V39 Q13 33 19 30Z';

  return (
    <span
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : palette.label}
      aria-hidden={decorative ? true : undefined}
      className={`inline-flex h-10 w-10 shrink-0 items-center justify-center ${className}`}
    >
      <svg viewBox="0 0 100 108" className="size-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id={`${id}-rim`} x1="0.15" y1="0" x2=".85" y2="1">
            <stop stopColor={palette.highlight} />
            <stop offset=".52" stopColor={palette.light} />
            <stop offset="1" stopColor={palette.mid} />
          </linearGradient>
          <linearGradient id={`${id}-bevel`} x1="0" y1="0" x2=".9" y2="1">
            <stop stopColor={palette.deep} />
            <stop offset=".36" stopColor={palette.light} />
            <stop offset="1" stopColor={palette.highlight} />
          </linearGradient>
          <linearGradient id={`${id}-face`} x1=".35" y1="0" x2=".7" y2="1">
            <stop stopColor={palette.light} />
            <stop offset=".45" stopColor={palette.mid} />
            <stop offset="1" stopColor={palette.deep} />
          </linearGradient>
          <linearGradient id={`${id}-trophy`} x1=".15" y1="0" x2=".9" y2="1">
            <stop stopColor={palette.highlight} />
            <stop offset=".52" stopColor={palette.light} />
            <stop offset="1" stopColor={palette.mid} />
          </linearGradient>
          <clipPath id={`${id}-outline`}>
            <path d={outline} />
          </clipPath>
          <filter
            id={`${id}-raised`}
            x="-40%"
            y="-40%"
            width="180%"
            height="190%"
            colorInterpolationFilters="sRGB"
          >
            <feDropShadow
              dx="1.5"
              dy="3"
              stdDeviation="2"
              floodColor={palette.shadow}
              floodOpacity=".62"
            />
          </filter>
          <filter
            id={`${id}-logo`}
            colorInterpolationFilters="sRGB"
            x="-30%"
            y="-30%"
            width="160%"
            height="160%"
          >
            <feColorMatrix type="matrix" values={logoMatrix} />
            <feDropShadow
              dx="0"
              dy=".8"
              stdDeviation=".8"
              floodColor={palette.shadow}
              floodOpacity=".55"
            />
          </filter>
        </defs>
        <path d={outline} transform="translate(0 3)" fill={palette.deep} />
        <path d={outline} fill={`url(#${id}-rim)`} stroke={palette.highlight} strokeWidth="1.3" />
        <path d={inset} fill={`url(#${id}-bevel)`} stroke={palette.highlight} strokeWidth=".8" />
        <path
          d="M47 21 Q50 19 53 21 L79 36 Q81 37 81 42 V63 Q81 67 78 69 L53 84 Q50 86 47 84 L22 69 Q19 67 19 63 V42 Q19 38 23 36Z"
          fill={`url(#${id}-face)`}
        />
        <g filter={`url(#${id}-raised)`}>
          <path
            d="M34 36 H28 Q24 36 25 41 Q27 55 38 57 M66 36 H72 Q76 36 75 41 Q73 55 62 57"
            fill="none"
            stroke={`url(#${id}-trophy)`}
            strokeWidth="6"
            strokeLinecap="round"
          />
          <path d="M46 60 H54 V73 H46Z" fill={palette.mid} />
          <path d="M40 70 H60 Q64 70 64 75 V76 H36 V75 Q36 70 40 70Z" fill={`url(#${id}-trophy)`} />
          <rect x="33" y="75" width="34" height="6" rx="2" fill={`url(#${id}-trophy)`} />
          <path
            d="M33 32 H67 V45 C67 59 60 65 50 67 C40 65 33 59 33 45Z"
            fill={`url(#${id}-trophy)`}
            stroke={palette.highlight}
            strokeOpacity=".8"
            strokeWidth=".7"
          />
          <rect
            x="30.5"
            y="29"
            width="39"
            height="6.5"
            rx="3.25"
            fill={`url(#${id}-rim)`}
            stroke={palette.highlight}
            strokeWidth=".8"
          />
          <image
            href="/softskill-emblem.png"
            x="39"
            y="39"
            width="22"
            height="23"
            preserveAspectRatio="xMidYMid meet"
            filter={`url(#${id}-logo)`}
          />
        </g>
        <g clipPath={`url(#${id}-outline)`}>
          <path d="M-5 0 H104 V32 L-5 86Z" fill="white" opacity=".13" />
          <path
            d="M27 23 l1.4 4.2 4.2 1.4-4.2 1.4-1.4 4.2-1.4-4.2-4.2-1.4 4.2-1.4Z"
            fill="white"
            opacity=".92"
          />
          <path
            d="M74 63 l1.2 3.4 3.4 1.2-3.4 1.2-1.2 3.4-1.2-3.4-3.4-1.2 3.4-1.2Z"
            fill="white"
            opacity=".85"
          />
        </g>
      </svg>
    </span>
  );
}

function getRankNumberClass(rank: number, isWeekly: boolean): string {
  if (isWeekly && rank >= 8) return 'text-rose-700';
  return 'text-[#286669]';
}

interface LeaderboardListProps {
  entries: LeaderboardEntry[];
  period: LeaderboardPeriod;
  isLoading?: boolean;
  isRefreshing?: boolean;
  pinnedCurrentUser?: LeaderboardEntry | null;
}

export function LeaderboardListSkeleton() {
  return (
    <div className="space-y-2.5 p-4 sm:p-5" aria-label="Đang tải bảng xếp hạng">
      {[1, 2, 3, 4, 5, 6, 7].map((row) => (
        <Skeleton key={row} className="h-14 w-full rounded-2xl" />
      ))}
    </div>
  );
}

function LeaderboardRow({
  entry,
  isWeeklyTournament,
}: {
  entry: LeaderboardEntry;
  isWeeklyTournament: boolean;
}) {
  const zone = getZoneStatus(entry.rank);
  const isRelegation = isWeeklyTournament && zone === 'relegation';
  const isTopThree = entry.rank >= 1 && entry.rank <= 3;

  return (
    <div
      className={cn(
        'group flex items-center gap-2.5 rounded-xl px-2 py-2.5 transition-colors sm:gap-3.5 sm:px-4',
        entry.isCurrentUser
          ? isRelegation
            ? 'border border-rose-300/70 bg-rose-50/70'
            : 'border border-brand-600/30 bg-white/65'
          : 'border border-transparent hover:bg-white/50',
      )}
    >
      {/* Medal for Top 1-3 or Rank Number */}
      <div className="flex w-7 shrink-0 items-center justify-center sm:w-9">
        {isTopThree ? (
          <RankMedal place={entry.rank as 1 | 2 | 3} />
        ) : (
          <span
            className={cn(
              'font-display text-[15px] font-bold tabular-nums',
              getRankNumberClass(entry.rank, isWeeklyTournament),
            )}
          >
            {entry.rank}
          </span>
        )}
      </div>

      {/* Avatar */}
      <UserAvatar
        avatarUrl={entry.avatarUrl}
        name={entry.name}
        initials={entry.initials}
        color={entry.avatarColor}
        size="h-9 w-9 shrink-0 sm:h-11 sm:w-11"
      />

      {/* Name + Subtle Meta */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          {entry.username || entry.isCurrentUser ? (
            <Link
              to={entry.username ? `/profile/${encodeURIComponent(entry.username)}` : '/profile'}
              className={cn(
                'truncate text-sm font-semibold transition-colors sm:text-[15px] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40 rounded',
                entry.isCurrentUser && isRelegation
                  ? 'text-rose-600'
                  : 'text-[#173e40] hover:text-brand-700',
              )}
            >
              {entry.name}
            </Link>
          ) : (
            <p
              className={cn(
                'truncate text-sm font-semibold sm:text-[15px]',
                entry.isCurrentUser && isRelegation ? 'text-rose-700' : 'text-[#173e40]',
              )}
            >
              {entry.name}
            </p>
          )}

          {entry.isCurrentUser && (
            <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">
              Bạn
            </span>
          )}
        </div>
        {entry.subtitle && (
          <p className="mt-0.5 truncate text-xs text-[#456669]">{entry.subtitle}</p>
        )}
      </div>

      {/* XP Score */}
      <div
        className={cn(
          'shrink-0 rounded-lg bg-white/65 px-2 py-1 text-right font-display text-sm font-semibold tabular-nums sm:text-[15px]',
          entry.isCurrentUser && isRelegation ? 'text-rose-700' : 'text-[#145b5e]',
        )}
      >
        {entry.xp.toLocaleString('vi-VN')} XP
      </div>
    </div>
  );
}

function LeaderboardPodium({ entries }: { entries: LeaderboardEntry[] }) {
  const places = [2, 1, 3] as const;

  return (
    <div className="leaderboard-podium" aria-label="Bục vinh danh Top 3">
      {places.map((place) => {
        const entry = entries.find((item) => item.rank === place);
        return (
          <div className="leaderboard-podium-place" data-place={place} key={place}>
            <div className={cn('leaderboard-podium-card', !entry && 'leaderboard-podium-vacant')}>
              <RankMedal
                place={place}
                decorative={!entry}
                className={`leaderboard-podium-medal ${!entry ? 'opacity-70' : ''}`}
              />
              {entry ? (
                <>
                  {entry.username || entry.isCurrentUser ? (
                    <Link
                      to={
                        entry.username
                          ? `/profile/${encodeURIComponent(entry.username)}`
                          : '/profile'
                      }
                      title={entry.name}
                      className="leaderboard-podium-name hover:underline focus-visible:outline-2 focus-visible:outline-brand-600"
                    >
                      {entry.name}
                    </Link>
                  ) : (
                    <p className="leaderboard-podium-name" title={entry.name}>
                      {entry.name}
                    </p>
                  )}
                  {entry.isCurrentUser && (
                    <span className="rounded-full bg-brand-700 px-2 py-0.5 text-[10px] font-semibold text-white">
                      Bạn
                    </span>
                  )}
                  <span className="leaderboard-podium-xp">
                    {entry.xp.toLocaleString('vi-VN')} XP
                  </span>
                </>
              ) : (
                <>
                  <p className="text-xs font-medium text-[#436768] sm:text-sm">Chưa có học viên</p>
                  <span className="text-sm font-semibold text-[#527a78]">—</span>
                </>
              )}
            </div>
            <div className="leaderboard-podium-base">
              <span className="relative z-10 font-display text-xl font-bold tabular-nums sm:text-2xl">
                #{place}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function LeaderboardList({
  entries,
  period,
  isLoading = false,
  isRefreshing = false,
  pinnedCurrentUser = null,
}: LeaderboardListProps) {
  if (isLoading) {
    return <LeaderboardListSkeleton />;
  }

  const isWeeklyTournament = period === 'Tuần này';
  const podiumEntries = entries.filter((entry) => entry.rank >= 1 && entry.rank <= 3);
  const remainingEntries = entries.filter((entry) => entry.rank > 3 || entry.rank < 1);
  const showPromotionZone =
    isWeeklyTournament && podiumEntries.length > 0 && remainingEntries.length > 0;
  const firstRelegationIndex = isWeeklyTournament
    ? remainingEntries.findIndex((entry) => entry.rank >= 8)
    : -1;

  return (
    <div
      className={cn(
        'flex min-h-0 flex-1 flex-col px-3 pb-4 sm:px-6 sm:pb-6 transition-opacity',
        isRefreshing && 'opacity-70',
      )}
      aria-label="Danh sách thứ hạng"
    >
      {entries.length === 0 ? (
        <div className="leaderboard-glass-list flex flex-1 flex-col items-center justify-center px-4 py-10 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/75 text-[#397473]">
            <Trophy className="size-6 stroke-[1.75]" aria-hidden="true" />
          </div>
          <p className="font-display mt-3 text-base font-semibold text-[#173e40]">
            Chưa có dữ liệu xếp hạng trong kỳ này
          </p>
          <p className="mt-1 max-w-md text-sm text-[#385f60]">
            Hoàn thành bài học hoặc phiên luyện thuyết trình AI để ghi nhận điểm XP và dẫn đầu bảng
            đấu.
          </p>
          <Link
            to="/courses"
            className="mt-5 inline-flex h-11 items-center gap-1.5 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground transition hover:bg-primary-2 active:scale-[0.985]"
          >
            <span>Bắt đầu học ngay</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <>
          {podiumEntries.length > 0 && <LeaderboardPodium entries={podiumEntries} />}
          {showPromotionZone && (
            <div className="my-3 flex items-center justify-center gap-2 text-xs font-semibold text-[#146c4b]">
              <ArrowUp className="size-4" aria-hidden="true" />
              Nhóm thăng hạng
            </div>
          )}
          {(remainingEntries.length > 0 || pinnedCurrentUser) && (
            <div className="leaderboard-glass-list space-y-1 p-2 sm:p-3">
              {remainingEntries.length > 0 && (
                <div className="flex items-center justify-between gap-2 px-3 pb-2 pt-1 text-xs font-semibold text-[#365e60]">
                  <span>Xếp hạng</span>
                  <span>Điểm XP</span>
                </div>
              )}
              {remainingEntries.map((entry, index) => (
                <div key={entry.key}>
                  {firstRelegationIndex === index && (
                    <div className="my-3 flex items-center justify-center gap-2 py-1 text-xs font-semibold text-rose-700">
                      <ArrowDown className="size-4" aria-hidden="true" />
                      Nhóm rớt hạng
                    </div>
                  )}
                  <LeaderboardRow entry={entry} isWeeklyTournament={isWeeklyTournament} />
                </div>
              ))}
              {pinnedCurrentUser && (
                <div className="mt-3 border-t border-white/80 pt-3">
                  <p className="mb-1.5 px-2 text-xs font-medium text-[#456669]">
                    Vị trí hiện tại của bạn
                  </p>
                  <LeaderboardRow
                    entry={pinnedCurrentUser}
                    isWeeklyTournament={isWeeklyTournament}
                  />
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
