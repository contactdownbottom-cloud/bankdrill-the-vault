import { describe, expect, it } from 'vitest';
import { buildDebrief, currencyForRank, rankFromScore } from '../missions/mission01/Mission01Score';

describe('Mission01Score', () => {
  it('requires both bonuses for an S rank', () => {
    expect(rankFromScore(5200, true, true)).toBe('S');
    expect(rankFromScore(5200, true, false)).toBe('A');
    expect(rankFromScore(5200, false, true)).toBe('A');
    expect(rankFromScore(4200, false, false)).toBe('A');
    expect(rankFromScore(3200, false, false)).toBe('B');
    expect(rankFromScore(2200, false, false)).toBe('C');
    expect(rankFromScore(100, true, true)).toBe('D');
  });

  it('awards currency from rank and score', () => {
    expect(currencyForRank('S', 5200)).toBe(2500 + 520);
    expect(currencyForRank('C', 2200)).toBe(800 + 220);
    expect(currencyForRank('D', 100)).toBe(450 + 10);
  });

  it('computes bonus conditions, score lines, and failure rank', () => {
    const success = buildDebrief({
      success: true,
      intrudersStopped: 4,
      treasureRecovered: 8,
      treasureTotal: 8,
      hqSecured: true,
      civiliansEvacuated: 4,
      civilianTotal: 4,
      remainingTime: 40,
      currencyTotal: 100,
    });
    expect(success.bonusCivilians).toBe(true);
    expect(success.bonusSpeed).toBe(true);
    expect(success.score).toBe(4 * 400 + 8 * 200 + 800 + 500 + 4 * 150 + 1000);
    expect(success.rank).toBe('S');
    expect(success.currencyAwarded).toBe(currencyForRank('S', success.score));
    expect(success.currencyTotal).toBe(100 + success.currencyAwarded);
    expect(success.unlockedMission02).toBe(true);

    const partial = buildDebrief({
      success: true,
      intrudersStopped: 4,
      treasureRecovered: 8,
      treasureTotal: 8,
      hqSecured: true,
      civiliansEvacuated: 2,
      civilianTotal: 4,
      remainingTime: 0,
      currencyTotal: 0,
    });
    expect(partial.bonusCivilians).toBe(false);
    expect(partial.bonusSpeed).toBe(false);
    expect(partial.rank).not.toBe('S');

    const failed = buildDebrief({
      success: false,
      intrudersStopped: 1,
      treasureRecovered: 0,
      treasureTotal: 8,
      hqSecured: false,
      civiliansEvacuated: 0,
      civilianTotal: 4,
      remainingTime: 12,
      currencyTotal: 50,
      reason: 'Clock expired',
    });
    expect(failed.rank).toBe('D');
    expect(failed.currencyAwarded).toBe(0);
    expect(failed.currencyTotal).toBe(50);
    expect(failed.unlockedMission02).toBe(false);
  });
});
