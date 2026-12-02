import { useLandingI18n } from '../../i18n';
import { SparkleThin } from '../LandingIcons';

const PILL_POSITIONS = [
  'left-[14.8%] top-[32%]',
  'left-[7%] top-[47%]',
  'left-[50.4%] top-[28.1%]',
  'left-[73.4%] top-[43.7%]',
  'left-[64%] top-[57.6%]',
  'left-[31.6%] top-[65.3%]',
];

const PILL_SPARKLES = [
  'text-[#7fdde0]',
  'text-brand-blue',
  'text-yellow-400',
  'text-[#9db8ee]',
  'text-brand-blue',
  'text-[#7fdde0]',
];

type Point = [number, number];

const DOTTED_LINES: Point[][] = [
  [
    [-60, 445],
    [0, 392],
    [45, 335],
    [100, 265],
    [135, 238],
    [148, 237],
  ],
  [
    [170, 270],
    [172, 300],
    [177, 335],
    [186, 356],
    [210, 356],
    [245, 340],
    [275, 325],
    [300, 298],
    [325, 262],
    [345, 240],
    [365, 232],
    [377, 245],
    [381, 285],
    [380, 340],
    [372, 385],
    [356, 425],
    [343, 478],
  ],
  [
    [300, 525],
    [278, 543],
    [252, 545],
    [237, 530],
    [232, 500],
    [236, 470],
    [244, 438],
    [262, 412],
    [290, 372],
    [320, 315],
    [350, 262],
    [385, 226],
    [420, 205],
    [450, 198],
    [480, 191],
    [510, 190],
    [530, 196],
    [548, 208],
  ],
  [
    [610, 200],
    [650, 193],
    [690, 190],
    [715, 194],
    [727, 205],
    [733, 225],
    [728, 248],
    [718, 280],
    [708, 310],
    [700, 328],
  ],
  [
    [682, 365],
    [676, 385],
    [672, 405],
    [678, 425],
    [690, 431],
    [706, 428],
    [740, 414],
    [780, 384],
    [815, 348],
    [832, 330],
    [852, 303],
    [880, 265],
    [920, 215],
  ],
  [
    [557, 250],
    [555, 272],
    [540, 302],
    [518, 328],
    [492, 346],
    [470, 350],
    [462, 335],
    [464, 310],
    [476, 285],
    [497, 262],
    [514, 250],
  ],
];

function smoothPath(pts: Point[]): string {
  let d = `M${pts[0][0]} ${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  return d;
}

export function AboutGain() {
  const { t } = useLandingI18n();
  const pills = (t('about.gain.pills') || []) as string[];

  return (
    <section className="relative overflow-hidden px-6 py-20">
      {/* Mobile */}
      <div className="lg:hidden">
        <h2 className="font-display text-ink-1 text-center text-4xl font-medium">
          {t('about.gain.title')}
        </h2>
        <ul className="mt-10 flex flex-wrap justify-center gap-3">
          {pills.map((pill, i) => (
            <li
              key={pill}
              className="border-primary flex items-center gap-2 rounded-full border-2 bg-white px-5 py-2.5 text-sm font-medium uppercase"
            >
              <SparkleThin className={`h-4 w-4 ${PILL_SPARKLES[i]}`} />
              {pill}
            </li>
          ))}
        </ul>
      </div>

      {/* Desktop */}
      <div className="@container relative mx-auto hidden aspect-[899/743] max-w-[1000px] lg:block">
        <div
          className="absolute top-[16%] left-[-4%] h-[52%] w-[46%] rounded-full bg-[#bfeae6]/80 blur-3xl"
          aria-hidden
        />
        <div
          className="absolute top-[34%] left-[52%] h-[48%] w-[44%] rounded-full bg-[#bfeae6]/80 blur-3xl"
          aria-hidden
        />
        <svg
          viewBox="0 0 899 743"
          className="absolute inset-0 h-full w-full overflow-visible"
          fill="none"
          aria-hidden
        >
          <g stroke="#b5d3f0" strokeWidth="2" strokeDasharray="2 5" strokeLinecap="round">
            {DOTTED_LINES.map((pts) => (
              <path key={pts[0].join()} d={smoothPath(pts)} />
            ))}
          </g>
        </svg>

        <SparkleThin className="text-brand-blue absolute top-[55.7%] left-[24.1%] h-[5.3cqw] w-[5.3cqw] [&_path]:stroke-[4]" />
        <SparkleThin className="text-brand-blue absolute top-[28.9%] left-[80%] h-[3.1cqw] w-[3.1cqw]" />
        <h2 className="font-display absolute top-[45%] left-0 w-full text-center text-[4.4cqw] leading-none font-medium text-[#222]">
          {t('about.gain.title')}
        </h2>
        {pills.map((pill, i) => (
          <span
            key={pill}
            className={`text-ink-1 border-primary absolute flex h-[4.3cqw] items-center gap-[1cqw] rounded-full border-[0.25cqw] bg-white px-[2.2cqw] text-[1.7cqw] font-medium whitespace-nowrap uppercase ${PILL_POSITIONS[i]}`}
          >
            <SparkleThin className={`h-[2cqw] w-[2cqw] ${PILL_SPARKLES[i]}`} />
            {pill}
          </span>
        ))}
      </div>
    </section>
  );
}
