import * as THREE from 'three';
import type { AnimState, FreeRoamCharacterId, WeaponId } from '../core/types';
import type { MaterialLibrary } from '../gfx/Materials';
import { makeCharacterReadable } from '../gfx/LightingRig';
import type { IntruderId } from '../missions/mission01/types';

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

type BuiltHumanoid = Pick<
  HumanoidRig,
  'hips' | 'torso' | 'head' | 'lArm' | 'rArm' | 'lFore' | 'rFore' | 'lLeg' | 'rLeg' | 'lShin' | 'rShin' | 'weaponMount' | 'hair' | 'mask' | 'face'
>;

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, cast = true): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

function limb(mat: THREE.Material, rTop: number, len: number, segs = 16): THREE.Mesh {
  const m = mesh(new THREE.CapsuleGeometry(rTop, len, 8, segs), mat);
  m.position.y = -len / 2;
  return m;
}

function add(parent: THREE.Object3D, child: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Object3D {
  child.position.set(x, y, z);
  parent.add(child);
  return child;
}

function addSerrations(parent: THREE.Group, mat: THREE.Material, count: number, z0: number, y: number, span: number): void {
  for (let i = 0; i < count; i++) {
    const ridge = mesh(new THREE.BoxGeometry(0.064, 0.046, 0.008), mat);
    ridge.position.set(0, y, z0 + (i / Math.max(1, count - 1) - 0.5) * span);
    parent.add(ridge);
  }
}

export function createWeaponMesh(id: WeaponId, mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const metal = id === 'goldAK' ? mats.gold : mats.steel;
  const wood = mats.wood;
  const black = mats.hqBlack;
  if (id === 'pistol') {
    const frame = mesh(new THREE.BoxGeometry(0.068, 0.09, 0.28), black);
    frame.position.set(0, -0.01, 0.02);
    const dust = mesh(new THREE.BoxGeometry(0.062, 0.04, 0.2), black);
    dust.position.set(0, -0.02, -0.16);
    const rail = mesh(new THREE.BoxGeometry(0.05, 0.016, 0.16), mats.steel);
    rail.position.set(0, -0.042, -0.16);
    const slide = mesh(new THREE.BoxGeometry(0.06, 0.055, 0.3), black);
    slide.position.set(0, 0.055, -0.02);
    addSerrations(g, black, 6, 0.1, 0.055, 0.08);
    addSerrations(g, black, 5, -0.12, 0.055, 0.07);
    const grip = mesh(new THREE.BoxGeometry(0.058, 0.17, 0.09), mats.leather);
    grip.position.set(0, -0.13, 0.08);
    grip.rotation.x = 0.18;
    const mag = mesh(new THREE.BoxGeometry(0.04, 0.08, 0.055), black);
    mag.position.set(0, -0.22, 0.1);
    const guard = mesh(new THREE.TorusGeometry(0.028, 0.006, 8, 14, Math.PI), black);
    guard.rotation.y = Math.PI / 2;
    guard.position.set(0, -0.05, 0.02);
    const trigger = mesh(new THREE.BoxGeometry(0.01, 0.035, 0.012), mats.steel);
    trigger.position.set(0, -0.045, 0.03);
    const barrel = mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.06, 12), mats.steel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.04, -0.18);
    const suppressor = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 14), black);
    suppressor.rotation.x = Math.PI / 2;
    suppressor.position.set(0, 0.04, -0.27);
    const optic = mesh(new THREE.BoxGeometry(0.028, 0.028, 0.04), black);
    optic.position.set(0, 0.098, -0.1);
    const lens = mesh(new THREE.SphereGeometry(0.008, 10, 8), new THREE.MeshStandardMaterial({ color: 0xff2a2a, emissive: 0xaa1111, roughness: 0.2 }));
    lens.position.set(0, 0.1, -0.118);
    const rearSight = mesh(new THREE.BoxGeometry(0.03, 0.018, 0.016), black);
    rearSight.position.set(0, 0.092, 0.1);
    g.add(frame, dust, rail, slide, grip, mag, guard, trigger, barrel, suppressor, optic, lens, rearSight);
  } else if (id === 'shotgun') {
    const barrel = mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.72, 14), metal);
    barrel.rotation.x = Math.PI / 2;
    const pump = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 12), black);
    pump.rotation.x = Math.PI / 2;
    pump.position.z = -0.08;
    const stock = mesh(new THREE.BoxGeometry(0.06, 0.1, 0.28), wood);
    stock.position.z = 0.4;
    g.add(barrel, pump, stock);
  } else if (id === 'marksman') {
    const receiver = mesh(new THREE.BoxGeometry(0.07, 0.11, 0.34), black);
    receiver.position.z = 0.02;
    const dust = mesh(new THREE.BoxGeometry(0.062, 0.04, 0.22), black);
    dust.position.set(0, 0.06, -0.02);
    const handguard = mesh(new THREE.BoxGeometry(0.068, 0.08, 0.2), wood);
    handguard.position.set(0, 0.01, -0.24);
    const gas = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.2, 12), black);
    gas.rotation.x = Math.PI / 2;
    gas.position.set(0, 0.055, -0.28);
    const barrel = mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.28, 12), mats.steel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = -0.46;
    const brake = mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.05, 10), black);
    brake.rotation.x = Math.PI / 2;
    brake.position.z = -0.62;
    const frontSight = mesh(new THREE.BoxGeometry(0.016, 0.06, 0.02), black);
    frontSight.position.set(0, 0.07, -0.5);
    const rearSight = mesh(new THREE.BoxGeometry(0.03, 0.035, 0.04), black);
    rearSight.position.set(0, 0.09, 0.08);
    const mag = mesh(new THREE.BoxGeometry(0.042, 0.22, 0.09), black);
    mag.position.set(0, -0.16, -0.02);
    mag.rotation.x = 0.28;
    const grip = mesh(new THREE.BoxGeometry(0.04, 0.13, 0.055), black);
    grip.position.set(0, -0.12, 0.1);
    grip.rotation.x = 0.28;
    const stock = mesh(new THREE.BoxGeometry(0.05, 0.11, 0.26), black);
    stock.position.set(0, 0.01, 0.32);
    const stockPad = mesh(new THREE.BoxGeometry(0.052, 0.13, 0.03), mats.rubber);
    stockPad.position.set(0, 0.0, 0.46);
    const lever = mesh(new THREE.BoxGeometry(0.05, 0.012, 0.08), mats.steel);
    lever.position.set(0.04, 0.05, 0.02);
    g.add(receiver, dust, handguard, gas, barrel, brake, frontSight, rearSight, mag, grip, stock, stockPad, lever);
  } else if (id === 'smg') {
    const body = mesh(new THREE.BoxGeometry(0.075, 0.12, 0.42), metal);
    const mag = mesh(new THREE.BoxGeometry(0.045, 0.18, 0.08), black);
    mag.position.y = -0.12;
    const barrel = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 12), mats.steel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = -0.26;
    g.add(body, mag, barrel);
  } else {
    const receiver = mesh(new THREE.BoxGeometry(0.072, 0.12, 0.36), mats.gold);
    receiver.position.z = 0.02;
    const cover = mesh(new THREE.BoxGeometry(0.066, 0.045, 0.24), mats.gold);
    cover.position.set(0, 0.075, -0.02);
    const handguard = mesh(new THREE.BoxGeometry(0.07, 0.085, 0.2), wood);
    handguard.position.set(0, 0.01, -0.24);
    const mag = mesh(new THREE.BoxGeometry(0.046, 0.24, 0.1), mats.gold);
    mag.position.set(0, -0.16, 0.0);
    mag.rotation.x = 0.34;
    const grip = mesh(new THREE.BoxGeometry(0.042, 0.13, 0.055), wood);
    grip.position.set(0, -0.12, 0.12);
    grip.rotation.x = 0.3;
    const stock = mesh(new THREE.BoxGeometry(0.055, 0.12, 0.28), wood);
    stock.position.set(0, 0.01, 0.34);
    stock.rotation.x = -0.08;
    const barrel = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.3, 14), mats.gold);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = -0.46;
    const gas = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 12), mats.goldSteel);
    gas.rotation.x = Math.PI / 2;
    gas.position.set(0, 0.05, -0.3);
    const frontSight = mesh(new THREE.BoxGeometry(0.018, 0.07, 0.024), mats.gold);
    frontSight.position.set(0, 0.075, -0.5);
    const rearSight = mesh(new THREE.BoxGeometry(0.028, 0.04, 0.04), mats.gold);
    rearSight.position.set(0, 0.1, 0.1);
    const muzzle = mesh(new THREE.CylinderGeometry(0.018, 0.016, 0.04, 10), mats.gold);
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.z = -0.62;
    g.add(receiver, cover, handguard, mag, grip, stock, barrel, gas, frontSight, rearSight, muzzle);
  }
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });
  return g;
}

