import {
  DEFAULT_GAMEPAD,
  DEFAULT_KEYBOARD,
  type AudioSettings,
  type CharacterId,
  type ControlSettings,
  type GraphicsSettings,
  type Loadout,
  type SaveData,
} from './types';

const KEY = 'bankdrill-the-vault-save-v1';

export function defaultLoadout(id: CharacterId): Loadout {
  return {
    primary: id === 'guardTwo' ? 'goldAK' : 'pistol',
    secondary: id === 'guardTwo' ? 'shotgun' : 'smg',
    maskOn: true,
    suitTint: id === 'guardTwo' ? 0x141418 : 0x0c0c10,
    accent: 0xd4af37,
  };
}

export function defaultGraphics(): GraphicsSettings {
  return {
    preset: 'balanced',
    shadows: true,
    bloom: false,
    rain: true,
    pixelRatio: Math.min(window.devicePixelRatio || 1, 1.25),
    shadowMapSize: 1024,
    particleScale: 1,
    showPerf: false,
  };
}

export function defaultControls(): ControlSettings {
  return {
    lookSensitivity: 1,
    aimSensitivity: 0.72,
    invertY: false,
    invertX: false,
    deadzone: 0.18,
    vibration: true,
    vibrationIntensity: 1,
    keyboard: { ...DEFAULT_KEYBOARD },
    gamepad: { ...DEFAULT_GAMEPAD },
  };
}

export function defaultAudio(): AudioSettings {
  return { master: 0.85, sfx: 0.9, music: 0.55, voice: 0.8 };
}

export function defaultSave(): SaveData {
  return {
    version: 2,
    campaignUnlocked: 1,
    campaignCompleted: [],
    scores: {},
    currency: 0,
    missionRanks: {},
    achievements: [],
    selectedCharacter: 'guardOne',
    freeRoamCharacter: 'guardOne',
    loadouts: {
      guardOne: defaultLoadout('guardOne'),
      guardTwo: defaultLoadout('guardTwo'),
    },
    unlockedCosmetics: ['default'],
    upgrades: { health: 0, armor: 0, ammo: 0 },
    graphics: defaultGraphics(),
    controls: defaultControls(),
    audio: defaultAudio(),
    weather: 'clear',
    timeOfDay: 0.5,
    lastMode: 'campaign',
    lastMissionId: 1,
    playTime: 0,
  };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const base = defaultSave();
    const migratedNightDefault = (parsed.version ?? 1) < 2;
    return {
      ...base,
      ...parsed,
      version: 2,
      weather: migratedNightDefault ? 'clear' : (parsed.weather ?? base.weather),
      timeOfDay: migratedNightDefault ? 0.5 : (parsed.timeOfDay ?? base.timeOfDay),
      loadouts: {
        guardOne: { ...base.loadouts.guardOne, ...parsed.loadouts?.guardOne },
        guardTwo: { ...base.loadouts.guardTwo, ...parsed.loadouts?.guardTwo },
      },
      graphics: {
        ...base.graphics,
        ...parsed.graphics,
        preset:
          parsed.graphics?.preset === 'ultra' || parsed.graphics?.preset === 'high'
            ? 'high'
            : parsed.graphics?.preset === 'medium' || parsed.graphics?.preset === 'performance'
              ? 'performance'
              : parsed.graphics?.preset === 'auto' || !parsed.graphics?.preset
                ? 'balanced'
                : parsed.graphics.preset,
      },
      controls: {
        ...base.controls,
        ...parsed.controls,
        invertX: parsed.controls?.invertX ?? base.controls.invertX,
        vibrationIntensity: parsed.controls?.vibrationIntensity ?? base.controls.vibrationIntensity,
        keyboard: { ...base.controls.keyboard, ...parsed.controls?.keyboard },
        gamepad: { ...base.controls.gamepad, ...parsed.controls?.gamepad },
      },
      audio: { ...base.audio, ...parsed.audio },
      upgrades: { ...base.upgrades, ...parsed.upgrades },
      scores: { ...base.scores, ...parsed.scores },
      currency: parsed.currency ?? 0,
      missionRanks: { ...base.missionRanks, ...parsed.missionRanks },
      campaignCompleted: parsed.campaignCompleted ?? [],
      achievements: parsed.achievements ?? [],
      unlockedCosmetics: parsed.unlockedCosmetics ?? ['default'],
      lastMissionId: parsed.lastMissionId ?? 1,
      playTime: parsed.playTime ?? 0,
    };
  } catch {
    return defaultSave();
  }
}

export function writeSave(data: SaveData): void {
  localStorage.setItem(KEY, JSON.stringify(data));
}

export function unlockAchievement(data: SaveData, id: string): boolean {
  if (data.achievements.includes(id)) return false;
  data.achievements.push(id);
  writeSave(data);
  return true;
}
