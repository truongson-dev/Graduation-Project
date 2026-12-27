import { useId } from 'react';

const TIER_MATERIALS: Record<string, { file: string; logo: string }> = {
  Đồng: { file: 'bronze', logo: '#b96e42' },
  Bạc: { file: 'silver', logo: '#8395a1' },
  Vàng: { file: 'gold', logo: '#cb9c31' },
  'Lam Ngọc': { file: 'turquoise', logo: '#149ca6' },
  'Hồng Ngọc': { file: 'ruby', logo: '#b62950' },
  'Ngọc Lục Bảo': { file: 'emerald', logo: '#138b65' },
  'Thạch Anh Tím': { file: 'amethyst', logo: '#8351b6' },
  'Ngọc Trai': { file: 'pearl', logo: '#9b8597' },
  'Hắc Diệu Thạch': { file: 'obsidian', logo: '#465269' },
  'Kim Cương': { file: 'diamond', logo: '#599aba' },
};

function logoColorMatrix(hex: string) {
  const rgb = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
  return [...rgb.map((value) => `${1 - value} 0 0 0 ${value}`), '0 0 0 1 0'].join(' ');
}

export function TournamentBadge({ tier, className = '' }: { tier: string; className?: string }) {
  const id = useId();
  const material = TIER_MATERIALS[tier] ?? TIER_MATERIALS.Đồng;

  return (
    <svg
      role="img"
      aria-label={`Huy hiệu ${tier}`}
      viewBox="0 0 100 112.5"
      className={`block shrink-0 overflow-visible ${className}`}
    >
      <defs>
        <filter
          id={`${id}-logo`}
          colorInterpolationFilters="sRGB"
          x="-30%"
          y="-30%"
          width="160%"
          height="160%"
        >
          <feColorMatrix type="matrix" values={logoColorMatrix(material.logo)} />
          <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodColor="#231918" floodOpacity=".65" />
        </filter>
      </defs>
      <image href={`/tournament-materials/${material.file}.webp`} width="100" height="112.5" />
      <image
        href="/softskill-emblem.png"
        x="29"
        y="30"
        width="42"
        height="44"
        preserveAspectRatio="xMidYMid meet"
        filter={`url(#${id}-logo)`}
      />
    </svg>
  );
}