function buildGuardOne(mats: MaterialLibrary, maskOn: boolean): BuiltHumanoid & { extras: THREE.Object3D[] } {
  const hips = new THREE.Group();
  const torso = new THREE.Group();
  const head = new THREE.Group();
  const lArm = new THREE.Group();
  const rArm = new THREE.Group();
  const lFore = new THREE.Group();
  const rFore = new THREE.Group();
  const lLeg = new THREE.Group();
  const rLeg = new THREE.Group();
  const lShin = new THREE.Group();
  const rShin = new THREE.Group();
  const weaponMount = new THREE.Group();
  const latex = mats.latex;
  const skin = mats.skinTan;
  const hairMat = mats.hair;
  const knit = mats.knit;

  hips.position.y = 0.96;
  const pelvis = mesh(new THREE.SphereGeometry(0.178, 24, 18), latex);
  pelvis.scale.set(1.28, 0.72, 0.94);
  hips.add(pelvis);
  const hipSkinL = mesh(new THREE.SphereGeometry(0.09, 16, 12), skin);
  hipSkinL.scale.set(1.05, 0.7, 0.9);
  add(hips, hipSkinL, -0.12, -0.04, 0.02);
  const hipSkinR = hipSkinL.clone();
  hipSkinR.position.x = 0.12;
  hips.add(hipSkinR);

  const belt = mesh(new THREE.TorusGeometry(0.175, 0.018, 10, 28), mats.leather);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.08;
  hips.add(belt);
  const buckle = mesh(new THREE.BoxGeometry(0.07, 0.05, 0.03), mats.gold);
  buckle.position.set(0, 0.08, 0.17);
  hips.add(buckle);

  torso.position.y = 0.16;
  hips.add(torso);
  const waist = mesh(new THREE.CylinderGeometry(0.118, 0.152, 0.18, 20), latex);
  waist.position.y = 0.1;
  torso.add(waist);
  const chest = mesh(new THREE.CapsuleGeometry(0.158, 0.34, 8, 18), latex);
  chest.position.y = 0.3;
  torso.add(chest);
  const bustL = mesh(new THREE.SphereGeometry(0.09, 18, 14), latex);
  bustL.scale.set(1.05, 0.9, 1.15);
  add(torso, bustL, -0.07, 0.4, 0.1);
  const bustR = bustL.clone();
  bustR.position.x = 0.07;
  torso.add(bustR);
  const zipper = mesh(new THREE.BoxGeometry(0.012, 0.28, 0.012), mats.gold);
  zipper.position.set(0, 0.3, 0.155);
  torso.add(zipper);
  const neckline = mesh(new THREE.TorusGeometry(0.07, 0.01, 8, 18), latex);
  neckline.rotation.x = Math.PI / 2.4;
  neckline.position.set(0, 0.5, 0.04);
  torso.add(neckline);
  const collarSkin = mesh(new THREE.SphereGeometry(0.07, 16, 12), skin);
  collarSkin.scale.set(1.1, 0.55, 0.8);
  collarSkin.position.set(0, 0.52, 0.05);
  torso.add(collarSkin);

  head.position.y = 0.64;
  torso.add(head);
  const skull = mesh(new THREE.SphereGeometry(0.128, 22, 18), skin);
  skull.scale.set(0.96, 1.08, 1.02);
  head.add(skull);
  const neck = mesh(new THREE.CylinderGeometry(0.05, 0.058, 0.1, 14), skin);
  neck.position.y = -0.12;
  head.add(neck);

  const hair = new THREE.Group();
  const cap = mesh(new THREE.SphereGeometry(0.14, 20, 16), hairMat);
  cap.scale.set(1.08, 0.7, 1.1);
  cap.position.set(0, 0.05, -0.02);
  hair.add(cap);
  const rear = mesh(new THREE.SphereGeometry(0.13, 16, 14), hairMat);
  rear.scale.set(1.32, 1.85, 0.92);
  rear.position.set(0, -0.18, -0.12);
  hair.add(rear);
  const cascade = mesh(new THREE.CapsuleGeometry(0.11, 0.42, 6, 12), hairMat);
  cascade.position.set(0, -0.42, -0.14);
  hair.add(cascade);
  for (let i = 0; i < 12; i++) {
    const side = i < 6 ? -1 : 1;
    const k = i % 6;
    const lock = mesh(new THREE.CapsuleGeometry(0.026 + (k % 2) * 0.006, 0.52 + k * 0.05, 6, 10), hairMat);
    lock.position.set(side * (0.08 + k * 0.016), -0.38 - k * 0.03, -0.06 - k * 0.014);
    lock.rotation.z = side * (0.22 + k * 0.04);
    lock.rotation.x = 0.12 + k * 0.03;
    lock.rotation.y = side * (0.18 + k * 0.035);
    hair.add(lock);
  }
  head.add(hair);

  const mask = new THREE.Group();
  const hood = mesh(new THREE.SphereGeometry(0.136, 22, 18), knit);
  hood.scale.set(1.04, 1.08, 1.06);
  mask.add(hood);
  const eyeCut = mesh(new THREE.SphereGeometry(0.055, 14, 12), skin);
  eyeCut.scale.set(1.85, 0.62, 0.5);
  eyeCut.position.set(0, 0.024, 0.108);
  mask.add(eyeCut);
  const lipCut = mesh(new THREE.SphereGeometry(0.032, 12, 10), skin);
  lipCut.scale.set(1.4, 0.75, 0.55);
  lipCut.position.set(0, -0.055, 0.118);
  mask.add(lipCut);
  head.add(mask);

  const face = new THREE.Group();
  const eyeWhiteL = mesh(new THREE.SphereGeometry(0.02, 10, 8), new THREE.MeshStandardMaterial({ color: 0xf2efe8, roughness: 0.35 }));
  const eyeWhiteR = eyeWhiteL.clone();
  eyeWhiteL.position.set(-0.038, 0.024, 0.12);
  eyeWhiteR.position.set(0.038, 0.024, 0.12);
  const irisL = mesh(new THREE.SphereGeometry(0.011, 10, 8), new THREE.MeshStandardMaterial({ color: 0x3a2414, roughness: 0.25 }));
  const irisR = irisL.clone();
  irisL.position.set(-0.038, 0.024, 0.134);
  irisR.position.set(0.038, 0.024, 0.134);
  const lips = mesh(new THREE.SphereGeometry(0.022, 12, 10), new THREE.MeshPhysicalMaterial({ color: 0xb45a62, roughness: 0.38, clearcoat: 0.4 }));
  lips.scale.set(1.35, 0.55, 0.7);
  lips.position.set(0, -0.055, 0.128);
  face.add(eyeWhiteL, eyeWhiteR, irisL, irisR, lips);
  head.add(face);

  const shoulderY = 0.5;
  lArm.position.set(-0.2, shoulderY, 0);
  rArm.position.set(0.2, shoulderY, 0);
  torso.add(lArm, rArm);
  const shoulderL = mesh(new THREE.SphereGeometry(0.058, 14, 12), skin);
  const shoulderR = shoulderL.clone();
  lArm.add(shoulderL);
  rArm.add(shoulderR);
  const lUpper = limb(skin, 0.052, 0.26, 16);
  const rUpper = limb(skin, 0.052, 0.26, 16);
  lArm.add(lUpper);
  rArm.add(rUpper);
  const tattoo = mesh(new THREE.CylinderGeometry(0.056, 0.05, 0.22, 18, 1, true), mats.tattoo);
  tattoo.position.y = -0.13;
  rArm.add(tattoo);
  const tattooBand = mesh(new THREE.CylinderGeometry(0.057, 0.052, 0.08, 16, 1, true), mats.tattoo);
  tattooBand.position.y = -0.02;
  rArm.add(tattooBand);
  lFore.position.y = -0.3;
  rFore.position.y = -0.3;
  lArm.add(lFore);
  rArm.add(rFore);
  lFore.add(limb(skin, 0.042, 0.22, 14));
  rFore.add(limb(skin, 0.042, 0.22, 14));
  const cuffL = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 14), mats.leather);
  const cuffR = cuffL.clone();
  cuffL.position.y = -0.2;
  cuffR.position.y = -0.2;
  lFore.add(cuffL);
  rFore.add(cuffR);
  const gloveL = mesh(new THREE.SphereGeometry(0.048, 14, 12), mats.leather);
  gloveL.scale.set(0.9, 1.15, 1.05);
  const gloveR = gloveL.clone();
  gloveL.position.y = -0.28;
  gloveR.position.y = -0.28;
  lFore.add(gloveL);
  rFore.add(gloveR);

  lLeg.position.set(-0.095, -0.02, 0);
  rLeg.position.set(0.095, -0.02, 0);
  hips.add(lLeg, rLeg);
  lLeg.add(limb(skin, 0.078, 0.28, 16));
  rLeg.add(limb(skin, 0.078, 0.28, 16));
  const shaftL = mesh(new THREE.CylinderGeometry(0.082, 0.07, 0.2, 16), latex);
  shaftL.position.y = -0.24;
  const shaftR = shaftL.clone();
  lLeg.add(shaftL);
  rLeg.add(shaftR);
  const holster = mesh(new THREE.BoxGeometry(0.07, 0.16, 0.09), mats.leather);
  holster.position.set(0.07, -0.08, 0.02);
  rLeg.add(holster);
  const holsterStrap = mesh(new THREE.TorusGeometry(0.08, 0.01, 8, 16), mats.leather);
  holsterStrap.rotation.x = Math.PI / 2;
  holsterStrap.position.y = -0.02;
  rLeg.add(holsterStrap);
  const pistolHint = mesh(new THREE.BoxGeometry(0.03, 0.1, 0.04), mats.hqBlack);
  pistolHint.position.set(0.08, -0.1, 0.05);
  rLeg.add(pistolHint);

  lShin.position.y = -0.4;
  rShin.position.y = -0.4;
  lLeg.add(lShin);
  rLeg.add(rShin);
  const bootL = limb(latex, 0.062, 0.46, 16);
  const bootR = limb(latex, 0.062, 0.46, 16);
  lShin.add(bootL);
  rShin.add(bootR);
  const bootTopL = mesh(new THREE.TorusGeometry(0.064, 0.012, 8, 16), latex);
  bootTopL.rotation.x = Math.PI / 2;
  const bootTopR = bootTopL.clone();
  lShin.add(bootTopL);
  rShin.add(bootTopR);
  const heelL = mesh(new THREE.BoxGeometry(0.038, 0.13, 0.038), latex);
  const heelR = heelL.clone();
  heelL.position.set(0, -0.52, -0.04);
  heelR.position.set(0, -0.52, -0.04);
  lShin.add(heelL);
  rShin.add(heelR);
  const toeL = mesh(new THREE.SphereGeometry(0.046, 12, 10), latex);
  toeL.scale.set(0.82, 0.48, 1.45);
  const toeR = toeL.clone();
  toeL.position.set(0, -0.5, 0.055);
  toeR.position.set(0, -0.5, 0.055);
  lShin.add(toeL);
  rShin.add(toeR);

  weaponMount.position.set(0.02, -0.26, 0.08);
  rFore.add(weaponMount);

  mask.visible = maskOn;
  face.visible = true;
  hair.visible = true;

  return { hips, torso, head, lArm, rArm, lFore, rFore, lLeg, rLeg, lShin, rShin, weaponMount, hair, mask, face, extras: [] };
}

