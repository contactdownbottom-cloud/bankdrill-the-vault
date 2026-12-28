import {
  DEFAULT_GAMEPAD,
  DEFAULT_KEYBOARD,
  MISSIONS,
  WEAPON_ORDER,
  type AudioSettings,
  type CharacterId,
  type ControlSettings,
  type FreeRoamCharacterId,
  type GameMode,
  type GraphicsPreset,
  type GraphicsSettings,
  type Loadout,
  type SaveData,
  type WeaponId,
  type WeatherKind,
} from './types';

const KEY = 'bankdrill-the-vault-save-v1';

const CHARACTER_IDS: CharacterId[] = ['guardOne', 'guardTwo'];
const FREE_ROAM_IDS: FreeRoamCharacterId[] = [
  'guardOne',
  'guardTwo',
  'scout',
  'breacher',
  'hacker',
  'enforcer',
  'civilianMan',
  'civilianWoman',
];
const WEATHER_KINDS: WeatherKind[] = ['clear', 'rain', 'storm', 'fog'];
const GAME_MODES: GameMode[] = ['campaign', 'coop'];
const GRAPHICS_PRESETS: GraphicsPreset[] = ['performance', 'balanced', 'high', 'ultra', 'medium', 'auto'];
const MISSION_IDS = new Set(MISSIONS.map((m) => m.id));
const MISSION_KEYS = new Set(MISSIONS.map((m) => m.key));
const WEAPON_IDS = new Set<string>(WEAPON_ORDER);
const RANK_VALUES = new Set(['S', 'A', 'B', 'C', 'D']);

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asFiniteNumber(value: unknown, fallback: number): number {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN;
  return Number.isFinite(n) ? n : fallback;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asBoundedNumber(value: unknown, fallback: number, min: number, max: number): number {
  return clamp(asFiniteNumber(value, fallback), min, max);
}

function asInt(value: unknown, fallback: number, min: number, max: number): number {
  return Math.round(asBoundedNumber(value, fallback, min, max));
}

function asEnum<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

function asStringArray(value: unknown, fallback: string[], maxItems = 64, maxLen = 64): string[] {
  if (!Array.isArray(value)) return [...fallback];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const trimmed = item.slice(0, maxLen);
    if (!trimmed) continue;
    out.push(trimmed);
    if (out.length >= maxItems) break;
  }
  return out;
}

function asMissionIdArray(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<number>();
  const out: number[] = [];
  for (const item of value) {
    const id = typeof item === 'number' ? item : NaN;
    if (!Number.isInteger(id) || !MISSION_IDS.has(id) || seen.has(id)) continue;
    seen.add(id);
    out.push(id);
  }
  return out;
}

function asScoreMap(value: unknown): Record<string, number> {
  if (!isRecord(value)) return {};
  const out: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value)) {
    if (!MISSION_KEYS.has(key)) continue;
    const n = asFiniteNumber(raw, NaN);
    if (!Number.isFinite(n)) continue;
    out[key] = clamp(Math.floor(n), 0, 1_000_000);
  }
  return out;
}

function asRankMap(value: unknown): Record<string, string> {
  if (!isRecord(value)) return {};
  const out: Record<string, string> = {};
  for (const [key, raw] of Object.entries(value)) {
    if (!MISSION_KEYS.has(key) || typeof raw !== 'string' || !RANK_VALUES.has(raw)) continue;
    out[key] = raw;
  }
  return out;
}

function asWeaponId(value: unknown, fallback: WeaponId): WeaponId {
  return typeof value === 'string' && WEAPON_IDS.has(value) ? (value as WeaponId) : fallback;
}

function asColor(value: unknown, fallback: number): number {
  const n = asFiniteNumber(value, fallback);
  if (!Number.isFinite(n)) return fallback;
  return clamp(Math.floor(n), 0, 0xffffff);
}

function sanitizeLoadout(raw: unknown, fallback: Loadout): Loadout {
  const src = isRecord(raw) ? raw : {};
  return {
    primary: asWeaponId(src.primary, fallback.primary),
    secondary: asWeaponId(src.secondary, fallback.secondary),
    maskOn: asBoolean(src.maskOn, fallback.maskOn),
    suitTint: asColor(src.suitTint, fallback.suitTint),
    accent: asColor(src.accent, fallback.accent),
  };
}

function migrateGraphicsPreset(preset: unknown): GraphicsPreset {
  if (preset === 'ultra' || preset === 'high') return 'high';
  if (preset === 'medium' || preset === 'performance') return 'performance';
  if (preset === 'auto' || preset == null || preset === '') return 'balanced';
  if (typeof preset === 'string' && GRAPHICS_PRESETS.includes(preset as GraphicsPreset)) {
    return preset as GraphicsPreset;
  }
  return 'balanced';
}

function sanitizeGraphics(raw: unknown, fallback: GraphicsSettings): GraphicsSettings {
  const src = isRecord(raw) ? raw : {};
  const shadowMapSize = asInt(src.shadowMapSize, fallback.shadowMapSize, 256, 4096);
  const allowedShadow = shadowMapSize <= 512 ? 512 : shadowMapSize <= 1024 ? 1024 : shadowMapSize <= 2048 ? 2048 : 4096;
  return {
    preset: migrateGraphicsPreset(src.preset ?? fallback.preset),
    shadows: asBoolean(src.shadows, fallback.shadows),
    bloom: asBoolean(src.bloom, fallback.bloom),
    rain: asBoolean(src.rain, fallback.rain),
    pixelRatio: asBoundedNumber(src.pixelRatio, fallback.pixelRatio, 0.5, 2),
    shadowMapSize: allowedShadow,
    particleScale: asBoundedNumber(src.particleScale, fallback.particleScale, 0.25, 2),
    showPerf: asBoolean(src.showPerf, fallback.showPerf),
  };
}

