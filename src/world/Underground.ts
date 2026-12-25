import * as THREE from 'three';
import type { AABB, Interactable } from '../core/types';
import type { MaterialLibrary } from '../gfx/Materials';
import { PASSAGE } from './layout';

function boxAABB(x: number, y: number, z: number, w: number, h: number, d: number): AABB {
  return {
    minX: x - w / 2,
    maxX: x + w / 2,
    minY: y,
    maxY: y + h,
    minZ: z - d / 2,
    maxZ: z + d / 2,
  };
}

function addMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addLamp(parent: THREE.Object3D, lamps: THREE.PointLight[], x: number, y: number, z: number, color = 0xffe2b0): void {
  const fixture = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.08, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xfff1cc, emissive: 0xffd27a, emissiveIntensity: 2.4 }),
  );
  fixture.position.set(x, y + 0.15, z);
  parent.add(fixture);
  const light = new THREE.PointLight(color, 16, 18, 1.7);
  light.position.set(x, y, z);
  parent.add(light);
  lamps.push(light);
}

export function buildUndergroundNetwork(
  group: THREE.Group,
  mats: MaterialLibrary,
  colliders: AABB[],
  interactables: Interactable[],
  lamps: THREE.PointLight[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'chunk-underground';

  addMesh(root, new THREE.BoxGeometry(5.2, 0.18, 7.4), mats.steel, 0, -5.05, -53.8);
  for (let i = 0; i < 12; i++) {
    const t = i / 11;
    addMesh(root, new THREE.BoxGeometry(4.4, 0.16, 0.55), mats.concrete, 0, -0.2 - t * 9.6, -50.6 - t * 6.4);
  }
  addMesh(root, new THREE.BoxGeometry(0.28, 10.4, 7.6), mats.concrete, -2.5, -5, -53.8);
  addMesh(root, new THREE.BoxGeometry(0.28, 10.4, 7.6), mats.concrete, 2.5, -5, -53.8);
  colliders.push(boxAABB(-2.5, -10, -53.8, 0.28, 10.4, 7.6));
  colliders.push(boxAABB(2.5, -10, -53.8, 0.28, 10.4, 7.6));
  addLamp(root, lamps, 0, -2.2, -52.4);
  addLamp(root, lamps, 0, -7.4, -55.6);

  const tunnelLen = Math.abs(PASSAGE.southZ - PASSAGE.vaultMouthZ);
  const tunnelMidZ = (PASSAGE.southZ + PASSAGE.vaultMouthZ) / 2;
  addMesh(root, new THREE.BoxGeometry(5.4, 0.16, tunnelLen + 2), mats.concrete, 0, -10.02, tunnelMidZ);
  addMesh(root, new THREE.BoxGeometry(0.28, 3.4, tunnelLen + 2), mats.steel, -2.7, -8.3, tunnelMidZ);
  addMesh(root, new THREE.BoxGeometry(0.28, 3.4, tunnelLen + 2), mats.steel, 2.7, -8.3, tunnelMidZ);
  addMesh(root, new THREE.BoxGeometry(5.6, 0.18, tunnelLen + 2), mats.steel, 0, -6.55, tunnelMidZ);
  colliders.push(boxAABB(-2.7, -10, tunnelMidZ, 0.28, 3.4, tunnelLen + 2));
  colliders.push(boxAABB(2.7, -10, tunnelMidZ, 0.28, 3.4, tunnelLen + 2));

  const eastLen = PASSAGE.eastX + 2;
  addMesh(root, new THREE.BoxGeometry(eastLen, 0.16, 5.4), mats.concrete, PASSAGE.eastX / 2, -10.02, PASSAGE.southZ);
  addMesh(root, new THREE.BoxGeometry(eastLen, 3.4, 0.28), mats.steel, PASSAGE.eastX / 2, -8.3, PASSAGE.southZ - 2.7);
  addMesh(root, new THREE.BoxGeometry(eastLen, 3.4, 0.28), mats.steel, PASSAGE.eastX / 2, -8.3, PASSAGE.southZ + 2.7);
  addMesh(root, new THREE.BoxGeometry(eastLen, 0.18, 5.6), mats.steel, PASSAGE.eastX / 2, -6.55, PASSAGE.southZ);
  colliders.push(boxAABB(PASSAGE.eastX / 2, -10, PASSAGE.southZ - 2.7, eastLen, 3.4, 0.28));
  colliders.push(boxAABB(PASSAGE.eastX / 2, -10, PASSAGE.southZ + 2.7, eastLen, 3.4, 0.28));

  for (let i = 0; i < 14; i++) {
    const t = i / 13;
    addMesh(root, new THREE.BoxGeometry(4.6, 0.16, 0.7), mats.concrete, PASSAGE.eastX, -9.8 + t * 9.7, PASSAGE.southZ + t * 12);
  }
  addMesh(root, new THREE.BoxGeometry(0.28, 8, 13), mats.concrete, PASSAGE.eastX - 2.6, -5.2, PASSAGE.southZ + 6);
  addMesh(root, new THREE.BoxGeometry(0.28, 8, 13), mats.concrete, PASSAGE.eastX + 2.6, -5.2, PASSAGE.southZ + 6);
  colliders.push(boxAABB(PASSAGE.eastX - 2.6, -10, PASSAGE.southZ + 6, 0.28, 10, 13));
  colliders.push(boxAABB(PASSAGE.eastX + 2.6, -10, PASSAGE.southZ + 6, 0.28, 10, 13));

  for (let z = PASSAGE.vaultMouthZ; z >= PASSAGE.southZ; z -= 6) addLamp(root, lamps, 0, -7.1, z, 0xffe6bc);
  for (let x = 6; x <= PASSAGE.eastX; x += 8) addLamp(root, lamps, x, -7.1, PASSAGE.southZ, 0xdde8ff);
  addLamp(root, lamps, PASSAGE.eastX, -3.4, PASSAGE.exitZ, 0xffe2b0);
  addLamp(root, lamps, PASSAGE.eastX, 2.4, PASSAGE.exitZ + 4, 0xfff1d0);

  const exitSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.8),
    new THREE.MeshStandardMaterial({ color: 0x102016, emissive: 0x3dcc7a, emissiveIntensity: 1.1 }),
  );
  exitSign.position.set(PASSAGE.eastX, 1.8, PASSAGE.exitZ + 3.2);
  root.add(exitSign);

  interactables.push({
    id: 'passage-exit',
    kind: 'door',
    x: PASSAGE.eastX,
    y: 0,
    z: PASSAGE.exitZ + 3.4,
    radius: 2.6,
    label: 'Riverfront service alley exit',
  });
  interactables.push({
    id: 'passage-vault',
    kind: 'door',
    x: 0,
    y: -10,
    z: PASSAGE.vaultMouthZ,
    radius: 2.6,
    label: 'Service passage to vault',
  });

  group.add(root);
  return root;
}