function buildGuardTwo(mats: MaterialLibrary): BuiltHumanoid & { extras: THREE.Object3D[] } {
  const hips = new THREE.Group();
  const torso = new THREE.Group();
  const head = new THREE.Group();
  const lArm = new THREE.Group();
  const rArm = new THREE.Group();
  const lFore = new THREE.Group();
  const rFore = new THREE.Group();
  const lLeg = new THREE.Group();
  const rLeg = new THREE.Group();
  const lShin = new THREE.Group();
  const rShin = new THREE.Group();
  const weaponMount = new THREE.Group();
  const cloth = mats.tactical.clone();
  cloth.color.set(0x2c3a4e);
  const armor = mats.hqBlack;

  hips.position.y = 1.04;
  const pelvis = mesh(new THREE.SphereGeometry(0.19, 20, 16), cloth);
  pelvis.scale.set(1.12, 0.72, 0.9);
  hips.add(pelvis);

  const belt = mesh(new THREE.TorusGeometry(0.2, 0.022, 10, 28), mats.leather);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.1;
  hips.add(belt);
  const beltBuckle = mesh(new THREE.BoxGeometry(0.08, 0.05, 0.03), mats.steel);
  beltBuckle.position.set(0, 0.1, 0.19);
  hips.add(beltBuckle);
  for (let i = 0; i < 4; i++) {
    const pouch = mesh(new THREE.BoxGeometry(0.07, 0.08, 0.05), armor);
    pouch.position.set(-0.16 + i * 0.1, 0.08, 0.16);
    hips.add(pouch);
  }

  torso.position.y = 0.16;
  hips.add(torso);
  const chest = mesh(new THREE.CapsuleGeometry(0.23, 0.42, 8, 18), cloth);
  chest.position.y = 0.28;
  torso.add(chest);
  const plate = mesh(new THREE.BoxGeometry(0.42, 0.42, 0.2), armor);
  plate.position.set(0, 0.32, 0.02);
  torso.add(plate);
  const plateFront = mesh(new THREE.BoxGeometry(0.34, 0.28, 0.06), mats.steel);
  plateFront.position.set(0, 0.34, 0.16);
  torso.add(plateFront);
  const plateBack = mesh(new THREE.BoxGeometry(0.34, 0.3, 0.05), armor);
  plateBack.position.set(0, 0.34, -0.14);
  torso.add(plateBack);
  const backPouch = mesh(new THREE.BoxGeometry(0.16, 0.12, 0.06), armor);
  backPouch.position.set(0, 0.18, -0.16);
  torso.add(backPouch);
  for (let i = 0; i < 3; i++) {
    const mag = mesh(new THREE.BoxGeometry(0.07, 0.12, 0.05), armor);
    mag.position.set(-0.1 + i * 0.1, 0.22, 0.2);
    torso.add(mag);
  }
  const radio = mesh(new THREE.BoxGeometry(0.08, 0.12, 0.05), armor);
  radio.position.set(-0.16, 0.46, 0.12);
  torso.add(radio);
  const shoulderPadL = mesh(new THREE.SphereGeometry(0.09, 14, 12), armor);
  shoulderPadL.scale.set(1.2, 0.7, 1);
  add(torso, shoulderPadL, -0.24, 0.5, 0);
  const shoulderPadR = shoulderPadL.clone();
  shoulderPadR.position.x = 0.24;
  torso.add(shoulderPadR);

  for (let i = 0; i < 14; i++) {
    const round = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.07, 10), mats.gold);
    round.rotation.z = Math.PI / 2;
    round.rotation.y = 0.55;
    round.position.set(-0.18 + i * 0.028, 0.5 - i * 0.028, 0.2);
    torso.add(round);
    const tip = mesh(new THREE.SphereGeometry(0.016, 8, 8), mats.goldSteel);
    tip.position.set(-0.18 + i * 0.028, 0.5 - i * 0.028, 0.235);
    torso.add(tip);
  }
  const band = mesh(new THREE.BoxGeometry(0.46, 0.035, 0.04), mats.leather);
  band.rotation.z = -0.7;
  band.position.set(0.02, 0.32, 0.2);
  torso.add(band);

  head.position.y = 0.64;
  torso.add(head);
  const skull = mesh(new THREE.SphereGeometry(0.13, 18, 14), mats.skinLight);
  head.add(skull);
  const helmet = mesh(new THREE.SphereGeometry(0.168, 22, 18), armor);
  helmet.scale.set(1.08, 0.98, 1.12);
  helmet.position.y = 0.03;
  head.add(helmet);
  const brim = mesh(new THREE.TorusGeometry(0.15, 0.018, 8, 22), armor);
  brim.rotation.x = Math.PI / 2;
  brim.position.y = 0.02;
  head.add(brim);
  const visor = mesh(new THREE.SphereGeometry(0.15, 22, 16), mats.visorGlass);
  visor.scale.set(1.18, 0.62, 0.7);
  visor.position.set(0, 0.005, 0.12);
  head.add(visor);
  const visorRim = mesh(new THREE.TorusGeometry(0.125, 0.014, 8, 22), armor);
  visorRim.position.set(0, 0.005, 0.125);
  head.add(visorRim);
  const headsetL = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.04, 14), armor);
  headsetL.rotation.z = Math.PI / 2;
  headsetL.position.set(-0.16, 0.01, 0);
  head.add(headsetL);
  const headsetR = headsetL.clone();
  headsetR.position.x = 0.16;
  head.add(headsetR);
  const chin = mesh(new THREE.BoxGeometry(0.12, 0.06, 0.08), armor);
  chin.position.set(0, -0.1, 0.08);
  head.add(chin);
  const mic = mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.1, 8), mats.steel);
  mic.rotation.z = 0.8;
  mic.position.set(-0.08, -0.08, 0.1);
  head.add(mic);

  const hair = new THREE.Group();
  hair.visible = false;
  head.add(hair);
  const mask = mesh(new THREE.SphereGeometry(0.01, 4, 4), armor);
  mask.visible = false;
  head.add(mask);
  const face = new THREE.Group();
  face.visible = false;
  head.add(face);

  const shoulderY = 0.5;
  lArm.position.set(-0.25, shoulderY, 0);
  rArm.position.set(0.25, shoulderY, 0);
  torso.add(lArm, rArm);
  lArm.add(limb(cloth, 0.075, 0.26, 16));
  rArm.add(limb(cloth, 0.075, 0.26, 16));
  lFore.position.y = -0.3;
  rFore.position.y = -0.3;
  lArm.add(lFore);
  rArm.add(rFore);
  lFore.add(limb(cloth, 0.058, 0.24, 14));
  rFore.add(limb(cloth, 0.058, 0.24, 14));
  const gloveL = mesh(new THREE.SphereGeometry(0.055, 14, 12), mats.leather);
  gloveL.scale.set(0.95, 1.15, 1.05);
  const gloveR = gloveL.clone();
  gloveL.position.y = -0.28;
  gloveR.position.y = -0.28;
  lFore.add(gloveL);
  rFore.add(gloveR);

  lLeg.position.set(-0.1, -0.02, 0);
  rLeg.position.set(0.1, -0.02, 0);
  hips.add(lLeg, rLeg);
  lLeg.add(limb(cloth, 0.085, 0.34, 16));
  rLeg.add(limb(cloth, 0.085, 0.34, 16));
  const cargoL = mesh(new THREE.BoxGeometry(0.08, 0.12, 0.05), cloth);
  cargoL.position.set(-0.08, -0.16, 0.02);
  lLeg.add(cargoL);
  const cargoR = cargoL.clone();
  cargoR.position.x = 0.08;
  rLeg.add(cargoR);
  const holster = mesh(new THREE.BoxGeometry(0.07, 0.16, 0.08), mats.leather);
  holster.position.set(0.09, -0.1, 0.02);
  rLeg.add(holster);

  lShin.position.y = -0.4;
  rShin.position.y = -0.4;
  lLeg.add(lShin);
  rLeg.add(rShin);
  lShin.add(limb(cloth, 0.07, 0.2, 14));
  rShin.add(limb(cloth, 0.07, 0.2, 14));
  const kneeL = mesh(new THREE.SphereGeometry(0.075, 14, 12), armor);
  kneeL.scale.set(1.05, 0.85, 0.7);
  kneeL.position.set(0, 0.02, 0.06);
  const kneeR = kneeL.clone();
  lShin.add(kneeL);
  rShin.add(kneeR);
  const bootL = limb(mats.combatLeather, 0.074, 0.24, 16);
  bootL.position.y = -0.22;
  const bootR = bootL.clone();
  lShin.add(bootL);
  rShin.add(bootR);
  const bootCuffL = mesh(new THREE.TorusGeometry(0.076, 0.012, 8, 16), mats.combatLeather);
  bootCuffL.rotation.x = Math.PI / 2;
  bootCuffL.position.y = -0.12;
  const bootCuffR = bootCuffL.clone();
  lShin.add(bootCuffL);
  rShin.add(bootCuffR);
  const soleL = mesh(new THREE.BoxGeometry(0.1, 0.04, 0.2), mats.rubber);
  const soleR = soleL.clone();
  soleL.position.set(0, -0.4, 0.03);
  soleR.position.set(0, -0.4, 0.03);
  lShin.add(soleL);
  rShin.add(soleR);

  weaponMount.position.set(0.02, -0.26, 0.08);
  rFore.add(weaponMount);

  return { hips, torso, head, lArm, rArm, lFore, rFore, lLeg, rLeg, lShin, rShin, weaponMount, hair, mask, face, extras: [] };
}

