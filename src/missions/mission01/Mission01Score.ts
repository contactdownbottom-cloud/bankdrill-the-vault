import type { Mission01Debrief, Mission01ScoreLine } from './types';

export function rankFromScore(score: number, bonusCivilians: boolean, bonusSpeed: boolean): Mission01Debrief['rank'] {
  if (score >= 5200 && bonusCivilians && bonusSpeed) return 'S';
  if (score >= 4200) return 'A';
  if (score >= 3200) return 'B';
  if (score >= 2200) return 'C';
  return 'D';
}

export function currencyForRank(rank: Mission01Debrief['rank'], score: number): number {
  const base = rank === 'S' ? 2500 : rank === 'A' ? 1800 : rank === 'B' ? 1200 : rank === 'C' ? 800 : 450;
  return base + Math.floor(score / 10);
}

export function buildDebrief(opts: {
  success: boolean;
  intrudersStopped: number;
  treasureRecovered: number;
  treasureTotal: number;
  hqSecured: boolean;
  civiliansEvacuated: number;
  civilianTotal: number;
  remainingTime: number;
  currencyTotal: number;
  reason?: string;
}): Mission01Debrief {
  const bonusCivilians = opts.civiliansEvacuated >= opts.civilianTotal;
  const bonusSpeed = opts.success && opts.remainingTime > 0;
  const lines: Mission01ScoreLine[] = [
    { label: 'Intruder Neutralization', value: opts.intrudersStopped * 400 },
    { label: 'Treasure Recovery', value: opts.treasureRecovered * 200 },
    { label: 'HQ Secured', value: opts.hqSecured ? 800 : 0 },
    { label: 'Civilian Rescue Bonus', value: bonusCivilians ? 500 + opts.civiliansEvacuated * 150 : opts.civiliansEvacuated * 150 },
    { label: 'Under-5-Minute Speed Bonus', value: bonusSpeed ? 1000 : 0 },
  ];
  const score = lines.reduce((sum, line) => sum + line.value, 0);
  const rank = opts.success ? rankFromScore(score, bonusCivilians, bonusSpeed) : 'D';
  const currencyAwarded = opts.success ? currencyForRank(rank, score) : 0;
  return {
    success: opts.success,
    score,
    lines,
    currencyAwarded,
    currencyTotal: opts.currencyTotal + currencyAwarded,
    civiliansRescued: opts.civiliansEvacuated,
    civilianTotal: opts.civilianTotal,
    treasureRecovered: opts.treasureRecovered,
    treasureTotal: opts.treasureTotal,
    rank,
    bonusCivilians,
    bonusSpeed,
    unlockedMission02: opts.success,
    reason: opts.reason,
  };
}
