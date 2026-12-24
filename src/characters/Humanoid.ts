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

function limb(mat: THREE.Material, rTop: number, rBot: number, len: number): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(rTop, len, 4, 8), mat);
  mesh.castShadow = true;
  mesh.position.y = -len / 2;
  void rBot;
  return mesh;
}

export function createWeaponMesh(id: WeaponId, mats: MaterialLibrary): THREE.Group {
  const g = new THREE.Group();
  const metal = id === 'goldAK' ? mats.gold : mats.steel;
  const wood = mats.wood;
  if (id === 'pistol') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.28), metal);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.16, 0.08), mats.leather);
    grip.position.set(0, -0.12, 0.06);
    g.add(body, grip);
  } else if (id === 'shotgun') {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 8), metal);
    barrel.rotation.x = Math.PI / 2;
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.28), wood);
    stock.position.z = 0.4;
    g.add(barrel, stock);
  } else if (id === 'marksman') {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 8), metal);
    barrel.rotation.x = Math.PI / 2;
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.1, 0.4), mats.hqBlack);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.16, 8), mats.steel);
    scope.rotation.x = Math.PI / 2;
    scope.position.y = 0.08;
    g.add(barrel, body, scope);
  } else if (id === 'smg') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.42), metal);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.08), mats.hqBlack);
    mag.position.y = -0.12;
    g.add(body, mag);
  } else {
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.55), metal);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.1), metal);
    mag.position.set(0, -0.14, 0.05);
    mag.rotation.x = 0.3;
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 0.22), wood);
    stock.position.z = 0.36;
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 8), metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = -0.38;
    g.add(body, mag, stock, barrel);
  }
  g.traverse((o) => {
    if (o instanceof THREE.Mesh) o.castShadow = true;
  });
  return g;
}

