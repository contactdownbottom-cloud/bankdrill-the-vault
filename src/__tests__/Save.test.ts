import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSave, loadSave, sanitizeSave, writeSave } from '../core/Save';

const KEY = 'bankdrill-the-vault-save-v1';

describe('Save', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('returns defaults when no save exists', () => {
    const save = loadSave();
    expect(save.version).toBe(2);
    expect(save.campaignUnlocked).toBe(1);
    expect(save.selectedCharacter).toBe('guardOne');
    expect(save.currency).toBe(0);
    expect(save.weather).toBe('clear');
    expect(save.timeOfDay).toBe(0.5);
    expect(save.upgrades).toEqual({ health: 0, armor: 0, ammo: 0 });
    expect(save.loadouts.guardOne.primary).toBe('pistol');
    expect(save.loadouts.guardTwo.primary).toBe('goldAK');
  });

  it('round-trips a valid save', () => {
    const original = defaultSave();
    original.currency = 1250;
    original.campaignUnlocked = 3;
    original.campaignCompleted = [1, 2];
    original.scores = { m1: 5400, m2: 1800 };
    original.missionRanks = { m1: 'S', m2: 'B' };
    original.selectedCharacter = 'guardTwo';
    original.upgrades.health = 2;
    original.weather = 'rain';
    original.timeOfDay = 0.8;
    writeSave(original);
    const loaded = loadSave();
    expect(loaded.currency).toBe(1250);
    expect(loaded.campaignUnlocked).toBe(3);
    expect(loaded.campaignCompleted).toEqual([1, 2]);
    expect(loaded.scores.m1).toBe(5400);
    expect(loaded.missionRanks.m1).toBe('S');
    expect(loaded.selectedCharacter).toBe('guardTwo');
    expect(loaded.upgrades.health).toBe(2);
    expect(loaded.weather).toBe('rain');
    expect(loaded.timeOfDay).toBe(0.8);
  });

  it('falls back to defaults on corrupted JSON', () => {
    localStorage.setItem(KEY, '{not-json');
    const save = loadSave();
    expect(save.currency).toBe(0);
    expect(save.selectedCharacter).toBe('guardOne');
  });

  it('sanitizes invalid field types and out-of-range values', () => {
    const save = sanitizeSave({
      version: 2,
      campaignUnlocked: 'nope',
      campaignCompleted: [1, 99, '2', 1],
      scores: { m1: '500', hacked: 12, m2: -4 },
      currency: -50,
      missionRanks: { m1: 'S', m2: 'Z', extra: 'A' },
      achievements: ['mission-1', 12, ''],
      selectedCharacter: 'admin',
      freeRoamCharacter: 'dragon',
      loadouts: {
        guardOne: { primary: 'laser', secondary: 'smg', maskOn: 'yes', suitTint: 'blue', accent: 0xd4af37 },
      },
      upgrades: { health: 99, armor: -3, ammo: 2.6 },
      graphics: { preset: 'ultra', pixelRatio: 99, shadows: 'yes' },
      controls: { lookSensitivity: 50, invertY: 1, deadzone: -1 },
      audio: { master: 4, sfx: -2 },
      weather: 'lava',
      timeOfDay: 8,
      lastMode: 'online',
      lastMissionId: 40,
      playTime: -10,
    });
    expect(save.campaignUnlocked).toBe(1);
    expect(save.campaignCompleted).toEqual([1]);
    expect(save.scores).toEqual({ m1: 500, m2: 0 });
    expect(save.currency).toBe(0);
    expect(save.missionRanks).toEqual({ m1: 'S' });
    expect(save.achievements).toEqual(['mission-1']);
    expect(save.selectedCharacter).toBe('guardOne');
    expect(save.freeRoamCharacter).toBe('guardOne');
    expect(save.loadouts.guardOne.primary).toBe('pistol');
    expect(save.loadouts.guardOne.secondary).toBe('smg');
    expect(save.loadouts.guardOne.maskOn).toBe(true);
    expect(save.upgrades).toEqual({ health: 5, armor: 0, ammo: 3 });
    expect(save.graphics.preset).toBe('high');
    expect(save.graphics.pixelRatio).toBe(2);
    expect(save.graphics.shadows).toBe(true);
    expect(save.controls.lookSensitivity).toBe(2.2);
    expect(save.controls.invertY).toBe(false);
    expect(save.controls.deadzone).toBe(0.05);
    expect(save.audio.master).toBe(1);
    expect(save.audio.sfx).toBe(0);
    expect(save.weather).toBe('clear');
    expect(save.timeOfDay).toBe(1);
    expect(save.lastMode).toBe('campaign');
    expect(save.lastMissionId).toBe(10);
    expect(save.playTime).toBe(0);
  });

  it('migrates pre-v2 night defaults to daytime clear weather', () => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        version: 1,
        weather: 'storm',
        timeOfDay: 0.9,
      }),
    );
    const save = loadSave();
    expect(save.version).toBe(2);
    expect(save.weather).toBe('clear');
    expect(save.timeOfDay).toBe(0.5);
  });

  it('survives quota and blocked storage errors', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    expect(loadSave().currency).toBe(0);

    vi.restoreAllMocks();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });
    expect(() => writeSave(defaultSave())).not.toThrow();
  });
});