function blankParts(): BuiltHumanoid {
  return {
    hips: new THREE.Group(),
    torso: new THREE.Group(),
    head: new THREE.Group(),
    lArm: new THREE.Group(),
    rArm: new THREE.Group(),
    lFore: new THREE.Group(),
    rFore: new THREE.Group(),
    lLeg: new THREE.Group(),
    rLeg: new THREE.Group(),
    lShin: new THREE.Group(),
    rShin: new THREE.Group(),
    weaponMount: new THREE.Group(),
    hair: new THREE.Group(),
    mask: new THREE.Group(),
    face: new THREE.Group(),
  };
}

function matteBlack(color = 0x0c0d10): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.06 });
}

function solidCloth(color: number, roughness = 0.86): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.03 });
}

function blackKnit(mats: MaterialLibrary, color = 0x07080a): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    map: mats.knit.map,
    normalMap: mats.knit.normalMap,
    roughness: 1,
    metalness: 0,
    envMapIntensity: 0.04,
    emissive: color,
    emissiveIntensity: 0.22,
  });
}

const civilianFaceMaps: Partial<Record<'man' | 'woman', THREE.Texture>> = {};

function civilianFaceTexture(woman: boolean): THREE.Texture {
  const key = woman ? 'woman' : 'man';
  const cached = civilianFaceMaps[key];
  if (cached) return cached;
  const tex = new THREE.TextureLoader().load(`./assets/characters/civilian-${key}-face.png`);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  civilianFaceMaps[key] = tex;
  return tex;
}

function addPhotoFace(head: THREE.Group, woman: boolean): void {
  const mat = new THREE.MeshBasicMaterial({
    map: civilianFaceTexture(woman),
    transparent: true,
    alphaTest: 0.12,
    side: THREE.FrontSide,
    toneMapped: false,
    depthWrite: true,
  });
  const width = woman ? 0.214 : 0.208;
  const height = woman ? 0.226 : 0.222;
  const geo = new THREE.PlaneGeometry(width, height, 20, 20);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const nx = x / (width * 0.5);
    const ny = y / (height * 0.5);
    const wrap = Math.max(0, 1 - nx * nx * 0.8 - ny * ny * 0.38);
    pos.setZ(i, wrap * 0.03);
  }
  geo.computeVertexNormals();
  const card = mesh(geo, mat, false);
  card.position.set(0, woman ? 0.012 : 0.01, 0.08);
  card.renderOrder = 2;
  head.add(card);
}

function addBalaclava(head: THREE.Group, mask: THREE.Object3D, face: THREE.Object3D, mats: MaterialLibrary, ponytail = false): void {
  const knit = blackKnit(mats);
  const hood = mesh(new THREE.SphereGeometry(0.136, 22, 18), knit);
  hood.scale.set(1.02, 1.16, 0.98);
  mask.add(hood);
  const neck = mesh(new THREE.CylinderGeometry(0.066, 0.074, 0.12, 16), knit);
  neck.position.y = -0.128;
  mask.add(neck);
  const rib = blackKnit(mats, 0x101218);
  for (let i = 0; i < 8; i++) {
    const band = mesh(new THREE.TorusGeometry(0.122 - i * 0.0024, 0.0034, 6, 18), rib);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.082 - i * 0.022;
    mask.add(band);
  }
  const skin = new THREE.MeshStandardMaterial({ color: 0x8a6248, roughness: 0.7, metalness: 0.02 });
  const eyeHoleL = mesh(new THREE.SphereGeometry(0.016, 12, 10), skin);
  eyeHoleL.scale.set(1.18, 0.52, 0.32);
  eyeHoleL.position.set(-0.032, 0.024, 0.132);
  const eyeHoleR = eyeHoleL.clone();
  eyeHoleR.position.x = 0.032;
  mask.add(eyeHoleL, eyeHoleR);
  const lipCut = mesh(new THREE.SphereGeometry(0.014, 12, 10), skin);
  lipCut.scale.set(1.12, 0.46, 0.3);
  lipCut.position.set(0, -0.048, 0.136);
  mask.add(lipCut);
  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xd8d0c4, roughness: 0.42 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.32 });
  const eyeL = mesh(new THREE.SphereGeometry(0.0075, 8, 8), eyeWhite);
  const eyeR = eyeL.clone();
  eyeL.position.set(-0.032, 0.024, 0.142);
  eyeR.position.set(0.032, 0.024, 0.142);
  const irisL = mesh(new THREE.SphereGeometry(0.0048, 8, 8), irisMat);
  const irisR = irisL.clone();
  irisL.position.set(-0.032, 0.024, 0.148);
  irisR.position.set(0.032, 0.024, 0.148);
  const lips = mesh(new THREE.SphereGeometry(0.009, 10, 8), new THREE.MeshStandardMaterial({ color: 0x6e3e38, roughness: 0.52 }));
  lips.scale.set(1.12, 0.38, 0.36);
  lips.position.set(0, -0.048, 0.144);
  mask.add(eyeL, eyeR, irisL, irisR, lips);
  if (ponytail) {
    const hair = mats.hair.clone();
    hair.color.set(0x1a100c);
    hair.roughness = 0.72;
    hair.metalness = 0.04;
    hair.clearcoat = 0.08;
    hair.envMapIntensity = 0.4;
    const tail = mesh(new THREE.CapsuleGeometry(0.028, 0.46, 6, 10), hair);
    tail.position.set(0.012, -0.12, -0.205);
    tail.rotation.x = 0.58;
    head.add(tail);
    const tie = mesh(new THREE.SphereGeometry(0.024, 10, 8), hair);
    tie.position.set(0.008, 0.048, -0.148);
    head.add(tie);
    const fall = mesh(new THREE.CapsuleGeometry(0.02, 0.28, 6, 8), hair);
    fall.position.set(0.02, -0.36, -0.255);
    fall.rotation.x = 0.14;
    head.add(fall);
    const wispL = mesh(new THREE.SphereGeometry(0.022, 8, 8), hair);
    wispL.scale.set(0.42, 1.45, 0.55);
    wispL.position.set(-0.1, -0.028, -0.012);
    const wispR = wispL.clone();
    wispR.position.x = 0.1;
    head.add(wispL, wispR);
  }
  head.add(mask);
  face.visible = false;
  head.add(face);
}

function addBoots(lShin: THREE.Group, rShin: THREE.Group, mats: MaterialLibrary, tall = false, black = false): void {
  const bootMat = black ? matteBlack(0x0b0c0e) : mats.combatLeather;
  bootMat.roughness = 0.72;
  const len = tall ? 0.3 : 0.22;
  const bootL = limb(bootMat, 0.07, len, 14);
  bootL.position.y = tall ? -0.17 : -0.2;
  const bootR = bootL.clone();
  lShin.add(bootL);
  rShin.add(bootR);
  const cuffL = mesh(new THREE.TorusGeometry(0.072, 0.013, 8, 16), bootMat);
  cuffL.rotation.x = Math.PI / 2;
  cuffL.position.y = tall ? -0.06 : -0.12;
  const cuffR = cuffL.clone();
  lShin.add(cuffL);
  rShin.add(cuffR);
  const soleL = mesh(new THREE.BoxGeometry(0.108, 0.042, 0.24), mats.rubber);
  const soleR = soleL.clone();
  soleL.position.set(0, -0.4, 0.045);
  soleR.position.set(0, -0.4, 0.045);
  lShin.add(soleL);
  rShin.add(soleR);
  const toeL = mesh(new THREE.SphereGeometry(0.05, 10, 8), bootMat);
  toeL.scale.set(0.92, 0.5, 1.4);
  const toeR = toeL.clone();
  toeL.position.set(0, -0.4, 0.11);
  toeR.position.set(0, -0.4, 0.11);
  lShin.add(toeL);
  rShin.add(toeR);
  if (black) {
    for (let i = 0; i < 4; i++) {
      const lace = mesh(new THREE.BoxGeometry(0.05, 0.008, 0.012), mats.rubber);
      lace.position.set(0, -0.14 - i * 0.04, 0.062);
      lShin.add(lace);
      rShin.add(lace.clone());
    }
  }
}