function sanitizeKeyMap(raw: unknown, fallback: Record<string, string>): Record<string, string> {
  const out = { ...fallback };
  if (!isRecord(raw)) return out;
  for (const key of Object.keys(fallback)) {
    const value = raw[key];
    if (typeof value === 'string' && value.length > 0 && value.length <= 32) out[key] = value;
  }
  return out;
}

function sanitizePadMap(raw: unknown, fallback: Record<string, number>): Record<string, number> {
  const out = { ...fallback };
  if (!isRecord(raw)) return out;
  for (const key of Object.keys(fallback)) {
    const value = raw[key];
    if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 32) out[key] = value;
  }
  return out;
}

function sanitizeControls(raw: unknown, fallback: ControlSettings): ControlSettings {
  const src = isRecord(raw) ? raw : {};
  return {
    lookSensitivity: asBoundedNumber(src.lookSensitivity, fallback.lookSensitivity, 0.3, 2.2),
    aimSensitivity: asBoundedNumber(src.aimSensitivity, fallback.aimSensitivity, 0.2, 1.6),
    invertY: asBoolean(src.invertY, fallback.invertY),
    invertX: asBoolean(src.invertX, fallback.invertX),
    deadzone: asBoundedNumber(src.deadzone, fallback.deadzone, 0.05, 0.4),
    vibration: asBoolean(src.vibration, fallback.vibration),
    vibrationIntensity: asBoundedNumber(src.vibrationIntensity, fallback.vibrationIntensity, 0, 1),
    keyboard: sanitizeKeyMap(src.keyboard, fallback.keyboard),
    gamepad: sanitizePadMap(src.gamepad, fallback.gamepad),
  };
}

function sanitizeAudio(raw: unknown, fallback: AudioSettings): AudioSettings {
  const src = isRecord(raw) ? raw : {};
  return {
    master: asBoundedNumber(src.master, fallback.master, 0, 1),
    sfx: asBoundedNumber(src.sfx, fallback.sfx, 0, 1),
    music: asBoundedNumber(src.music, fallback.music, 0, 1),
    voice: asBoundedNumber(src.voice, fallback.voice, 0, 1),
  };
}

function sanitizeUpgrades(raw: unknown): Record<string, number> {
  const src = isRecord(raw) ? raw : {};
  return {
    health: asInt(src.health, 0, 0, 5),
    armor: asInt(src.armor, 0, 0, 5),
    ammo: asInt(src.ammo, 0, 0, 5),
  };
}

export function sanitizeSave(raw: unknown): SaveData {
  const base = defaultSave();
  if (!isRecord(raw)) return base;
  const version = asFiniteNumber(raw.version, 1);
  const migratedNightDefault = version < 2;
  const loadoutsRaw = isRecord(raw.loadouts) ? raw.loadouts : {};
  return {
    version: 2,
    campaignUnlocked: asInt(raw.campaignUnlocked, base.campaignUnlocked, 1, MISSIONS.length),
    campaignCompleted: asMissionIdArray(raw.campaignCompleted),
    scores: asScoreMap(raw.scores),
    currency: asInt(raw.currency, 0, 0, 10_000_000),
    missionRanks: asRankMap(raw.missionRanks),
    achievements: asStringArray(raw.achievements, []),
    selectedCharacter: asEnum(raw.selectedCharacter, CHARACTER_IDS, base.selectedCharacter),
    freeRoamCharacter: asEnum(raw.freeRoamCharacter, FREE_ROAM_IDS, base.freeRoamCharacter),
    loadouts: {
      guardOne: sanitizeLoadout(loadoutsRaw.guardOne, base.loadouts.guardOne),
      guardTwo: sanitizeLoadout(loadoutsRaw.guardTwo, base.loadouts.guardTwo),
    },
    unlockedCosmetics: asStringArray(raw.unlockedCosmetics, ['default']),
    upgrades: sanitizeUpgrades(raw.upgrades),
    graphics: sanitizeGraphics(raw.graphics, base.graphics),
    controls: sanitizeControls(raw.controls, base.controls),
    audio: sanitizeAudio(raw.audio, base.audio),
    weather: migratedNightDefault ? 'clear' : asEnum(raw.weather, WEATHER_KINDS, base.weather),
    timeOfDay: migratedNightDefault ? 0.5 : asBoundedNumber(raw.timeOfDay, base.timeOfDay, 0, 1),
    lastMode: asEnum(raw.lastMode, GAME_MODES, base.lastMode),
    lastMissionId: asInt(raw.lastMissionId, base.lastMissionId, 1, MISSIONS.length),
    playTime: asBoundedNumber(raw.playTime, 0, 0, 1_000_000_000),
  };
}

function storageGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Quota, private mode, or blocked storage: keep the in-memory session playable.
  }
}

function storageRemove(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore storage access failures.
  }
}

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
    const raw = storageGet(KEY);
    if (!raw) return defaultSave();
    return sanitizeSave(JSON.parse(raw) as unknown);
  } catch {
    storageRemove(KEY);
    return defaultSave();
  }
}

export function writeSave(data: SaveData): void {
  storageSet(KEY, JSON.stringify(sanitizeSave(data)));
}

export function unlockAchievement(data: SaveData, id: string): boolean {
  if (typeof id !== 'string' || !id || data.achievements.includes(id)) return false;
  data.achievements.push(id.slice(0, 64));
  writeSave(data);
  return true;
}
