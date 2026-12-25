export type CharacterId = 'guardOne' | 'guardTwo';
export type IntruderPlayableId = 'scout' | 'breacher' | 'hacker' | 'enforcer';
export type CivilianPlayableId = 'civilianMan' | 'civilianWoman';
export type FreeRoamCharacterId = CharacterId | IntruderPlayableId | CivilianPlayableId;
export type GameMode = 'campaign' | 'coop';
export type GraphicsPreset = 'performance' | 'balanced' | 'high' | 'ultra' | 'medium' | 'auto';
export type WeatherKind = 'clear' | 'rain' | 'storm' | 'fog';
export type TimeOfDayName = 'dawn' | 'day' | 'golden' | 'night';
export type WeaponId = 'goldAK' | 'pistol' | 'shotgun' | 'marksman' | 'smg';
export type EnemyKind = 'assault' | 'sniper' | 'heavy' | 'breacher' | 'hacker' | 'boss';
export type AnimState =
  | 'idle'
  | 'walk'
  | 'sprint'
  | 'jump'
  | 'crouch'
  | 'cover'
  | 'peek'
  | 'climb'
  | 'mantle'
  | 'aim'
  | 'fire'
  | 'reload'
  | 'melee'
  | 'interact'
  | 'rescue'
  | 'hack'
  | 'hit'
  | 'downed'
  | 'revive'
  | 'drive';

export type GameScreen =
  | 'boot'
  | 'title'
  | 'mode'
  | 'character'
  | 'armory'
  | 'inventory'
  | 'progress'
  | 'briefing'
  | 'playing'
  | 'paused'
  | 'settings'
  | 'cameraSettings'
  | 'cinematic'
  | 'missionSelect'
  | 'missionComplete'
  | 'missionFailed'
  | 'campaignComplete'
  | 'roam-select';

export interface Vec2 {
  x: number;
  y: number;
}