function buildIntruder(role: IntruderId, mats: MaterialLibrary): BuiltHumanoid {
  const parts = blankParts();
  const cloth = solidCloth(role === 'hacker' ? 0x12141a : role === 'scout' ? 0x121418 : role === 'enforcer' ? 0x101216 : 0x2c3138);
  const hoodie = solidCloth(0x3a3f48, 0.92);
  const jeans = solidCloth(0x161a24, 0.82);
  const cargo = solidCloth(role === 'breacher' ? 0x2a2e36 : role === 'hacker' ? 0x161920 : 0x181c24, 0.84);
  const vest = solidCloth(role === 'breacher' ? 0x101218 : 0x101216, 0.8);
  const kit = matteBlack(0x0c0d10);
  const stitch = solidCloth(role === 'breacher' ? 0x4a505a : 0x2a2e36, 0.78);
  const scoutPants = solidCloth(0x14161c, 0.84);
  const pants = role === 'enforcer' ? jeans : role === 'scout' ? scoutPants : cargo;
  const hipY = role === 'enforcer' ? 1.04 : role === 'breacher' ? 1.01 : role === 'scout' ? 0.96 : 0.98;
  parts.hips.position.y = hipY;
  const pelvisR = role === 'enforcer' ? 0.21 : role === 'breacher' ? 0.195 : role === 'scout' ? 0.155 : 0.168;
  const pelvis = mesh(new THREE.SphereGeometry(pelvisR, 16, 12), pants);
  pelvis.scale.set(role === 'scout' ? 1.0 : 1.12, 0.7, 0.88);
  parts.hips.add(pelvis);
  const belt = mesh(new THREE.TorusGeometry(role === 'scout' ? 0.168 : 0.188, role === 'scout' ? 0.024 : 0.02, 8, 22), mats.leather);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.08;
  parts.hips.add(belt);
  const buckle = mesh(new THREE.BoxGeometry(0.05, 0.04, 0.025), mats.steel);
  buckle.position.set(0, 0.08, 0.17);
  parts.hips.add(buckle);

  parts.torso.position.y = 0.16;
  parts.hips.add(parts.torso);
  const chestR = role === 'enforcer' ? 0.22 : role === 'breacher' ? 0.205 : role === 'scout' ? 0.152 : 0.172;
  const chest = mesh(new THREE.CapsuleGeometry(chestR, 0.4, 8, 16), cloth);
  chest.position.y = 0.28;
  parts.torso.add(chest);

  if (role === 'hacker') {
    const windbreaker = mesh(new THREE.CapsuleGeometry(0.184, 0.42, 8, 16), cloth);
    windbreaker.position.y = 0.28;
    parts.torso.add(windbreaker);
    const zipper = mesh(new THREE.BoxGeometry(0.014, 0.4, 0.016), stitch);
    zipper.position.set(0, 0.28, 0.195);
    parts.torso.add(zipper);
    const zipPull = mesh(new THREE.BoxGeometry(0.016, 0.026, 0.014), mats.steel);
    zipPull.position.set(0, 0.1, 0.205);
    parts.torso.add(zipPull);
    const strap = mesh(new THREE.BoxGeometry(0.034, 0.56, 0.02), kit);
    strap.position.set(-0.01, 0.28, 0.205);
    strap.rotation.z = -0.72;
    parts.torso.add(strap);
    const buckle = mesh(new THREE.BoxGeometry(0.032, 0.026, 0.018), mats.steel);
    buckle.position.set(-0.13, 0.42, 0.215);
    parts.torso.add(buckle);
    const bag = mesh(new THREE.BoxGeometry(0.26, 0.15, 0.1), kit);
    bag.position.set(0.15, 0.1, 0.17);
    bag.rotation.z = -0.48;
    parts.torso.add(bag);
    const bagFlap = mesh(new THREE.BoxGeometry(0.24, 0.046, 0.102), stitch);
    bagFlap.position.set(0.15, 0.168, 0.175);
    bagFlap.rotation.z = -0.48;
    parts.torso.add(bagFlap);
    const hem = mesh(new THREE.TorusGeometry(0.176, 0.018, 8, 18), cloth);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = 0.06;
    parts.torso.add(hem);
  }

  if (role === 'breacher') {
    const zipHoodie = mesh(new THREE.CapsuleGeometry(0.208, 0.44, 8, 16), hoodie);
    zipHoodie.position.y = 0.27;
    parts.torso.add(zipHoodie);
    const jacketBody = mesh(new THREE.CapsuleGeometry(0.216, 0.3, 8, 16), cloth);
    jacketBody.position.y = 0.32;
    parts.torso.add(jacketBody);
    const hoodieCollar = mesh(new THREE.TorusGeometry(0.1, 0.032, 8, 16), hoodie);
    hoodieCollar.rotation.x = Math.PI / 2.15;
    hoodieCollar.position.set(0, 0.52, 0.04);
    parts.torso.add(hoodieCollar);
    const hoodieZip = mesh(new THREE.BoxGeometry(0.014, 0.28, 0.016), stitch);
    hoodieZip.position.set(0, 0.18, 0.215);
    parts.torso.add(hoodieZip);
    const zipPull = mesh(new THREE.BoxGeometry(0.016, 0.028, 0.014), mats.steel);
    zipPull.position.set(0, 0.08, 0.222);
    parts.torso.add(zipPull);
    const plate = mesh(new THREE.BoxGeometry(0.38, 0.24, 0.08), vest);
    plate.position.set(0, 0.4, 0.15);
    parts.torso.add(plate);
    const plateBack = mesh(new THREE.BoxGeometry(0.36, 0.3, 0.06), vest);
    plateBack.position.set(0, 0.36, -0.16);
    parts.torso.add(plateBack);
    for (let row = 0; row < 3; row++) {
      const molle = mesh(new THREE.BoxGeometry(0.34, 0.016, 0.018), stitch);
      molle.position.set(0, 0.34 + row * 0.05, 0.196);
      parts.torso.add(molle);
    }
    for (let i = 0; i < 4; i++) {
      const pouch = mesh(new THREE.BoxGeometry(0.088, 0.15, 0.07), stitch);
      pouch.position.set(-0.132 + i * 0.088, 0.22, 0.2);
      parts.torso.add(pouch);
      const flap = mesh(new THREE.BoxGeometry(0.082, 0.03, 0.072), vest);
      flap.position.set(-0.132 + i * 0.088, 0.292, 0.206);
      parts.torso.add(flap);
    }
    for (const side of [-1, 1]) {
      const strap = mesh(new THREE.BoxGeometry(0.05, 0.34, 0.036), stitch);
      strap.position.set(side * 0.15, 0.46, 0.1);
      parts.torso.add(strap);
      for (let row = 0; row < 4; row++) {
        const molle = mesh(new THREE.BoxGeometry(0.046, 0.016, 0.018), vest);
        molle.position.set(side * 0.15, 0.34 + row * 0.048, 0.128);
        parts.torso.add(molle);
      }
    }
    const hem = mesh(new THREE.TorusGeometry(0.21, 0.028, 8, 18), cloth);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = 0.04;
    parts.torso.add(hem);
    const jacketHem = mesh(new THREE.CylinderGeometry(0.2, 0.208, 0.08, 16), cloth);
    jacketHem.position.y = 0.02;
    parts.torso.add(jacketHem);
  }

  if (role === 'enforcer') {
    const turtleneck = mesh(new THREE.CylinderGeometry(0.076, 0.088, 0.12, 14), kit);
    turtleneck.position.y = 0.54;
    parts.torso.add(turtleneck);
    const bomberBack = mesh(new THREE.BoxGeometry(0.48, 0.46, 0.12), cloth);
    bomberBack.position.set(0, 0.3, -0.16);
    parts.torso.add(bomberBack);
    const quilt = mesh(new THREE.BoxGeometry(0.28, 0.4, 0.12), vest);
    quilt.position.set(0, 0.3, 0.15);
    parts.torso.add(quilt);
    for (let row = 0; row < 8; row++) {
      const rib = mesh(new THREE.BoxGeometry(0.26, 0.018, 0.03), stitch);
      rib.position.set(0, 0.14 + row * 0.042, 0.218);
      parts.torso.add(rib);
    }
    const vestZip = mesh(new THREE.BoxGeometry(0.012, 0.36, 0.016), mats.steel);
    vestZip.position.set(0, 0.3, 0.228);
    parts.torso.add(vestZip);
    const jacketL = mesh(new THREE.BoxGeometry(0.15, 0.46, 0.2), cloth);
    jacketL.position.set(-0.28, 0.3, -0.01);
    jacketL.rotation.y = 0.28;
    const jacketR = jacketL.clone();
    jacketR.position.x = 0.28;
    jacketR.rotation.y = -0.28;
    parts.torso.add(jacketL, jacketR);
    const lapelL = mesh(new THREE.BoxGeometry(0.08, 0.34, 0.03), stitch);
    lapelL.position.set(-0.14, 0.34, 0.22);
    lapelL.rotation.z = 0.18;
    const lapelR = lapelL.clone();
    lapelR.position.x = 0.14;
    lapelR.rotation.z = -0.18;
    parts.torso.add(lapelL, lapelR);
    const zipL = mesh(new THREE.BoxGeometry(0.012, 0.4, 0.014), mats.steel);
    zipL.position.set(-0.145, 0.3, 0.24);
    const zipR = zipL.clone();
    zipR.position.x = 0.145;
    parts.torso.add(zipL, zipR);
    const beltBuckle = mesh(new THREE.BoxGeometry(0.06, 0.04, 0.02), mats.steel);
    beltBuckle.position.set(0, 0.08, 0.19);
    parts.hips.add(beltBuckle);
    const collar = mesh(new THREE.TorusGeometry(0.145, 0.036, 8, 16), stitch);
    collar.rotation.x = Math.PI / 2.15;
    collar.position.set(0, 0.54, 0.04);
    parts.torso.add(collar);
    const hem = mesh(new THREE.TorusGeometry(0.25, 0.028, 8, 18), cloth);
    hem.rotation.x = Math.PI / 2;
    hem.position.y = 0.08;
    parts.torso.add(hem);
    for (const side of [-1, 1]) {
      const shoulder = mesh(new THREE.SphereGeometry(0.12, 12, 10), cloth);
      shoulder.scale.set(1.32, 0.8, 1.14);
      shoulder.position.set(side * 0.3, 0.5, 0);
      parts.torso.add(shoulder);
    }
  }

  if (role === 'scout') {
    const shirt = mesh(new THREE.CapsuleGeometry(0.154, 0.38, 8, 16), cloth);
    shirt.position.y = 0.28;
    parts.torso.add(shirt);
    const zipper = mesh(new THREE.BoxGeometry(0.012, 0.38, 0.014), stitch);
    zipper.position.set(0, 0.28, 0.165);
    parts.torso.add(zipper);
    const collar = mesh(new THREE.CylinderGeometry(0.07, 0.078, 0.08, 14), cloth);
    collar.position.set(0, 0.52, 0.01);
    parts.torso.add(collar);
    const pocketL = mesh(new THREE.BoxGeometry(0.046, 0.066, 0.018), stitch);
    pocketL.position.set(-0.078, 0.22, 0.155);
    const pocketR = pocketL.clone();
    pocketR.position.x = 0.078;
    parts.torso.add(pocketL, pocketR);
    for (let i = 0; i < 5; i++) {
      const pouch = mesh(new THREE.BoxGeometry(0.058, 0.09, 0.054), vest);
      const ang = -0.95 + i * 0.48;
      pouch.position.set(Math.sin(ang) * 0.172, 0.05, Math.cos(ang) * 0.158);
      parts.hips.add(pouch);
    }
    const thigh = mesh(new THREE.BoxGeometry(0.078, 0.15, 0.058), vest);
    thigh.position.set(-0.135, -0.2, 0.06);
    parts.hips.add(thigh);
    const holster = mesh(new THREE.BoxGeometry(0.07, 0.2, 0.078), kit);
    holster.position.set(0.155, -0.2, 0.08);
    parts.hips.add(holster);
    const holsterGun = mesh(new THREE.BoxGeometry(0.03, 0.12, 0.04), mats.steel);
    holsterGun.position.set(0.162, -0.18, 0.12);
    parts.hips.add(holsterGun);
    const thighStrap = mesh(new THREE.TorusGeometry(0.08, 0.01, 8, 16), kit);
    thighStrap.rotation.x = Math.PI / 2;
    thighStrap.position.set(0.1, -0.16, 0);
    parts.hips.add(thighStrap);
    const thighStrapLow = thighStrap.clone();
    thighStrapLow.position.y = -0.26;
    parts.hips.add(thighStrapLow);
  }

  parts.head.position.y = 0.64;
  parts.torso.add(parts.head);
  const underMask = blackKnit(mats);
  parts.head.add(mesh(new THREE.SphereGeometry(role === 'scout' ? 0.115 : 0.122, 16, 12), underMask));
  parts.hair.visible = false;
  parts.head.add(parts.hair);
  addBalaclava(parts.head, parts.mask, parts.face, mats, role === 'scout');
  if (role === 'breacher') {
    const hoodDown = mesh(new THREE.TorusGeometry(0.128, 0.042, 10, 20), hoodie);
    hoodDown.rotation.x = Math.PI / 2.05;
    hoodDown.position.set(0, -0.09, -0.01);
    parts.head.add(hoodDown);
    const hoodBack = mesh(new THREE.SphereGeometry(0.12, 14, 10), hoodie);
    hoodBack.scale.set(1.32, 0.78, 0.88);
    hoodBack.position.set(0, -0.14, -0.14);
    parts.head.add(hoodBack);
    const hoodLip = mesh(new THREE.TorusGeometry(0.118, 0.024, 8, 18), hoodie);
    hoodLip.rotation.x = Math.PI / 2.15;
    hoodLip.position.set(0, -0.06, 0.02);
    parts.head.add(hoodLip);
  }
  if (role === 'hacker') {
    // Hood stays up, with an open face so the black knit balaclava and eyes stay visible.
    const hoodBack = mesh(new THREE.SphereGeometry(0.158, 18, 14), cloth);
    hoodBack.scale.set(1.14, 1.18, 0.86);
    hoodBack.position.set(0, 0.012, -0.078);
    parts.head.add(hoodBack);
    const hoodCrown = mesh(new THREE.SphereGeometry(0.15, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), cloth);
    hoodCrown.scale.set(1.1, 0.78, 1.02);
    hoodCrown.position.set(0, 0.07, -0.028);
    parts.head.add(hoodCrown);
    const hoodSideL = mesh(new THREE.SphereGeometry(0.072, 12, 10), cloth);
    hoodSideL.scale.set(0.58, 1.28, 0.92);
    hoodSideL.position.set(-0.124, 0.004, -0.012);
    const hoodSideR = hoodSideL.clone();
    hoodSideR.position.x = 0.124;
    parts.head.add(hoodSideL, hoodSideR);
    const hoodRim = mesh(new THREE.TorusGeometry(0.138, 0.024, 8, 24), cloth);
    hoodRim.position.set(0, 0.01, 0.062);
    parts.head.add(hoodRim);
    const hoodBrow = mesh(new THREE.SphereGeometry(0.12, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), cloth);
    hoodBrow.scale.set(1.12, 0.55, 0.92);
    hoodBrow.position.set(0, 0.078, 0.028);
    parts.head.add(hoodBrow);
    const cowl = mesh(new THREE.CylinderGeometry(0.092, 0.112, 0.1, 16), cloth);
    cowl.position.set(0, -0.118, -0.012);
    parts.head.add(cowl);
    const drawL = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.12, 8), kit);
    drawL.position.set(-0.038, -0.108, 0.09);
    const drawR = drawL.clone();
    drawR.position.x = 0.038;
    parts.head.add(drawL, drawR);
  }

  const shoulderX = role === 'enforcer' ? 0.28 : role === 'breacher' ? 0.25 : role === 'scout' ? 0.205 : 0.222;
  const armR = role === 'enforcer' ? 0.076 : role === 'breacher' ? 0.068 : role === 'scout' ? 0.05 : 0.056;
  parts.lArm.position.set(-shoulderX, 0.5, 0);
  parts.rArm.position.set(shoulderX, 0.5, 0);
  parts.torso.add(parts.lArm, parts.rArm);
  parts.lArm.add(limb(cloth, armR, 0.26, 14));
  parts.rArm.add(limb(cloth, armR, 0.26, 14));
  parts.lFore.position.y = -0.3;
  parts.rFore.position.y = -0.3;
  parts.lArm.add(parts.lFore);
  parts.rArm.add(parts.rFore);
  parts.lFore.add(limb(cloth, armR * 0.82, 0.24, 12));
  parts.rFore.add(limb(cloth, armR * 0.82, 0.24, 12));
  if (role === 'breacher') {
    const cuffL = mesh(new THREE.TorusGeometry(armR * 0.92, 0.016, 8, 14), hoodie);
    cuffL.rotation.x = Math.PI / 2;
    cuffL.position.y = -0.24;
    const cuffR = cuffL.clone();
    parts.lFore.add(cuffL);
    parts.rFore.add(cuffR);
  }
  if (role === 'scout' || role === 'enforcer' || role === 'breacher') {
    const sleevePocket = mesh(new THREE.BoxGeometry(0.046, 0.07, 0.018), stitch);
    sleevePocket.position.set(role === 'scout' ? 0.052 : 0.07, -0.08, 0.02);
    parts.lArm.add(sleevePocket);
  }
  const gloveL = mesh(new THREE.CapsuleGeometry(0.04, 0.07, 6, 10), kit);
  const gloveR = gloveL.clone();
  gloveL.position.y = -0.3;
  gloveR.position.y = -0.3;
  parts.lFore.add(gloveL);
  parts.rFore.add(gloveR);
  const knuckleL = mesh(new THREE.BoxGeometry(0.062, 0.018, 0.04), stitch);
  knuckleL.position.set(0, -0.3, 0.028);
  const knuckleR = knuckleL.clone();
  parts.lFore.add(knuckleL);
  parts.rFore.add(knuckleR);

  const legR = role === 'enforcer' ? 0.088 : role === 'scout' ? 0.066 : 0.078;
  parts.lLeg.position.set(role === 'scout' ? -0.082 : -0.098, -0.02, 0);
  parts.rLeg.position.set(role === 'scout' ? 0.082 : 0.098, -0.02, 0);
  parts.hips.add(parts.lLeg, parts.rLeg);
  parts.lLeg.add(limb(pants, legR, 0.34, 14));
  parts.rLeg.add(limb(pants, legR, 0.34, 14));
  if (role !== 'enforcer' && role !== 'scout') {
    const cargoL = mesh(new THREE.BoxGeometry(0.07, 0.12, 0.05), pants);
    cargoL.position.set(-0.075, -0.16, 0.03);
    const cargoR = cargoL.clone();
    cargoR.position.x *= -1;
    parts.lLeg.add(cargoL);
    parts.rLeg.add(cargoR);
  }
  parts.lShin.position.y = -0.4;
  parts.rShin.position.y = -0.4;
  parts.lLeg.add(parts.lShin);
  parts.rLeg.add(parts.rShin);
  parts.lShin.add(limb(pants, legR * 0.82, 0.2, 12));
  parts.rShin.add(limb(pants, legR * 0.82, 0.2, 12));
  addBoots(parts.lShin, parts.rShin, mats, true, true);
  parts.weaponMount.position.set(0.02, -0.26, 0.08);
  parts.rFore.add(parts.weaponMount);
  return parts;
}

