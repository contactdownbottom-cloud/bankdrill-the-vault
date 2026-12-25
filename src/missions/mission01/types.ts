import type * as THREE from 'three';
import type { CharacterId, GameMode } from '../../core/types';
import type { HumanoidRig } from '../../characters/Humanoid';

export type Mission01Phase = 'idle' | 'cinematic' | 'characterSelect' | 'gameplay' | 'success' | 'failure';

export type IntruderId = 'scout' | 'breacher' | 'hacker' | 'enforcer';

export type IntruderStatus = 'planning' | 'breaching' | 'looting' | 'combat' | 'fleeing' | 'stopped';

export interface Mission01CineShot {
  step: number;
  title: string;
  caption: string;
  duration: number;
  from: THREE.Vector3;
  to: THREE.Vector3;
  lookFrom: THREE.Vector3;
  lookTo: THREE.Vector3;
}

export interface IntruderActor {
  id: IntruderId;
  name: string;
  role: string;
  accent: number;
  rig: HumanoidRig;
  pos: THREE.Vector3;
  yaw: number;
  health: number;
  maxHealth: number;
  fireCd: number;
  status: IntruderStatus;
  carryingTreasure: boolean;
  treasureId: string;
  alive: boolean;
  cover: THREE.Vector3;
  home: THREE.Vector3;
}

export interface CivilianActor {
  id: string;
  name: string;
  rig: HumanoidRig;
  pos: THREE.Vector3;
  rescued: boolean;
  evacuated: boolean;
  following: boolean;
}

export interface TreasureItem {
  id: string;
  label: string;
  kind: 'gold' | 'cash';
  pos: THREE.Vector3;
  mesh: THREE.Object3D;
  recovered: boolean;
  dropped: boolean;
  carrier: IntruderId | null;
}

export interface Mission01Hud {
  timer: number;
  timerLabel: string;
  urgency: 'normal' | 'warn' | 'critical';
  intrudersStopped: number;
  intruderTotal: number;
  intruders: { id: IntruderId; name: string; role: string; health: number; maxHealth: number; status: IntruderStatus }[];
  civiliansRescued: number;
  civilianTotal: number;
  civilians: { id: string; name: string; rescued: boolean; evacuated: boolean }[];
  treasureRecovered: number;
  treasureTotal: number;
  securitySecured: boolean;
  vaultSecured: boolean;
  hqSecured: boolean;
  objective: string;
  bonusCivilians: boolean;
}

export interface Mission01ScoreLine {
  label: string;
  value: number;
}

export interface Mission01Debrief {
  success: boolean;
  score: number;
  lines: Mission01ScoreLine[];
  currencyAwarded: number;
  currencyTotal: number;
  civiliansRescued: number;
  civilianTotal: number;
  treasureRecovered: number;
  treasureTotal: number;
  rank: 'S' | 'A' | 'B' | 'C' | 'D';
  bonusCivilians: boolean;
  bonusSpeed: boolean;
  unlockedMission02: boolean;
  reason?: string;
}

export interface Mission01StartChoice {
  character: CharacterId;
  mode: GameMode;
}

export const MISSION01_TIME = 300;
export const MISSION01_INTRUDER_COUNT = 4;
export const MISSION01_CIVILIAN_COUNT = 4;
export const MISSION01_TREASURE_COUNT = 8;

export const INTRUDER_DEFS: { id: IntruderId; name: string; role: string; accent: number; health: number }[] = [
  { id: 'scout', name: 'Scout', role: 'Recon Specialist', accent: 0xd4af37, health: 140 },
  { id: 'breacher', name: 'Breacher', role: 'Entry Specialist', accent: 0xd64545, health: 160 },
  { id: 'hacker', name: 'Hacker', role: 'Systems Intrusion', accent: 0x4ec4ff, health: 110 },
  { id: 'enforcer', name: 'Enforcer', role: 'Heavy Gunner', accent: 0x6dcaa0, health: 180 },
];
