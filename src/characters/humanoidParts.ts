import * as THREE from 'three';
import type { MaterialLibrary } from '../gfx/Materials';
import type { HumanoidRig } from './Humanoid';

export type BuiltHumanoid = Pick<
  HumanoidRig,
  'hips' | 'torso' | 'head' | 'lArm' | 'rArm' | 'lFore' | 'rFore' | 'lLeg' | 'rLeg' | 'lShin' | 'rShin' | 'weaponMount' | 'hair' | 'mask' | 'face'
>;

export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, cast = true): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

export function limb(mat: THREE.Material, rTop: number, len: number, segs = 16): THREE.Mesh {
  const m = mesh(new THREE.CapsuleGeometry(rTop, len, 8, segs), mat);
  m.position.y = -len / 2;
  return m;
}

export function add(parent: THREE.Object3D, child: THREE.Object3D, x = 0, y = 0, z = 0): THREE.Object3D {
  child.position.set(x, y, z);
  parent.add(child);
  return child;
}

export function addSerrations(parent: THREE.Group, mat: THREE.Material, count: number, z0: number, y: number, span: number): void {
  for (let i = 0; i < count; i++) {
    const ridge = mesh(new THREE.BoxGeometry(0.064, 0.046, 0.008), mat);
    ridge.position.set(0, y, z0 + (i / Math.max(1, count - 1) - 0.5) * span);
    parent.add(ridge);
  }
}

export function blankParts(): BuiltHumanoid {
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

export function matteBlack(color = 0x0c0d10): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.78, metalness: 0.06 });
}

export function solidCloth(color: number, roughness = 0.86): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.03 });
}

export function blackKnit(mats: MaterialLibrary, color = 0x07080a): THREE.MeshStandardMaterial {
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

export function addPhotoFace(head: THREE.Group, woman: boolean): void {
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

export function addBalaclava(head: THREE.Group, mask: THREE.Object3D, face: THREE.Object3D, mats: MaterialLibrary, ponytail = false): void {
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

export function addBoots(lShin: THREE.Group, rShin: THREE.Group, mats: MaterialLibrary, tall = false, black = false): void {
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