function buildCivilianNpc(woman: boolean, mats: MaterialLibrary): BuiltHumanoid {
  const parts = blankParts();
  const suit = solidCloth(woman ? 0x2a2e36 : 0x1a2333, 0.64);
  const shirt = new THREE.MeshStandardMaterial({ color: woman ? 0x121418 : 0xf4f1ea, roughness: 0.58, metalness: 0.04 });
  const skin = mats.skinLight.clone();
  skin.color.set(woman ? 0xcfa187 : 0xba8b73);
  skin.roughness = 0.62;
  parts.hips.position.y = woman ? 0.94 : 1.0;
  const pelvis = mesh(new THREE.SphereGeometry(woman ? 0.155 : 0.175, 16, 12), suit);
  pelvis.scale.set(woman ? 1.14 : 1.05, 0.7, 0.86);
  parts.hips.add(pelvis);
  const belt = mesh(new THREE.TorusGeometry(woman ? 0.15 : 0.17, 0.012, 8, 20), mats.leather);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.07;
  parts.hips.add(belt);
  parts.torso.position.y = 0.16;
  parts.hips.add(parts.torso);
  const torsoBody = mesh(new THREE.CapsuleGeometry(woman ? 0.142 : 0.172, 0.38, 8, 16), suit);
  torsoBody.position.y = woman ? 0.14 : 0.16;
  parts.torso.add(torsoBody);
  const jacketBack = mesh(new THREE.BoxGeometry(woman ? 0.28 : 0.34, 0.42, 0.08), suit);
  jacketBack.position.set(0, 0.28, -0.12);
  parts.torso.add(jacketBack);
  const jacketL = mesh(new THREE.BoxGeometry(woman ? 0.09 : 0.1, 0.4, 0.12), suit);
  jacketL.position.set(woman ? -0.11 : -0.13, 0.3, 0.08);
  const jacketR = jacketL.clone();
  jacketR.position.x *= -1;
  parts.torso.add(jacketL, jacketR);
  const lapelL = mesh(new THREE.BoxGeometry(0.058, 0.26, 0.024), suit);
  lapelL.position.set(woman ? -0.07 : -0.06, 0.34, 0.2);
  lapelL.rotation.z = 0.22;
  const lapelR = lapelL.clone();
  lapelR.position.x = woman ? 0.07 : 0.06;
  lapelR.rotation.z = -0.22;
  parts.torso.add(lapelL, lapelR);
  const shirtMesh = mesh(new THREE.BoxGeometry(woman ? 0.12 : 0.14, 0.32, 0.04), shirt);
  shirtMesh.position.set(0, 0.32, 0.2);
  parts.torso.add(shirtMesh);
  if (!woman) {
    const collarL = mesh(new THREE.BoxGeometry(0.048, 0.055, 0.022), shirt);
    collarL.position.set(-0.038, 0.47, 0.2);
    collarL.rotation.z = 0.4;
    const collarR = collarL.clone();
    collarR.position.x = 0.038;
    collarR.rotation.z = -0.4;
    parts.torso.add(collarL, collarR);
    const tieMat = new THREE.MeshStandardMaterial({ color: 0x1a2c52, roughness: 0.48, metalness: 0.08 });
    const tie = mesh(new THREE.BoxGeometry(0.038, 0.3, 0.022), tieMat);
    tie.position.set(0, 0.29, 0.22);
    parts.torso.add(tie);
    const knot = mesh(new THREE.BoxGeometry(0.046, 0.046, 0.024), tieMat);
    knot.position.set(0, 0.45, 0.224);
    parts.torso.add(knot);
  } else {
    const blouse = mesh(new THREE.BoxGeometry(0.14, 0.24, 0.04), shirt);
    blouse.position.set(0, 0.28, 0.205);
    parts.torso.add(blouse);
    const neckline = mesh(new THREE.BoxGeometry(0.1, 0.04, 0.03), skin);
    neckline.position.set(0, 0.42, 0.2);
    parts.torso.add(neckline);
  }
  parts.head.position.y = 0.62;
  parts.torso.add(parts.head);
  const skull = mesh(new THREE.SphereGeometry(0.09, 18, 14), skin);
  skull.scale.set(0.88, 1.12, 0.94);
  parts.head.add(skull);
  const neck = mesh(new THREE.CylinderGeometry(0.034, 0.042, 0.11, 12), skin);
  neck.position.y = -0.118;
  parts.head.add(neck);
  const hairMat = mats.hair.clone();
  hairMat.color.set(woman ? 0x413731 : 0x3c3531);
  hairMat.roughness = 0.72;
  hairMat.metalness = 0.02;
  hairMat.clearcoat = 0.04;
  hairMat.envMapIntensity = 0.28;
  if (woman) {
    const cap = mesh(new THREE.SphereGeometry(0.094, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.64), hairMat);
    cap.scale.set(1.04, 0.86, 1.18);
    cap.position.set(0, 0.034, -0.022);
    parts.hair.add(cap);
    const sideL = mesh(new THREE.SphereGeometry(0.028, 10, 8), hairMat);
    sideL.scale.set(0.42, 1.42, 0.7);
    sideL.position.set(-0.072, -0.01, -0.012);
    const sideR = sideL.clone();
    sideR.position.x = 0.072;
    parts.hair.add(sideL, sideR);
    const bun = mesh(new THREE.SphereGeometry(0.034, 12, 10), hairMat);
    bun.scale.set(1.05, 0.9, 0.95);
    bun.position.set(0.004, 0.006, -0.1);
    parts.hair.add(bun);
    const nape = mesh(new THREE.SphereGeometry(0.034, 10, 8), hairMat);
    nape.scale.set(1.2, 0.78, 0.72);
    nape.position.set(0, -0.036, -0.07);
    parts.hair.add(nape);
  } else {
    const crop = mesh(new THREE.SphereGeometry(0.094, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
    crop.scale.set(1.04, 0.84, 1.18);
    crop.position.set(0, 0.036, -0.02);
    parts.hair.add(crop);
    const sideL = mesh(new THREE.SphereGeometry(0.024, 10, 8), hairMat);
    sideL.scale.set(0.42, 1.18, 0.7);
    sideL.position.set(-0.072, 0.0, -0.014);
    const sideR = sideL.clone();
    sideR.position.x = 0.072;
    parts.hair.add(sideL, sideR);
  }
  parts.head.add(parts.hair);
  parts.mask.visible = false;
  parts.head.add(parts.mask);
  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xefe8dc, roughness: 0.34 });
  const irisMat = new THREE.MeshStandardMaterial({ color: woman ? 0x3a2a1c : 0x2c2118, roughness: 0.3 });
  const eyeL = mesh(new THREE.SphereGeometry(0.013, 10, 8), eyeWhite);
  const eyeR = eyeL.clone();
  eyeL.position.set(-0.036, 0.022, 0.128);
  eyeR.position.set(0.036, 0.022, 0.128);
  const irisL = mesh(new THREE.SphereGeometry(0.0075, 8, 8), irisMat);
  const irisR = irisL.clone();
  irisL.position.set(-0.036, 0.022, 0.14);
  irisR.position.set(0.036, 0.022, 0.14);
  const browL = mesh(new THREE.BoxGeometry(0.038, 0.007, 0.01), hairMat);
  browL.position.set(-0.036, 0.04, 0.124);
  const browR = browL.clone();
  browR.position.x = 0.036;
  const nose = mesh(new THREE.SphereGeometry(0.015, 8, 8), skin);
  nose.scale.set(0.62, 0.88, 1.12);
  nose.position.set(0, -0.006, 0.138);
  const mouth = mesh(new THREE.BoxGeometry(0.036, 0.008, 0.01), new THREE.MeshStandardMaterial({ color: woman ? 0xa45c56 : 0x8a4c46 }));
  mouth.position.set(0, -0.038, 0.13);
  const earL = mesh(new THREE.SphereGeometry(0.013, 8, 8), skin);
  earL.scale.set(0.38, 0.72, 0.48);
  earL.position.set(-0.074, 0.0, -0.014);
  const earR = earL.clone();
  earR.position.x = 0.074;
  parts.face.add(irisL, irisR);
  parts.face.add(eyeL, eyeR, browL, browR, nose, mouth, earL, earR);
  parts.face.visible = false;
  parts.head.add(parts.face);
  addPhotoFace(parts.head, woman);

  parts.lArm.position.set(-0.22, 0.42, 0);
  parts.rArm.position.set(0.22, 0.42, 0);
  parts.torso.add(parts.lArm, parts.rArm);
  parts.lArm.add(limb(suit, 0.05, 0.26, 12));
  parts.rArm.add(limb(suit, 0.05, 0.26, 12));
  parts.lFore.position.y = -0.3;
  parts.rFore.position.y = -0.3;
  parts.lArm.add(parts.lFore);
  parts.rArm.add(parts.rFore);
  parts.lFore.add(limb(suit, 0.04, 0.22, 10));
  parts.rFore.add(limb(suit, 0.04, 0.22, 10));
  const handL = mesh(new THREE.SphereGeometry(0.042, 10, 8), skin);
  const handR = handL.clone();
  handL.position.y = -0.28;
  handR.position.y = -0.28;
  parts.lFore.add(handL);
  parts.rFore.add(handR);

  parts.lLeg.position.set(-0.085, -0.02, 0);
  parts.rLeg.position.set(0.085, -0.02, 0);
  parts.hips.add(parts.lLeg, parts.rLeg);
  parts.lLeg.add(limb(suit, 0.07, 0.34, 12));
  parts.rLeg.add(limb(suit, 0.07, 0.34, 12));
  parts.lShin.position.y = -0.4;
  parts.rShin.position.y = -0.4;
  parts.lLeg.add(parts.lShin);
  parts.rLeg.add(parts.rShin);
  parts.lShin.add(limb(suit, 0.055, 0.28, 10));
  parts.rShin.add(limb(suit, 0.055, 0.28, 10));
  const shoeMat = matteBlack(0x0c0d10);
  shoeMat.roughness = 0.38;
  shoeMat.metalness = 0.12;
  const shoeL = mesh(new THREE.BoxGeometry(woman ? 0.07 : 0.086, woman ? 0.042 : 0.058, woman ? 0.2 : 0.23), shoeMat);
  const shoeR = shoeL.clone();
  shoeL.position.set(0, woman ? -0.4 : -0.4, 0.045);
  shoeR.position.set(0, woman ? -0.4 : -0.4, 0.045);
  parts.lShin.add(shoeL);
  parts.rShin.add(shoeR);
  const toeL = mesh(new THREE.SphereGeometry(woman ? 0.032 : 0.04, 10, 8), shoeMat);
  toeL.scale.set(woman ? 0.9 : 1.0, 0.45, woman ? 1.35 : 1.2);
  const toeR = toeL.clone();
  toeL.position.set(0, -0.4, woman ? 0.12 : 0.13);
  toeR.position.set(0, -0.4, woman ? 0.12 : 0.13);
  parts.lShin.add(toeL);
  parts.rShin.add(toeR);
  if (woman) {
    const heelL = mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.12, 8), shoeMat);
    const heelR = heelL.clone();
    heelL.position.set(0, -0.47, -0.06);
    heelR.position.set(0, -0.47, -0.06);
    parts.lShin.add(heelL);
    parts.rShin.add(heelR);
    shoeL.scale.set(0.88, 0.78, 1.12);
    shoeR.scale.set(0.88, 0.78, 1.12);
  }
  parts.weaponMount.position.set(0.02, -0.26, 0.08);
  parts.rFore.add(parts.weaponMount);
  return parts;
}

