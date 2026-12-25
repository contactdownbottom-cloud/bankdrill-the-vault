import * as THREE from 'three';
import type { AnimState, CharacterId, WeaponId } from '../core/types';
import type { MaterialLibrary } from '../gfx/Materials';

export interface HumanoidRig {
  root: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  lArm: THREE.Group;
  rArm: THREE.Group;
  lFore: THREE.Group;
  rFore: THREE.Group;
  lLeg: THREE.Group;
  rLeg: THREE.Group;
  lShin: THREE.Group;
  rShin: THREE.Group;
  weaponMount: THREE.Group;
  hair: THREE.Object3D;
  mask: THREE.Object3D;
  face: THREE.Object3D;
}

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

export function createWeaponMesh(id: WeaponId, mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const metal = id === 'goldAK' ? mats.gold : mats.steel;
  const wood = mats.wood;
  if (id === 'pistol') {
    const body = mesh(new THREE.BoxGeometry(0.07, 0.13, 0.26), metal);
    const slide = mesh(new THREE.BoxGeometry(0.06, 0.05, 0.24), mats.hqBlack);
    slide.position.set(0, 0.06, -0.01);
    const grip = mesh(new THREE.BoxGeometry(0.06, 0.16, 0.08), mats.leather);
    grip.position.set(0, -0.12, 0.06);
    const barrel = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 12), mats.steel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.03, -0.16);
    g.add(body, slide, grip, barrel);
  } else if (id === 'shotgun') {
    const barrel = mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.72, 14), metal);
    barrel.rotation.x = Math.PI / 2;
    const pump = mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 12), mats.hqBlack);
    pump.rotation.x = Math.PI / 2;
    pump.position.z = -0.08;
    const stock = mesh(new THREE.BoxGeometry(0.06, 0.1, 0.28), wood);
    stock.position.z = 0.4;
    g.add(barrel, pump, stock);
  } else if (id === 'marksman') {
    const barrel = mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.92, 14), metal);
    barrel.rotation.x = Math.PI / 2;
    const body = mesh(new THREE.BoxGeometry(0.07, 0.1, 0.4), mats.hqBlack);
    const scope = mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.18, 14), mats.steel);
    scope.rotation.x = Math.PI / 2;
    scope.position.y = 0.08;
    g.add(barrel, body, scope);
  } else if (id === 'smg') {
    const body = mesh(new THREE.BoxGeometry(0.075, 0.12, 0.42), metal);
    const mag = mesh(new THREE.BoxGeometry(0.045, 0.18, 0.08), mats.hqBlack);
    mag.position.y = -0.12;
    const barrel = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.16, 12), mats.steel);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = -0.26;
    g.add(body, mag, barrel);
  } else {
    const body = mesh(new THREE.BoxGeometry(0.075, 0.12, 0.52), mats.hqBlack);
    const cover = mesh(new THREE.BoxGeometry(0.07, 0.05, 0.28), mats.gold);
    cover.position.set(0, 0.07, -0.04);
    const mag = mesh(new THREE.BoxGeometry(0.048, 0.22, 0.1), mats.gold);
    mag.position.set(0, -0.15, 0.04);
    mag.rotation.x = 0.32;
    const stock = mesh(new THREE.BoxGeometry(0.055, 0.1, 0.24), wood);
    stock.position.z = 0.36;
    const barrel = mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.3, 14), mats.gold);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = -0.38;
    const gas = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 12), mats.goldSteel);
    gas.rotation.x = Math.PI / 2;
    gas.position.set(0, 0.045, -0.28);
    const sight = mesh(new THREE.BoxGeometry(0.02, 0.05, 0.04), mats.gold);
    sight.position.set(0, 0.1, -0.18);
    g.add(body, cover, mag, stock, barrel, gas, sight);
  }
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });
  return g;
}

