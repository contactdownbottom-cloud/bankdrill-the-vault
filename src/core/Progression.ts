import { MISSIONS, WEAPONS, type CharacterId, type SaveData, type WeaponId } from './types';

export type UpgradeId = 'health' | 'armor' | 'ammo';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  baseCost: number;
}

export interface MissionResult {
  success: boolean;
  missionId: number;
  title: string;
  location: string;
  score: number;
  rank: string;
  currencyAwarded: number;
  currencyTotal: number;
  remainingTime: number;
  rescued: number;
  goldRecovered: number;
  wavesCleared: number;
  waveTotal: number;
  lines: { label: string; value: number }[];
  unlockedNext: number | null;
  campaignComplete: boolean;
  reason?: string;
}

export const UPGRADES: UpgradeDef[] = [
  { id: 'health', name: 'Trauma Plates', description: '+10 maximum health per rank.', maxLevel: 5, baseCost: 400 },
  { id: 'armor', name: 'Ballistic Weave', description: '+8 maximum armor per rank.', maxLevel: 5, baseCost: 350 },
  { id: 'ammo', name: 'Reserve Magazines', description: '+20 reserve ammunition per rank.', maxLevel: 5, baseCost: 300 },
];

export function upgradeLevel(save: SaveData, id: UpgradeId): number {
  return Math.max(0, Math.min(5, save.upgrades[id] ?? 0));
}

export function upgradeCost(save: SaveData, id: UpgradeId): number {
  const def = UPGRADES.find((u) => u.id === id);
  if (!def) return 0;
  return def.baseCost * (upgradeLevel(save, id) + 1);
}

export function maxHealth(save: SaveData): number {
  return 100 + upgradeLevel(save, 'health') * 10;
}

export function maxArmor(save: SaveData): number {
  return 40 + upgradeLevel(save, 'armor') * 8;
}

export function canBuyUpgrade(save: SaveData, id: UpgradeId): boolean {
  const def = UPGRADES.find((u) => u.id === id);
  if (!def) return false;
  return upgradeLevel(save, id) < def.maxLevel && save.currency >= upgradeCost(save, id);
}

export function buyUpgrade(save: SaveData, id: UpgradeId): boolean {
  if (!canBuyUpgrade(save, id)) return false;
  save.currency -= upgradeCost(save, id);
  save.upgrades[id] = upgradeLevel(save, id) + 1;
  return true;
}

export function campaignProgress(save: SaveData): {
  completed: number;
  total: number;
  unlocked: number;
  percent: number;
  bestScore: number;
  ranks: string[];
} {
  const completed = save.campaignCompleted.length;
  const bestScore = Object.values(save.scores).reduce((sum, n) => sum + n, 0);
  return {
    completed,
    total: MISSIONS.length,
    unlocked: save.campaignUnlocked,
    percent: Math.round((completed / MISSIONS.length) * 100),
    bestScore,
    ranks: MISSIONS.map((m) => save.missionRanks[m.key] ?? (save.campaignCompleted.includes(m.id) ? 'C' : '—')),
  };
}

export function rankFromMissionScore(score: number, remainingTime: number, timeLimit: number): string {
  const timeRatio = timeLimit > 0 ? remainingTime / timeLimit : 0;
  if (score >= 1800 && timeRatio > 0.35) return 'S';
  if (score >= 1400) return 'A';
  if (score >= 1000) return 'B';
  if (score >= 600) return 'C';
  return 'D';
}

export function currencyForMissionRank(rank: string, score: number): number {
  const base = rank === 'S' ? 1600 : rank === 'A' ? 1200 : rank === 'B' ? 850 : rank === 'C' ? 550 : 300;
  return base + Math.floor(score / 12);
}

export function characterRole(id: CharacterId): string {
  return id === 'guardOne'
    ? 'Athletic operative. Precision Focus and Tactical Dash.'
    : 'Heavy armored operative. Ballistic Shield Overdrive and Heavy Suppression.';
}

export function weaponSummary(id: WeaponId): string {
  const w = WEAPONS[id];
  return `${w.name} · ${w.magSize} mag · ${w.damage} dmg`;
}

export function resetCampaignProgress(save: SaveData): void {
  save.campaignUnlocked = 1;
  save.campaignCompleted = [];
  save.scores = {};
  save.missionRanks = {};
  save.currency = 0;
  save.upgrades = { health: 0, armor: 0, ammo: 0 };
}