export function createHumanoid(
  kind: CharacterId | 'enemy' | 'civilian',
  mats: MaterialLibrary,
  opts: { maskOn?: boolean; enemyKind?: string; accent?: number } = {},
): HumanoidRig {
  const root = new THREE.Group();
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

  const female = kind === 'guardOne';
  const heavy = kind === 'guardTwo';
  const enemy = kind === 'enemy';
  const civ = kind === 'civilian';

  const suit = female
    ? new THREE.MeshPhysicalMaterial({ color: 0x2a2c34, metalness: 0.4, roughness: 0.26, clearcoat: 0.95, envMapIntensity: 1.45 })
    : heavy
      ? new THREE.MeshPhysicalMaterial({ color: 0x22242a, metalness: 0.25, roughness: 0.55, envMapIntensity: 1.1 })
      : enemy
        ? new THREE.MeshPhysicalMaterial({ color: 0x3a2424, metalness: 0.15, roughness: 0.6 })
        : new THREE.MeshPhysicalMaterial({ color: 0x3d4a5c, metalness: 0.05, roughness: 0.7 });
  const skin = female ? mats.skinDeep : mats.skinLight;
  const boot = heavy ? mats.wood : mats.leather;

  hips.position.y = female ? 0.92 : heavy ? 1.02 : 0.98;
  root.add(hips);

  const pelvis = new THREE.Mesh(new THREE.SphereGeometry(female ? 0.16 : 0.18, 12, 10), suit);
  pelvis.scale.set(female ? 1.15 : 1.05, 0.7, 0.85);
  pelvis.castShadow = true;
  hips.add(pelvis);

  torso.position.y = 0.16;
  hips.add(torso);
  const chest = new THREE.Mesh(new THREE.CapsuleGeometry(female ? 0.15 : heavy ? 0.22 : 0.18, female ? 0.38 : 0.42, 6, 10), suit);
  chest.position.y = 0.28;
  chest.castShadow = true;
  torso.add(chest);

  if (opts.accent !== undefined) {
    const band = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.08, 0.24),
      new THREE.MeshStandardMaterial({ color: opts.accent, emissive: opts.accent, emissiveIntensity: 0.35, roughness: 0.4 }),
    );
    band.position.set(0, 0.42, 0.08);
    torso.add(band);
  }
  if (heavy) {
    const plate = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.22), mats.hqBlack);
    plate.position.set(0, 0.32, 0.04);
    torso.add(plate);
    for (let i = 0; i < 8; i++) {
      const round = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.08, 8), mats.gold);
      round.rotation.z = Math.PI / 2;
      round.position.set(-0.16 + i * 0.045, 0.4 - i * 0.02, 0.16);
      torso.add(round);
    }
  }
  if (female) {
    const holster = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.1), mats.leather);
    holster.position.set(0.18, 0.02, 0.02);
    hips.add(holster);
    const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.02), mats.gold);
    emblem.position.set(0, 0.38, 0.16);
    torso.add(emblem);
  }

  head.position.y = 0.62;
  torso.add(head);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), skin);
  skull.castShadow = true;
  head.add(skull);

  const hair = new THREE.Group();
  if (female) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), mats.leather);
    cap.scale.set(1.05, 0.85, 1.1);
    cap.position.y = 0.03;
    hair.add(cap);
    for (let i = 0; i < 7; i++) {
      const strand = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, 0.42, 3, 6), mats.leather);
      strand.position.set(-0.08 + i * 0.026, -0.22, -0.1);
      strand.rotation.x = 0.25;
      hair.add(strand);
    }
  }
  head.add(hair);

  const mask = new THREE.Mesh(new THREE.SphereGeometry(0.136, 12, 10), mats.leather);
  mask.scale.set(1.02, 1.05, 1.05);
  head.add(mask);

  const face = new THREE.Group();
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), new THREE.MeshStandardMaterial({ color: 0x1a120c }));
  const eyeR = eyeL.clone();
  eyeL.position.set(-0.04, 0.02, 0.11);
  eyeR.position.set(0.04, 0.02, 0.11);
  face.add(eyeL, eyeR);
  head.add(face);

  if (heavy) {
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), mats.hqBlack);
    helmet.scale.set(1.05, 0.95, 1.1);
    helmet.position.y = 0.02;
    head.add(helmet);
    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), mats.blackGlass);
    visor.scale.set(1.05, 0.55, 0.7);
    visor.position.set(0, 0.01, 0.06);
    head.add(visor);
    hair.visible = false;
    mask.visible = false;
    face.visible = false;
  } else if (enemy) {
    const helm = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 10), mats.hqBlack);
    head.add(helm);
    hair.visible = false;
    mask.visible = false;
    face.visible = false;
  } else if (civ) {
    hair.visible = false;
    mask.visible = false;
  } else {
    const on = opts.maskOn ?? true;
    mask.visible = on;
    face.visible = !on;
    hair.visible = !on;
  }

  const shoulderY = 0.5;
  lArm.position.set(female ? -0.2 : -0.24, shoulderY, 0);
  rArm.position.set(female ? 0.2 : 0.24, shoulderY, 0);
  torso.add(lArm, rArm);
  lArm.add(limb(suit, heavy ? 0.07 : 0.055, 0.05, 0.26));
  rArm.add(limb(suit, heavy ? 0.07 : 0.055, 0.05, 0.26));
  lFore.position.y = -0.3;
  rFore.position.y = -0.3;
  lArm.add(lFore);
  rArm.add(rFore);
  lFore.add(limb(suit, 0.045, 0.04, 0.24));
  rFore.add(limb(suit, 0.045, 0.04, 0.24));
  const gloveL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), mats.leather);
  const gloveR = gloveL.clone();
  gloveL.position.y = -0.28;
  gloveR.position.y = -0.28;
  lFore.add(gloveL);
  rFore.add(gloveR);

  lLeg.position.set(-0.09, -0.02, 0);
  rLeg.position.set(0.09, -0.02, 0);
  hips.add(lLeg, rLeg);
  lLeg.add(limb(suit, female ? 0.075 : 0.08, 0.06, 0.34));
  rLeg.add(limb(suit, female ? 0.075 : 0.08, 0.06, 0.34));
  lShin.position.y = -0.4;
  rShin.position.y = -0.4;
  lLeg.add(lShin);
  rLeg.add(rShin);
  const bootLen = female ? 0.46 : 0.36;
  lShin.add(limb(boot, 0.06, 0.055, bootLen));
  rShin.add(limb(boot, 0.06, 0.055, bootLen));
  if (female) {
    const heelL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.08), mats.leather);
    const heelR = heelL.clone();
    heelL.position.set(0, -0.5, -0.04);
    heelR.position.set(0, -0.5, -0.04);
    lShin.add(heelL);
    rShin.add(heelR);
  }

  weaponMount.position.set(0.02, -0.26, 0.08);
  rFore.add(weaponMount);

  root.userData.kind = kind;
  return { root, hips, torso, head, lArm, rArm, lFore, rFore, lLeg, rLeg, lShin, rShin, weaponMount, hair, mask, face };
}

export function setMask(rig: HumanoidRig, on: boolean, kind: CharacterId): void {
  if (kind !== 'guardOne') return;
  rig.mask.visible = on;
  rig.face.visible = !on;
  rig.hair.visible = !on;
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