function buildGeneric(
  kind: 'enemy' | 'civilian',
  mats: MaterialLibrary,
  opts: { enemyKind?: string; accent?: number },
): BuiltHumanoid {
  const hips = new THREE.Group();
  const torso = new THREE.Group();
  const head = new THREE.Group();
  const lArm = new THREE.Group();
  const rArm = new THREE.Group();
  const lFore = new THREE.Group();
  const rFore = new THREE.Group();
  const lLeg = new THREE.Group();
  const rLeg = new THREE.Group();
  const lShin = new THREE.Group();
  const rShin = new THREE.Group();
  const weaponMount = new THREE.Group();
  const enemy = kind === 'enemy';
  const suit = enemy
    ? new THREE.MeshPhysicalMaterial({ color: 0x3a2424, metalness: 0.15, roughness: 0.6 })
    : new THREE.MeshPhysicalMaterial({ color: 0x3d4a5c, metalness: 0.05, roughness: 0.7 });
  const skin = mats.skinLight;
  const boot = mats.leather;

  hips.position.y = 0.98;
  const pelvis = mesh(new THREE.SphereGeometry(0.18, 16, 12), suit);
  pelvis.scale.set(1.05, 0.7, 0.85);
  hips.add(pelvis);
  torso.position.y = 0.16;
  hips.add(torso);
  const chest = mesh(new THREE.CapsuleGeometry(0.18, 0.42, 6, 12), suit);
  chest.position.y = 0.28;
  torso.add(chest);
  if (opts.accent !== undefined) {
    const band = mesh(
      new THREE.BoxGeometry(0.46, 0.08, 0.24),
      new THREE.MeshStandardMaterial({ color: opts.accent, emissive: opts.accent, emissiveIntensity: 0.35, roughness: 0.4 }),
    );
    band.position.set(0, 0.42, 0.08);
    torso.add(band);
  }
  head.position.y = 0.62;
  torso.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.13, 16, 14), skin));
  const hair = new THREE.Group();
  hair.visible = false;
  head.add(hair);
  const mask = mesh(new THREE.SphereGeometry(0.136, 12, 10), mats.leather);
  mask.visible = false;
  head.add(mask);
  const face = new THREE.Group();
  const eyeL = mesh(new THREE.SphereGeometry(0.018, 8, 8), new THREE.MeshStandardMaterial({ color: 0x1a120c }));
  const eyeR = eyeL.clone();
  eyeL.position.set(-0.04, 0.02, 0.11);
  eyeR.position.set(0.04, 0.02, 0.11);
  face.add(eyeL, eyeR);
  if (enemy) {
    const helm = mesh(new THREE.SphereGeometry(0.145, 12, 12), mats.hqBlack);
    head.add(helm);
    face.visible = false;
  }
  head.add(face);

  lArm.position.set(-0.24, 0.5, 0);
  rArm.position.set(0.24, 0.5, 0);
  torso.add(lArm, rArm);
  lArm.add(limb(suit, 0.055, 0.26, 12));
  rArm.add(limb(suit, 0.055, 0.26, 12));
  lFore.position.y = -0.3;
  rFore.position.y = -0.3;
  lArm.add(lFore);
  rArm.add(rFore);
  lFore.add(limb(suit, 0.045, 0.24, 10));
  rFore.add(limb(suit, 0.045, 0.24, 10));
  const gloveL = mesh(new THREE.SphereGeometry(0.05, 10, 8), mats.leather);
  const gloveR = gloveL.clone();
  gloveL.position.y = -0.28;
  gloveR.position.y = -0.28;
  lFore.add(gloveL);
  rFore.add(gloveR);

  lLeg.position.set(-0.09, -0.02, 0);
  rLeg.position.set(0.09, -0.02, 0);
  hips.add(lLeg, rLeg);
  lLeg.add(limb(suit, 0.08, 0.34, 12));
  rLeg.add(limb(suit, 0.08, 0.34, 12));
  lShin.position.y = -0.4;
  rShin.position.y = -0.4;
  lLeg.add(lShin);
  rLeg.add(rShin);
  lShin.add(limb(boot, 0.06, 0.36, 10));
  rShin.add(limb(boot, 0.06, 0.36, 10));
  weaponMount.position.set(0.02, -0.26, 0.08);
  rFore.add(weaponMount);
  return { hips, torso, head, lArm, rArm, lFore, rFore, lLeg, rLeg, lShin, rShin, weaponMount, hair, mask, face };
}