export interface AABB {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface CoverPoint {
  x: number;
  y: number;
  z: number;
  nx: number;
  nz: number;
}

export interface Interactable {
  id: string;
  kind: 'door' | 'elevator' | 'vehicle' | 'civilian' | 'terminal' | 'gold' | 'crate' | 'revive' | 'vault' | 'vip' | 'extract';
  x: number;
  y: number;
  z: number;
  radius: number;
  label: string;
  used?: boolean;
  data?: Record<string, number | string | boolean>;
}

export interface WeaponDef {
  id: WeaponId;
  name: string;
  magSize: number;
  reserve: number;
  damage: number;
  fireRate: number;
  reloadTime: number;
  spread: number;
  adsSpread: number;
  range: number;
  pellets: number;
  recoil: number;
  automatic: boolean;
  color: number;
}

export interface Loadout {
  primary: WeaponId;
  secondary: WeaponId;
  maskOn: boolean;
  suitTint: number;
  accent: number;
}

export interface GraphicsSettings {
  preset: GraphicsPreset;
  shadows: boolean;
  bloom: boolean;
  rain: boolean;
  pixelRatio: number;
  shadowMapSize: number;
  particleScale: number;
  showPerf: boolean;
}

export interface ControlSettings {
  lookSensitivity: number;
  aimSensitivity: number;
  invertY: boolean;
  invertX: boolean;
  deadzone: number;
  vibration: boolean;
  vibrationIntensity: number;
  keyboard: Record<string, string>;
  gamepad: Record<string, number>;
}

export interface AudioSettings {
  master: number;
  sfx: number;
  music: number;
  voice: number;
}

export interface SaveData {
  version: number;
  campaignUnlocked: number;
  campaignCompleted: number[];
  scores: Record<string, number>;
  currency: number;
  missionRanks: Record<string, string>;
  achievements: string[];
  selectedCharacter: CharacterId;
  freeRoamCharacter: FreeRoamCharacterId;
  loadouts: Record<CharacterId, Loadout>;
  unlockedCosmetics: string[];
  upgrades: Record<string, number>;
  graphics: GraphicsSettings;
  controls: ControlSettings;
  audio: AudioSettings;
  weather: WeatherKind;
  timeOfDay: number;
  lastMode: GameMode;
  lastMissionId: number;
  playTime: number;
}

export interface MissionDef {
  id: number;
  key: string;
  title: string;
  location: string;
  briefing: string;
  objectives: string[];
  spawn: { x: number; y: number; z: number };
  partnerSpawn: { x: number; y: number; z: number };
  timeLimit: number;
  waves: number;
  enemyBudget: number;
  weather: WeatherKind;
  timeOfDay: number;
  vehiclePatrol: boolean;
  rescueCivilians: number;
  recoverGold: number;
  defendPoint?: { x: number; y: number; z: number; radius: number };
}

export const WEAPONS: Record<WeaponId, WeaponDef> = {
  goldAK: {
    id: 'goldAK',
    name: 'Gold AK-47',
    magSize: 30,
    reserve: 180,
    damage: 28,
    fireRate: 9.5,
    reloadTime: 2.15,
    spread: 0.018,
    adsSpread: 0.007,
    range: 140,
    pellets: 1,
    recoil: 0.018,
    automatic: true,
    color: 0xd4af37,
  },
  pistol: {
    id: 'pistol',
    name: 'Tactical Pistol',
    magSize: 15,
    reserve: 90,
    damage: 34,
    fireRate: 4.2,
    reloadTime: 1.35,
    spread: 0.012,
    adsSpread: 0.004,
    range: 80,
    pellets: 1,
    recoil: 0.022,
    automatic: false,
    color: 0x222226,
  },
  shotgun: {
    id: 'shotgun',
    name: 'Combat Shotgun',
    magSize: 8,
    reserve: 40,
    damage: 16,
    fireRate: 1.15,
    reloadTime: 2.6,
    spread: 0.07,
    adsSpread: 0.045,
    range: 28,
    pellets: 8,
    recoil: 0.045,
    automatic: false,
    color: 0x3a2a1a,
  },
  marksman: {
    id: 'marksman',
    name: 'Tactical Rifle',
    magSize: 10,
    reserve: 50,
    damage: 78,
    fireRate: 1.6,
    reloadTime: 2.3,
    spread: 0.01,
    adsSpread: 0.0015,
    range: 220,
    pellets: 1,
    recoil: 0.038,
    automatic: false,
    color: 0x1c2420,
  },
  smg: {
    id: 'smg',
    name: 'Tactical SMG',
    magSize: 32,
    reserve: 192,
    damage: 18,
    fireRate: 13,
    reloadTime: 1.7,
    spread: 0.026,
    adsSpread: 0.012,
    range: 70,
    pellets: 1,
    recoil: 0.012,
    automatic: true,
    color: 0x2a2e34,
  },
};

export const WEAPON_ORDER: WeaponId[] = ['goldAK', 'pistol', 'shotgun', 'marksman', 'smg'];

export const DEFAULT_KEYBOARD: Record<string, string> = {
  forward: 'KeyW',
  back: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  sprint: 'ShiftLeft',
  jump: 'Space',
  crouch: 'KeyC',
  interact: 'KeyE',
  reload: 'KeyR',
  melee: 'KeyB',
  pause: 'Escape',
  vehicle: 'KeyF',
  wheel: 'KeyQ',
  wheelAlt: 'Tab',
  weapon1: 'Digit1',
  weapon2: 'Digit2',
  weapon3: 'Digit3',
  weapon4: 'Digit4',
  weapon5: 'Digit5',
  shoulder: 'KeyZ',
  shoulderAlt: 'AltLeft',
  cameraMode: 'KeyV',
  cinematicDrive: 'KeyT',
  inventory: 'KeyI',
  ability: 'KeyX',
  mask: 'KeyG',
};

export const DEFAULT_GAMEPAD: Record<string, number> = {
  jump: 0,
  crouch: 1,
  interact: 2,
  switchWeapon: 3,
  wheel: 4,
  melee: 13,
  sprint: 10,
  pause: 9,
  aim: 6,
  fire: 7,
  ability: 5,
  shoulder: 14,
  cameraMode: 11,
  inventory: 15,
};

export const MISSIONS: MissionDef[] = [
  {
    id: 1,
    key: 'm1',
    title: 'The Headquarters Heist',
    location: 'BANKDRILL Headquarters — Rochester, NY',
    briefing:
      'Four intruders are hitting BANKDRILL HQ. Stop the crew, recover the stolen treasure, secure the security area and underground vault, and evacuate every civilian before the escape clock hits zero.',
    objectives: [
      'Stop all four intruders',
      'Recover all stolen treasure',
      'Secure the Security Area and Underground Vault',
    ],
    spawn: { x: 0, y: 0, z: -18 },
    partnerSpawn: { x: 2.6, y: 0, z: -17.2 },
    timeLimit: 300,
    waves: 1,
    enemyBudget: 4,
    weather: 'clear',
    timeOfDay: 0.5,
    vehiclePatrol: false,
    rescueCivilians: 4,
    recoverGold: 8,
    defendPoint: { x: 0, y: 0, z: -36, radius: 22 },
  },
  {
    id: 2,
    key: 'm2',
    title: 'Lobby Lockdown',
    location: 'HQ Main Entrance & Lobby',
    briefing:
      'The lobby is breached. Lock down the marble hall, rescue trapped civilians, and stop the assault team before they reach the elevators.',
    objectives: ['Enter the HQ lobby', 'Rescue civilians', 'Repel the lobby breach'],
    spawn: { x: 0, y: 0, z: -22 },
    partnerSpawn: { x: 2.4, y: 0, z: -21 },
    timeLimit: 260,
    waves: 3,
    enemyBudget: 12,
    weather: 'rain',
    timeOfDay: 0.86,
    vehiclePatrol: false,
    rescueCivilians: 3,
    recoverGold: 0,
    defendPoint: { x: 0, y: 0, z: -38, radius: 14 },
  },
  {
    id: 3,
    key: 'm3',
    title: 'Server Blackout',
    location: 'HQ Server Room',
    briefing:
      'The security grid is down. Reach the server room, restore three nodes, and protect the racks from saboteurs.',
    objectives: ['Reach the Server Room', 'Restore 3 security nodes', 'Defend the racks'],
    spawn: { x: -8, y: 12, z: -40 },
    partnerSpawn: { x: -6, y: 12, z: -39 },
    timeLimit: 280,
    waves: 3,
    enemyBudget: 12,
    weather: 'storm',
    timeOfDay: 0.9,
    vehiclePatrol: false,
    rescueCivilians: 0,
    recoverGold: 0,
    defendPoint: { x: -8, y: 12, z: -42, radius: 10 },
  },
  {
    id: 4,
    key: 'm4',
    title: 'Helipad Extraction',
    location: 'Rooftop Helipad',
    briefing:
      'A VIP is pinned on the rooftop. Fight through the ambush, reach the helipad, and hold until extraction.',
    objectives: ['Reach the rooftop helipad', 'Rescue the VIP', 'Hold extraction for 30 seconds'],
    spawn: { x: 0, y: 42, z: -40 },
    partnerSpawn: { x: 2.5, y: 42, z: -39 },
    timeLimit: 300,
    waves: 4,
    enemyBudget: 14,
    weather: 'storm',
    timeOfDay: 0.92,
    vehiclePatrol: false,
    rescueCivilians: 1,
    recoverGold: 0,
    defendPoint: { x: 0, y: 42, z: -40, radius: 12 },
  },
  {
    id: 5,
    key: 'm5',
    title: 'Genesee Bridge Intercept',
    location: 'Downtown Streets & Genesee River Bridge',
    briefing:
      'A cash convoy is crossing the Genesee. Intercept hostiles on the bridge, keep the route open, and stop the ambush.',
    objectives: ['Reach the Genesee Bridge', 'Defend the convoy route', 'Clear bridge hostiles'],
    spawn: { x: 28, y: 0, z: 6 },
    partnerSpawn: { x: 31, y: 0, z: 7 },
    timeLimit: 300,
    waves: 4,
    enemyBudget: 16,
    weather: 'fog',
    timeOfDay: 0.78,
    vehiclePatrol: true,
    rescueCivilians: 0,
    recoverGold: 0,
    defendPoint: { x: 58, y: 2.2, z: 0, radius: 16 },
  },
  {
    id: 6,
    key: 'm6',
    title: 'Armory Siege',
    location: 'Underground Weapons Armory',
    briefing:
      'The armory is under siege. Recover stolen crates and keep the weapon lockers out of enemy hands.',
    objectives: ['Enter the Weapons Armory', 'Recover 3 stolen crates', 'Defend the armory'],
    spawn: { x: 10, y: -10, z: -36 },
    partnerSpawn: { x: 8, y: -10, z: -35 },
    timeLimit: 280,
    waves: 4,
    enemyBudget: 16,
    weather: 'clear',
    timeOfDay: 0.88,
    vehiclePatrol: false,
    rescueCivilians: 0,
    recoverGold: 0,
    defendPoint: { x: 10, y: -10, z: -40, radius: 10 },
  },
  {
    id: 7,
    key: 'm7',
    title: 'Control Room Override',
    location: 'Secure Control Room',
    briefing:
      'Hackers are forcing an override. Hold the control room, interrupt the intrusion, and keep the surveillance wall online.',
    objectives: ['Hold the Secure Control Room', 'Interrupt 3 hack terminals', 'Survive the hacker waves'],
    spawn: { x: -10, y: -10, z: -36 },
    partnerSpawn: { x: -8, y: -10, z: -35 },
    timeLimit: 280,
    waves: 4,
    enemyBudget: 16,
    weather: 'clear',
    timeOfDay: 0.9,
    vehiclePatrol: false,
    rescueCivilians: 0,
    recoverGold: 0,
    defendPoint: { x: -10, y: -10, z: -40, radius: 10 },
  },
  {
    id: 8,
    key: 'm8',
    title: 'Vault Door Breach',
    location: 'Circular Vault Entrance',
    briefing:
      'Heavy breachers are cutting the vault door. Stop the charges, hold the circular entrance, and keep the vault sealed.',
    objectives: ['Reach the Vault Entrance', 'Stop breacher charges', 'Hold the vault door'],
    spawn: { x: 0, y: -10, z: -28 },
    partnerSpawn: { x: 2.5, y: -10, z: -27 },
    timeLimit: 300,
    waves: 4,
    enemyBudget: 18,
    weather: 'clear',
    timeOfDay: 0.9,
    vehiclePatrol: false,
    rescueCivilians: 0,
    recoverGold: 0,
    defendPoint: { x: 0, y: -10, z: -48, radius: 12 },
  },
  {
    id: 9,
    key: 'm9',
    title: 'Bullion Heist',
    location: 'Vault Storage',
    briefing:
      'Gold pallets are being lifted from Vault Storage. Recover the bullion before the countdown expires.',
    objectives: ['Enter Vault Storage', 'Recover 4 gold pallets', 'Beat the countdown'],
    spawn: { x: 0, y: -10, z: -58 },
    partnerSpawn: { x: 2.5, y: -10, z: -57 },
    timeLimit: 210,
    waves: 4,
    enemyBudget: 18,
    weather: 'clear',
    timeOfDay: 0.9,
    vehiclePatrol: false,
    rescueCivilians: 0,
    recoverGold: 4,
    defendPoint: { x: 0, y: -10, z: -64, radius: 12 },
  },
  {
    id: 10,
    key: 'm10',
    title: 'The Money Chamber',
    location: 'Money Chamber — Final Siege',
    briefing:
      'This is the last stand. Defend the Money Chamber through a multi-wave boss siege and keep the cash reserves intact.',
    objectives: ['Defend the Money Chamber', 'Survive the boss waves', 'Eliminate the siege commander'],
    spawn: { x: 0, y: -10, z: -78 },
    partnerSpawn: { x: 3, y: -10, z: -77 },
    timeLimit: 360,
    waves: 5,
    enemyBudget: 22,
    weather: 'storm',
    timeOfDay: 0.94,
    vehiclePatrol: false,
    rescueCivilians: 0,
    recoverGold: 2,
    defendPoint: { x: 0, y: -10, z: -84, radius: 12 },
  },
];
