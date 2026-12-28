import { describe, expect, it } from 'vitest';
import { defaultSave } from '../core/Save';
import {
  buyUpgrade,
  campaignProgress,
  canBuyUpgrade,
  currencyForMissionRank,
  maxArmor,
  maxHealth,
  rankFromMissionScore,
  resetCampaignProgress,
  upgradeCost,
  upgradeLevel,
} from '../core/Progression';

describe('Progression', () => {
  it('clamps upgrade levels and computes costs', () => {
    const save = defaultSave();
    expect(upgradeLevel(save, 'health')).toBe(0);
    expect(upgradeCost(save, 'health')).toBe(400);
    save.upgrades.health = 9;
    expect(upgradeLevel(save, 'health')).toBe(5);
    save.upgrades.health = -4;
    expect(upgradeLevel(save, 'health')).toBe(0);
  });

  it('buys upgrades only when affordable and below max', () => {
    const save = defaultSave();
    expect(canBuyUpgrade(save, 'armor')).toBe(false);
    save.currency = 350;
    expect(buyUpgrade(save, 'armor')).toBe(true);
    expect(save.upgrades.armor).toBe(1);
    expect(save.currency).toBe(0);
    expect(maxArmor(save)).toBe(48);
    expect(maxHealth(save)).toBe(100);
    save.currency = 10_000;
    save.upgrades.health = 5;
    expect(buyUpgrade(save, 'health')).toBe(false);
    expect(save.upgrades.health).toBe(5);
  });

  it('maps mission scores and remaining time to ranks', () => {
    expect(rankFromMissionScore(1800, 120, 300)).toBe('S');
    expect(rankFromMissionScore(1800, 90, 300)).toBe('A');
    expect(rankFromMissionScore(1400, 10, 300)).toBe('A');
    expect(rankFromMissionScore(1000, 10, 300)).toBe('B');
    expect(rankFromMissionScore(600, 10, 300)).toBe('C');
    expect(rankFromMissionScore(100, 10, 300)).toBe('D');
  });

  it('awards currency from rank and score', () => {
    expect(currencyForMissionRank('S', 1800)).toBe(1600 + Math.floor(1800 / 12));
    expect(currencyForMissionRank('A', 1400)).toBe(1200 + Math.floor(1400 / 12));
    expect(currencyForMissionRank('D', 100)).toBe(300 + Math.floor(100 / 12));
  });

  it('reports campaign progress and can reset it', () => {
    const save = defaultSave();
    save.campaignCompleted = [1, 2];
    save.campaignUnlocked = 3;
    save.scores = { m1: 1000, m2: 500 };
    save.missionRanks = { m1: 'B' };
    const progress = campaignProgress(save);
    expect(progress.completed).toBe(2);
    expect(progress.total).toBe(10);
    expect(progress.unlocked).toBe(3);
    expect(progress.percent).toBe(20);
    expect(progress.bestScore).toBe(1500);
    expect(progress.ranks[0]).toBe('B');
    resetCampaignProgress(save);
    expect(save.campaignUnlocked).toBe(1);
    expect(save.campaignCompleted).toEqual([]);
    expect(save.currency).toBe(0);
  });
});
