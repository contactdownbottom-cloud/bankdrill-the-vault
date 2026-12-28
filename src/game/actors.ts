import type * as THREE from 'three';
import type { AnimState, EnemyKind, FreeRoamCharacterId, WeaponId } from '../core/types';
import type { HumanoidRig } from '../characters/Humanoid';

export interface WeaponState {
  id: WeaponId;
  mag: number;
  reserve: number;
  cooldown: number;
  reloading: number;
}

export interface Actor {
  index: number;
  character: FreeRoamCharacterId;
  actionHold: number;
  actionAnim: AnimState;
  rig: HumanoidRig;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  health: number;
  maxHealth: number;
  armor: number;
  maxArmor: number;
  downed: boolean;
  revive: number;
  crouch: boolean;
  aiming: boolean;
  sprint: boolean;
  inVehicle: boolean;
  grounded: boolean;
  anim: AnimState;
  animTime: number;
  ability: number;
  abilityActive: number;
  weapons: WeaponState[];
  slot: number;
  fireHeld: boolean;
  hitFlash: number;
  footTimer: number;
}

export interface Enemy {
  kind: EnemyKind;
  rig: HumanoidRig;
  pos: THREE.Vector3;
  health: number;
  yaw: number;
  fireCd: number;
  state: 'seek' | 'cover' | 'attack' | 'dead';
  cover: THREE.Vector3;
  alive: boolean;
}

