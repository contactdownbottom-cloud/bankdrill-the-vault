import * as THREE from 'three';
import type { FreeRoamCharacterId } from '../core/types';
import type { MaterialLibrary } from '../gfx/Materials';
import { makeCharacterReadable } from '../gfx/LightingRig';
import type { IntruderId } from '../missions/mission01/types';
import { assembleRig, buildCivilianNpc, buildGeneric, buildGuardOne, buildGuardTwo, buildIntruder } from './humanoidBuilders';

export type HumanoidKind = FreeRoamCharacterId | IntruderId | 'enemy' | 'civilian';

export interface HumanoidRig {
  root: THREE.Group;
  hips: THREE.Group;
  pelvis: THREE.Group;
  spine: THREE.Group;
  torso: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  lShoulder: THREE.Group;
  rShoulder: THREE.Group;
  lArm: THREE.Group;
  rArm: THREE.Group;
  lFore: THREE.Group;
  rFore: THREE.Group;
  lHand: THREE.Group;
  rHand: THREE.Group;
  lLeg: THREE.Group;
  rLeg: THREE.Group;
  lShin: THREE.Group;
  rShin: THREE.Group;
  lKnee: THREE.Group;
  rKnee: THREE.Group;
  lBoot: THREE.Group;
  rBoot: THREE.Group;
  weaponMount: THREE.Group;
  hair: THREE.Object3D;
  mask: THREE.Object3D;
  face: THREE.Object3D;
}

const HIP_HEIGHT: Record<string, number> = {
  guardOne: 0.96,
  guardTwo: 1.04,
  scout: 0.98,
  breacher: 1.0,
  hacker: 0.98,
  enforcer: 1.02,
  civilianMan: 1.0,
  civilianWoman: 0.94,
  civilian: 0.98,
  enemy: 0.98,
};

export function createHumanoid(
  kind: HumanoidKind,
  mats: MaterialLibrary,
  opts: { maskOn?: boolean; enemyKind?: string; accent?: number } = {},
): HumanoidRig {
  const root = new THREE.Group();
  const built =
    kind === 'guardOne'
      ? buildGuardOne(mats, opts.maskOn ?? true)
      : kind === 'guardTwo'
        ? buildGuardTwo(mats)
        : kind === 'scout' || kind === 'breacher' || kind === 'hacker' || kind === 'enforcer'
          ? buildIntruder(kind, mats)
          : kind === 'civilianMan' || kind === 'civilianWoman'
            ? buildCivilianNpc(kind === 'civilianWoman', mats)
            : buildGeneric(kind === 'civilian' ? 'civilian' : 'enemy', mats, opts);
  root.userData.kind = kind;
  root.userData.hipHeight = HIP_HEIGHT[kind] ?? 0.98;
  const rig = assembleRig(root, built);
  makeCharacterReadable(rig.root);
  return rig;
}

export function setMask(rig: HumanoidRig, on: boolean, kind: HumanoidKind): void {
  if (kind !== 'guardOne') return;
  rig.mask.visible = on;
  rig.face.visible = true;
  rig.hair.visible = true;
}

export { createWeaponMesh } from './weaponMesh';
export { animateHumanoid, attachWeapon } from './humanoidAnim';