function reparentBelow(parent: THREE.Group, joint: THREE.Group, cutoffY: number, skip?: THREE.Object3D): void {
  const moving = parent.children.filter((child) => child !== skip && child.position.y <= cutoffY);
  for (const child of moving) {
    parent.remove(child);
    child.position.y -= joint.position.y;
    joint.add(child);
  }
}

function assembleRig(
  root: THREE.Group,
  built: BuiltHumanoid & {
    extras?: THREE.Object3D[];
  },
): HumanoidRig {
  const pelvis = built.hips;
  const spine = new THREE.Group();
  const chest = new THREE.Group();
  const neck = new THREE.Group();
  const lShoulder = new THREE.Group();
  const rShoulder = new THREE.Group();
  const lHand = new THREE.Group();
  const rHand = new THREE.Group();
  const lKnee = built.lShin;
  const rKnee = built.rShin;
  const lBoot = new THREE.Group();
  const rBoot = new THREE.Group();

  pelvis.name = 'pelvis';
  spine.name = 'spine';
  chest.name = 'chest';
  neck.name = 'neck';
  built.head.name = 'head';
  lShoulder.name = 'lShoulder';
  rShoulder.name = 'rShoulder';
  lHand.name = 'lHand';
  rHand.name = 'rHand';
  lKnee.name = 'lKnee';
  rKnee.name = 'rKnee';
  lBoot.name = 'lBoot';
  rBoot.name = 'rBoot';
  built.weaponMount.name = 'weaponSocket';

  pelvis.remove(built.torso);
  spine.position.y = 0.05;
  chest.position.y = 0.14;
  built.torso.position.y = 0;
  chest.add(built.torso);
  spine.add(chest);
  pelvis.add(spine);

  built.torso.remove(built.head);
  neck.position.y = 0.56;
  built.head.position.y = 0.08;
  neck.add(built.head);
  built.torso.add(neck);

  built.torso.remove(built.lArm);
  built.torso.remove(built.rArm);
  lShoulder.position.copy(built.lArm.position);
  rShoulder.position.copy(built.rArm.position);
  built.lArm.position.set(0, 0, 0);
  built.rArm.position.set(0, 0, 0);
  lShoulder.add(built.lArm);
  rShoulder.add(built.rArm);
  built.torso.add(lShoulder, rShoulder);

  lHand.position.y = -0.28;
  rHand.position.y = -0.28;
  reparentBelow(built.lFore, lHand, -0.26);
  reparentBelow(built.rFore, rHand, -0.26, built.weaponMount);
  if (built.rFore.children.includes(built.weaponMount)) built.rFore.remove(built.weaponMount);
  built.weaponMount.position.set(0.02, 0.02, 0.08);
  rHand.add(built.weaponMount);
  built.lFore.add(lHand);
  built.rFore.add(rHand);

  lBoot.position.y = -0.28;
  rBoot.position.y = -0.28;
  reparentBelow(lKnee, lBoot, -0.18);
  reparentBelow(rKnee, rBoot, -0.18);
  lKnee.add(lBoot);
  rKnee.add(rBoot);

  root.add(pelvis);
  return {
    root,
    hips: pelvis,
    pelvis,
    spine,
    torso: built.torso,
    chest,
    neck,
    head: built.head,
    lShoulder,
    rShoulder,
    lArm: built.lArm,
    rArm: built.rArm,
    lFore: built.lFore,
    rFore: built.rFore,
    lHand,
    rHand,
    lLeg: built.lLeg,
    rLeg: built.rLeg,
    lShin: lKnee,
    rShin: rKnee,
    lKnee,
    rKnee,
    lBoot,
    rBoot,
    weaponMount: built.weaponMount,
    hair: built.hair,
    mask: built.mask,
    face: built.face,
  };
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
