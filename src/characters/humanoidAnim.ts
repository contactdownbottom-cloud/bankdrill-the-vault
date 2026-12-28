import * as THREE from 'three';
import type { AnimState } from '../core/types';
import type { HumanoidRig } from './Humanoid';

function resetPose(rig: HumanoidRig): void {
  rig.root.rotation.x = 0;
  rig.hips.position.x = 0;
  rig.hips.position.z = 0;
  rig.hips.rotation.set(0, 0, 0);
  rig.pelvis.rotation.set(0, 0, 0);
  rig.spine.rotation.set(0, 0, 0);
  rig.chest.rotation.set(0, 0, 0);
  rig.torso.rotation.set(0, 0, 0);
  rig.neck.rotation.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
  rig.lShoulder.rotation.set(0, 0, 0);
  rig.rShoulder.rotation.set(0, 0, 0);
  rig.lArm.rotation.set(0, 0, 0);
  rig.rArm.rotation.set(0, 0, 0);
  rig.lFore.rotation.set(0, 0, 0);
  rig.rFore.rotation.set(0, 0, 0);
  rig.lHand.rotation.set(0, 0, 0);
  rig.rHand.rotation.set(0, 0, 0);
  rig.lLeg.rotation.set(0, 0, 0);
  rig.rLeg.rotation.set(0, 0, 0);
  rig.lShin.rotation.set(0, 0, 0);
  rig.rShin.rotation.set(0, 0, 0);
  rig.lKnee.rotation.set(0, 0, 0);
  rig.rKnee.rotation.set(0, 0, 0);
  rig.lBoot.rotation.set(0, 0, 0);
  rig.rBoot.rotation.set(0, 0, 0);
}

