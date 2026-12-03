export interface TournamentTier {
  name: string;
  column: number;
  row: number;
}

export const TOURNAMENT_TIERS: TournamentTier[] = [
  { name: 'Đồng', column: 0, row: 0 },
  { name: 'Bạc', column: 1, row: 0 },
  { name: 'Vàng', column: 2, row: 0 },
  { name: 'Lam Ngọc', column: 3, row: 0 },
  { name: 'Hồng Ngọc', column: 4, row: 0 },
  { name: 'Ngọc Lục Bảo', column: 0, row: 1 },
  { name: 'Thạch Anh Tím', column: 1, row: 1 },
  { name: 'Ngọc Trai', column: 2, row: 1 },
  { name: 'Hắc Diệu Thạch', column: 3, row: 1 },
  { name: 'Kim Cương', column: 4, row: 1 },
];

export function getTierSpriteMeta(tierName?: string | null): TournamentTier {
  return (
    TOURNAMENT_TIERS.find((tier) => tier.name === tierName) ??
    TOURNAMENT_TIERS[0]
  );
}

export const CURRENT_TOURNAMENT = {
  tier: 'Đồng',
  tierColumn: 0,
  tierRow: 0,
  daysRemaining: 7,
} as const;