function buildGuardOne(mats: MaterialLibrary, maskOn: boolean): Omit<HumanoidRig, 'root'> & { extras: THREE.Object3D[] } {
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

  hips.position.y = 0.92;
  const pelvis = mesh(new THREE.SphereGeometry(0.17, 24, 18), latex);
  pelvis.scale.set(1.18, 0.72, 0.88);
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
  const waist = mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.18, 20), latex);
  waist.position.y = 0.1;
  torso.add(waist);
  const chest = mesh(new THREE.CapsuleGeometry(0.155, 0.34, 8, 18), latex);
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
  const rear = mesh(new THREE.SphereGeometry(0.12, 16, 14), hairMat);
  rear.scale.set(1.25, 1.55, 0.85);
  rear.position.set(0, -0.12, -0.11);
  hair.add(rear);
  for (let i = 0; i < 10; i++) {
    const side = i < 5 ? -1 : 1;
    const k = i % 5;
    const lock = mesh(new THREE.CapsuleGeometry(0.028 + (k % 2) * 0.006, 0.38 + k * 0.04, 6, 10), hairMat);
    lock.position.set(side * (0.09 + k * 0.018), -0.26 - k * 0.02, -0.05 - k * 0.012);
    lock.rotation.z = side * (0.28 + k * 0.05);
    lock.rotation.x = 0.16 + k * 0.04;
    lock.rotation.y = side * (0.2 + k * 0.04);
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
  const heelL = mesh(new THREE.BoxGeometry(0.045, 0.09, 0.045), latex);
  const heelR = heelL.clone();
  heelL.position.set(0, -0.5, -0.035);
  heelR.position.set(0, -0.5, -0.035);
  lShin.add(heelL);
  rShin.add(heelR);
  const toeL = mesh(new THREE.SphereGeometry(0.05, 12, 10), latex);
  toeL.scale.set(0.9, 0.55, 1.35);
  const toeR = toeL.clone();
  toeL.position.set(0, -0.48, 0.05);
  toeR.position.set(0, -0.48, 0.05);
  lShin.add(toeL);
  rShin.add(toeR);

  weaponMount.position.set(0.02, -0.26, 0.08);
  rFore.add(weaponMount);

  mask.visible = maskOn;
  face.visible = true;
  hair.visible = true;

  return { hips, torso, head, lArm, rArm, lFore, rFore, lLeg, rLeg, lShin, rShin, weaponMount, hair, mask, face, extras: [] };
}

