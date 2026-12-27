import { Heart, Send, Star, UserPlus } from 'lucide-react';
import { useLandingI18n } from '../i18n';

type Tile = { tile: string; photo: string; src: string };
type Badge = { position: string; color: string; Icon: typeof Send };

const TILES: Tile[] = [
  {
    tile: 'left-0 top-[50.2%] h-[30.8%] w-[22%]',
    photo: 'h-[121%] bottom-0',
    src: '/student-4.png',
  },
  {
    tile: 'left-[22%] top-[11%] h-[39.2%] w-[27.9%]',
    photo: 'h-[126%] bottom-0',
    src: '/student-5.png',
  },
  {
    tile: 'left-[50.1%] top-[50.2%] h-[39.2%] w-[28%]',
    photo: 'h-[134%] -bottom-[11%]',
    src: '/student-6.png',
  },
  {
    tile: 'left-[77.9%] top-[19.4%] h-[30.8%] w-[22.1%]',
    photo: 'h-[134%] -bottom-[9%]',
    src: '/student-7.png',
  },
];

const BADGES: Badge[] = [
  { position: 'left-[17.6%] top-0', color: 'bg-brand-100 text-gray-700', Icon: Send },
  { position: 'left-[60.8%] top-[11.5%]', color: 'bg-[#fff3c4] text-gray-700', Icon: UserPlus },
  { position: 'left-[27.9%] top-[86.8%]', color: 'bg-aqua-100 text-gray-700', Icon: Star },
  { position: 'left-[78%] top-[89.9%]', color: 'bg-brand-100 text-gray-700', Icon: Heart },
];

export function LandingStudentsStat() {
  const { t } = useLandingI18n();

  return (
    <div className="mt-24 flex flex-col items-center gap-10 sm:mt-40 sm:flex-row sm:justify-between">
      <div className="text-center sm:text-left">
        <div className="font-display text-brand-blue text-7xl leading-none font-medium tracking-tight sm:text-[88px]">
          {t('home:programOutcomes.stats.value')}
        </div>
        <div className="text-ink-1 mt-4 text-xl font-medium sm:ml-2">
          {t('home:programOutcomes.stats.label')}
        </div>
      </div>

      <div className="relative aspect-[567/227] w-full max-w-[567px] sm:w-[63%]" aria-hidden>
        {TILES.map((item) => (
          <div
            key={item.tile}
            className={`absolute rounded-lg bg-brand-100 [clip-path:inset(-100%_0_0_0)] ${item.tile}`}
          >
            <img
              src={item.src}
              loading="lazy"
              decoding="async"
              alt=""
              className={`absolute left-1/2 w-auto max-w-none -translate-x-1/2 ${item.photo}`}
            />
          </div>
        ))}
        {BADGES.map(({ position, color, Icon }) => (
          <span
            key={position}
            className={`absolute flex aspect-square w-[4.4%] items-center justify-center rounded-md ${color} ${position}`}
          >
            <Icon className="h-[55%] w-[55%]" strokeWidth={1.5} />
          </span>
        ))}
      </div>
    </div>
  );
}