export function animateHumanoid(
  rig: HumanoidRig,
  state: AnimState,
  t: number,
  speed: number,
  aimPitch: number,
): void {
  resetPose(rig);
  const walk = state === 'walk' || state === 'sprint' || state === 'crouch';
  const freq = state === 'sprint' ? 11 : state === 'crouch' ? 6 : 8;
  const amp = state === 'sprint' ? 0.78 : state === 'crouch' ? 0.28 : 0.48;
  const swing = walk ? Math.sin(t * freq) * amp * Math.min(1, speed / 3) : Math.sin(t * 1.6) * 0.04;
  const hipHeight = (rig.root.userData.hipHeight as number) ?? 1.0;

  rig.lLeg.rotation.x = swing;
  rig.rLeg.rotation.x = -swing;
  rig.lKnee.rotation.x = Math.max(0, -swing) * 0.78;
  rig.rKnee.rotation.x = Math.max(0, swing) * 0.78;
  rig.lBoot.rotation.x = -rig.lKnee.rotation.x * 0.42;
  rig.rBoot.rotation.x = -rig.rKnee.rotation.x * 0.42;
  rig.lArm.rotation.x = -swing * 0.7;
  rig.rArm.rotation.x = swing * 0.5;
  rig.lShoulder.rotation.z = 0.05;
  rig.rShoulder.rotation.z = -0.05;
  rig.spine.rotation.y = walk ? Math.sin(t * freq) * 0.05 : 0;
  rig.chest.rotation.y = walk ? Math.sin(t * freq) * 0.04 : 0;
  rig.torso.rotation.y = walk ? Math.sin(t * freq) * 0.03 : 0;
  rig.neck.rotation.x = aimPitch * 0.22;
  rig.head.rotation.x = aimPitch * 0.28;
  rig.hips.position.y = hipHeight + (walk ? Math.abs(Math.sin(t * freq)) * 0.03 : Math.sin(t * 1.6) * 0.012);

  if (state === 'idle') {
    rig.chest.rotation.x = Math.sin(t * 1.6) * 0.025;
    rig.spine.rotation.x = Math.sin(t * 1.6) * 0.012;
    rig.lArm.rotation.z = 0.08;
    rig.rArm.rotation.z = -0.08;
  }
  if (state === 'walk') {
    rig.chest.rotation.x = 0.04;
  }
  if (state === 'sprint') {
    rig.spine.rotation.x = 0.08;
    rig.chest.rotation.x = 0.12;
    rig.torso.rotation.x = 0.06;
    rig.lArm.rotation.x = -swing * 0.95;
    rig.rArm.rotation.x = swing * 0.95;
    rig.lKnee.rotation.x = Math.max(0.15, -swing) * 0.95;
    rig.rKnee.rotation.x = Math.max(0.15, swing) * 0.95;
  }
  if (state === 'crouch' || state === 'cover' || state === 'peek') {
    rig.hips.position.y -= 0.28;
    rig.lLeg.rotation.x = 0.7;
    rig.rLeg.rotation.x = 0.7;
    rig.lKnee.rotation.x = -1.15;
    rig.rKnee.rotation.x = -1.15;
    rig.lBoot.rotation.x = 0.28;
    rig.rBoot.rotation.x = 0.28;
    rig.spine.rotation.x = 0.06;
    rig.chest.rotation.x = state === 'cover' || state === 'peek' ? 0.16 : 0.08;
    if (state === 'cover') {
      rig.rArm.rotation.x = -1.05;
      rig.lArm.rotation.x = -0.95;
      rig.lArm.rotation.z = 0.28;
      rig.rShoulder.rotation.x = -0.12;
    }
    if (state === 'peek') {
      rig.hips.position.x = 0.12;
      rig.hips.position.y -= 0.04;
      rig.chest.rotation.y = 0.52;
      rig.spine.rotation.y = 0.24;
      rig.neck.rotation.y = 0.34;
      rig.head.rotation.y = 0.3;
      rig.rArm.rotation.x = -1.42 + aimPitch;
      rig.lArm.rotation.x = -1.28;
      rig.rShoulder.rotation.x = -0.24;
      rig.lShoulder.rotation.z = 0.22;
      rig.rFore.rotation.x = -0.18;
    }
  }
  if (state === 'jump') {
    rig.lLeg.rotation.x = 0.5;
    rig.rLeg.rotation.x = 0.35;
    rig.lKnee.rotation.x = -0.5;
    rig.rKnee.rotation.x = -0.34;
    rig.lArm.rotation.x = -0.6;
    rig.rArm.rotation.x = -0.4;
    rig.chest.rotation.x = -0.06;
  }
  if (state === 'aim' || state === 'fire') {
    rig.rShoulder.rotation.x = -0.18;
    rig.lShoulder.rotation.x = -0.12;
    rig.rArm.rotation.x = -1.25 + aimPitch;
    rig.lArm.rotation.x = -1.15 + aimPitch;
    rig.rArm.rotation.z = -0.15;
    rig.lArm.rotation.z = 0.35;
    rig.rFore.rotation.x = -0.2;
    rig.lFore.rotation.x = -0.35;
    rig.rHand.rotation.x = -0.08;
    rig.chest.rotation.x = 0.04;
    if (state === 'fire') {
      rig.rArm.rotation.x += Math.sin(t * 28) * 0.04;
      rig.chest.rotation.x = -0.05;
    }
  }
  if (state === 'reload') {
    const cycle = (Math.sin(t * 8) + 1) * 0.5;
    rig.lArm.rotation.x = -0.85 - cycle * 0.55;
    rig.rArm.rotation.x = -1.15;
    rig.lFore.rotation.x = -1.15;
    rig.rFore.rotation.x = -0.35;
    rig.lHand.rotation.z = 0.65;
    rig.rHand.rotation.x = 0.22;
    rig.chest.rotation.y = 0.22;
    rig.chest.rotation.x = 0.12;
    rig.head.rotation.x = 0.28;
    rig.neck.rotation.x = 0.16;
  }
  if (state === 'melee') {
    const swing = Math.sin(t * 16);
    rig.rArm.rotation.x = -2.05;
    rig.rArm.rotation.y = swing * 1.15;
    rig.rFore.rotation.x = -0.45;
    rig.lArm.rotation.x = -1.05;
    rig.lArm.rotation.z = 0.42;
    rig.chest.rotation.y = swing * 0.32;
    rig.torso.rotation.y = swing * 0.18;
    rig.rLeg.rotation.x = 0.48;
    rig.lLeg.rotation.x = -0.18;
    rig.hips.position.y = hipHeight - 0.08;
    rig.spine.rotation.x = 0.12;
    rig.chest.rotation.x = 0.1;
  }
  if (state === 'interact' || state === 'rescue' || state === 'hack') {
    rig.rArm.rotation.x = state === 'hack' ? -1.42 : state === 'rescue' ? -1.28 : -1.18;
    rig.lArm.rotation.x = state === 'rescue' ? -1.22 : state === 'hack' ? -1.38 : -0.72;
    rig.rFore.rotation.x = -0.55;
    rig.lFore.rotation.x = state === 'rescue' || state === 'hack' ? -0.58 : -0.22;
    rig.chest.rotation.x = state === 'hack' ? 0.28 : 0.16;
    rig.neck.rotation.x = 0.18;
    if (state === 'interact') {
      rig.rHand.rotation.x = -0.28;
      rig.rArm.rotation.z = -0.12;
    }
    if (state === 'rescue') {
      rig.hips.position.y = hipHeight - 0.16;
      rig.lLeg.rotation.x = 0.42;
      rig.rLeg.rotation.x = 0.18;
      rig.lKnee.rotation.x = -0.35;
      rig.rArm.rotation.z = -0.28;
      rig.lArm.rotation.z = 0.32;
      rig.head.rotation.y = 0.16;
      rig.chest.rotation.x = 0.22;
    }
    if (state === 'hack') {
      rig.hips.position.y = hipHeight - 0.08;
      rig.head.rotation.x = 0.32;
      rig.lHand.rotation.x = -0.38;
      rig.rHand.rotation.x = -0.42;
      rig.lArm.rotation.z = 0.22;
      rig.rArm.rotation.z = -0.18;
      rig.lFore.rotation.x = -0.72;
      rig.rFore.rotation.x = -0.68;
    }
  }
  if (state === 'hit') {
    rig.chest.rotation.x = 0.22;
    rig.spine.rotation.z = 0.12;
    rig.neck.rotation.z = -0.08;
    rig.head.rotation.z = -0.1;
  }
  if (state === 'downed') {
    rig.root.rotation.x = -1.38;
    rig.hips.position.y = 0.3;
    rig.chest.rotation.x = 0.22;
    rig.lArm.rotation.z = 0.55;
    rig.rArm.rotation.z = -0.45;
    rig.lLeg.rotation.x = 0.2;
    rig.rLeg.rotation.x = -0.15;
  }
  if (state === 'revive') {
    rig.hips.position.y = hipHeight - 0.42;
    rig.lLeg.rotation.x = 1.15;
    rig.rLeg.rotation.x = 0.22;
    rig.lKnee.rotation.x = -1.45;
    rig.rKnee.rotation.x = -0.42;
    rig.lArm.rotation.x = -1.22;
    rig.rArm.rotation.x = -1.12;
    rig.lFore.rotation.x = -0.48;
    rig.rFore.rotation.x = -0.42;
    rig.chest.rotation.x = 0.46;
    rig.head.rotation.x = 0.22;
    rig.spine.rotation.x = 0.12;
  }
  if (state === 'climb' || state === 'mantle') {
    const reach = Math.sin(t * 7);
    rig.lArm.rotation.x = state === 'climb' ? -2.35 + reach * 0.32 : -2.55;
    rig.rArm.rotation.x = state === 'climb' ? -2.35 - reach * 0.32 : -2.28;
    rig.lFore.rotation.x = -0.32;
    rig.rFore.rotation.x = -0.28;
    rig.lLeg.rotation.x = state === 'mantle' ? 1.35 : 0.72 + reach * 0.24;
    rig.rLeg.rotation.x = state === 'mantle' ? 0.38 : 0.28 - reach * 0.24;
    rig.lKnee.rotation.x = state === 'mantle' ? -1.15 : -0.48;
    rig.rKnee.rotation.x = state === 'mantle' ? -0.28 : -0.22;
    rig.chest.rotation.x = 0.28;
    rig.spine.rotation.x = 0.12;
    rig.hips.position.y = hipHeight + (state === 'mantle' ? 0.22 : 0.1);
    rig.head.rotation.x = -0.08;
  }
  if (state === 'drive') {
    rig.lArm.rotation.x = -0.9;
    rig.rArm.rotation.x = -0.9;
    rig.lLeg.rotation.x = 1.1;
    rig.rLeg.rotation.x = 1.1;
    rig.lKnee.rotation.x = -1.0;
    rig.rKnee.rotation.x = -1.0;
    rig.chest.rotation.x = 0.08;
  }
}

export function attachWeapon(rig: HumanoidRig, mesh: THREE.Group): void {
  while (rig.weaponMount.children.length) rig.weaponMount.remove(rig.weaponMount.children[0]);
  rig.weaponMount.add(mesh);
}