function buildGuardTwo(mats: MaterialLibrary): Omit<HumanoidRig, 'root'> & { extras: THREE.Object3D[] } {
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
  const cloth = mats.tactical;
  const armor = mats.hqBlack;

  hips.position.y = 1.02;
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
  const knee = mesh(new THREE.SphereGeometry(0.075, 14, 12), armor);
  knee.scale.set(1.05, 0.85, 0.7);
  knee.position.set(0, 0.02, 0.06);
  rShin.add(knee);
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

function buildGeneric(
  kind: 'enemy' | 'civilian',
  mats: MaterialLibrary,
  opts: { enemyKind?: string; accent?: number },
): Omit<HumanoidRig, 'root'> {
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

export function createHumanoid(
  kind: CharacterId | 'enemy' | 'civilian',
  mats: MaterialLibrary,
  opts: { maskOn?: boolean; enemyKind?: string; accent?: number } = {},
): HumanoidRig {
  const root = new THREE.Group();
  const built =
    kind === 'guardOne'
      ? buildGuardOne(mats, opts.maskOn ?? true)
      : kind === 'guardTwo'
        ? buildGuardTwo(mats)
        : buildGeneric(kind, mats, opts);
  root.add(built.hips);
  root.userData.kind = kind;
  return {
    root,
    hips: built.hips,
    torso: built.torso,
    head: built.head,
    lArm: built.lArm,
    rArm: built.rArm,
    lFore: built.lFore,
    rFore: built.rFore,
    lLeg: built.lLeg,
    rLeg: built.rLeg,
    lShin: built.lShin,
    rShin: built.rShin,
    weaponMount: built.weaponMount,
    hair: built.hair,
    mask: built.mask,
    face: built.face,
  };
}

export function setMask(rig: HumanoidRig, on: boolean, kind: CharacterId): void {
  if (kind !== 'guardOne') return;
  rig.mask.visible = on;
  rig.face.visible = true;
  rig.hair.visible = true;
}

export function animateHumanoid(
  rig: HumanoidRig,
  state: AnimState,
  t: number,
  speed: number,
  aimPitch: number,
): void {
  const walk = state === 'walk' || state === 'sprint' || state === 'crouch';
  const freq = state === 'sprint' ? 11 : state === 'crouch' ? 6 : 8;
  const amp = state === 'sprint' ? 0.7 : state === 'crouch' ? 0.28 : 0.45;
  const swing = walk ? Math.sin(t * freq) * amp * Math.min(1, speed / 3) : Math.sin(t * 1.6) * 0.04;

  rig.lLeg.rotation.x = swing;
  rig.rLeg.rotation.x = -swing;
  rig.lShin.rotation.x = Math.max(0, -swing) * 0.6;
  rig.rShin.rotation.x = Math.max(0, swing) * 0.6;
  rig.lArm.rotation.x = -swing * 0.7;
  rig.rArm.rotation.x = swing * 0.5;
  rig.torso.rotation.y = walk ? Math.sin(t * freq) * 0.05 : 0;
  rig.head.rotation.x = aimPitch * 0.35;
  rig.hips.position.y = (rig.root.userData.kind === 'guardOne' ? 0.92 : 1.0) + (walk ? Math.abs(Math.sin(t * freq)) * 0.03 : Math.sin(t * 1.6) * 0.01);

  if (state === 'crouch' || state === 'cover') {
    rig.hips.position.y -= 0.28;
    rig.lLeg.rotation.x = 0.7;
    rig.rLeg.rotation.x = 0.7;
    rig.lShin.rotation.x = -1.1;
    rig.rShin.rotation.x = -1.1;
  }
  if (state === 'jump') {
    rig.lLeg.rotation.x = 0.5;
    rig.rLeg.rotation.x = 0.35;
    rig.lArm.rotation.x = -0.6;
    rig.rArm.rotation.x = -0.4;
  }
  if (state === 'aim' || state === 'fire') {
    rig.rArm.rotation.x = -1.25 + aimPitch;
    rig.lArm.rotation.x = -1.15 + aimPitch;
    rig.rArm.rotation.z = -0.15;
    rig.lArm.rotation.z = 0.35;
    rig.rFore.rotation.x = -0.2;
    rig.lFore.rotation.x = -0.35;
  }
  if (state === 'reload') {
    rig.lArm.rotation.x = -0.8;
    rig.rArm.rotation.x = -0.9;
    rig.lFore.rotation.x = -0.8;
  }
  if (state === 'melee') {
    rig.rArm.rotation.x = -1.6;
    rig.rArm.rotation.y = Math.sin(t * 18) * 0.8;
  }
  if (state === 'hit') {
    rig.torso.rotation.x = 0.25;
  }
  if (state === 'downed') {
    rig.root.rotation.x = -1.35;
    rig.hips.position.y = 0.28;
  } else {
    rig.root.rotation.x = 0;
  }
  if (state === 'climb') {
    rig.lArm.rotation.x = -2.2;
    rig.rArm.rotation.x = -2.0;
    rig.lLeg.rotation.x = 0.6;
  }
  if (state === 'drive') {
    rig.lArm.rotation.x = -0.9;
    rig.rArm.rotation.x = -0.9;
    rig.lLeg.rotation.x = 1.1;
    rig.rLeg.rotation.x = 1.1;
  }
}

export function attachWeapon(rig: HumanoidRig, mesh: THREE.Group): void {
  while (rig.weaponMount.children.length) rig.weaponMount.remove(rig.weaponMount.children[0]);
  rig.weaponMount.add(mesh);
}
