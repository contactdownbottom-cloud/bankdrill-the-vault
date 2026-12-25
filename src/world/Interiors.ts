import * as THREE from 'three';
import type { AABB, Interactable } from '../core/types';
import type { MaterialLibrary } from '../gfx/Materials';
import { STOREFRONTS } from './layout';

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

export function buildAccessibleInteriors(
  group: THREE.Group,
  mats: MaterialLibrary,
  colliders: AABB[],
  interactables: Interactable[],
  lamps: THREE.PointLight[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'chunk-interiors';

  for (const shop of STOREFRONTS) {
    const hall = new THREE.Group();
    hall.name = shop.id;
    const { x, z, w, d } = shop;
    addMesh(hall, new THREE.BoxGeometry(w, 0.1, d), mats.marble, x, 0.05, z);
    addMesh(hall, new THREE.BoxGeometry(w, 3.6, 0.28), mats.limestone, x, 1.8, z + d / 2);
    addMesh(hall, new THREE.BoxGeometry(0.28, 3.6, d), mats.limestone, x - w / 2, 1.8, z);
    addMesh(hall, new THREE.BoxGeometry(0.28, 3.6, d), mats.limestone, x + w / 2, 1.8, z);
    addMesh(hall, new THREE.BoxGeometry(w / 2 - 1.5, 3.6, 0.28), mats.brick, x - w / 4 - 0.6, 1.8, z - d / 2);
    addMesh(hall, new THREE.BoxGeometry(w / 2 - 1.5, 3.6, 0.28), mats.brick, x + w / 4 + 0.6, 1.8, z - d / 2);
    addMesh(hall, new THREE.BoxGeometry(3.1, 0.9, 0.28), mats.brick, x, 3.15, z - d / 2);
    addMesh(hall, new THREE.BoxGeometry(w, 0.16, d), mats.concrete, x, 3.7, z);
    addMesh(hall, new THREE.BoxGeometry(3.4, 1.05, 0.7), mats.wood, x, 0.58, z + 1.6);
    addMesh(hall, new THREE.BoxGeometry(1.1, 1.8, 0.4), mats.steel, x - 3.4, 0.95, z + 2.2);

    colliders.push(boxAABB(x, 0, z + d / 2, w, 3.6, 0.28));
    colliders.push(boxAABB(x - w / 2, 0, z, 0.28, 3.6, d));
    colliders.push(boxAABB(x + w / 2, 0, z, 0.28, 3.6, d));
    colliders.push(boxAABB(x - w / 4 - 0.6, 0, z - d / 2, w / 2 - 1.5, 3.6, 0.28));
    colliders.push(boxAABB(x + w / 4 + 0.6, 0, z - d / 2, w / 2 - 1.5, 3.6, 0.28));

    const light = new THREE.PointLight(0xffe6bc, 14, 16, 1.6);
    light.position.set(x, 3.15, z);
    hall.add(light);
    lamps.push(light);
    const fill = new THREE.PointLight(0xdde8ff, 8, 12, 1.7);
    fill.position.set(x, 2.2, z - 2);
    hall.add(fill);
    lamps.push(fill);

    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(4.6, 0.7),
      new THREE.MeshStandardMaterial({
        color: 0x111111,
        emissive: 0xd4af37,
        emissiveIntensity: 0.55,
      }),
    );
    sign.position.set(x, 2.7, z - d / 2 - 0.16);
    hall.add(sign);

    interactables.push({
      id: shop.id,
      kind: 'door',
      x,
      y: 0,
      z: z - d / 2,
      radius: 2.2,
      label: shop.id === 'annex-west' ? 'Enter Genesee Annex lobby' : 'Enter Exchange corner bank annex',
    });
    root.add(hall);
  }

  group.add(root);
  return root;
}

export function dressInteriorLighting(
  group: THREE.Group,
  lamps: THREE.PointLight[],
): void {
  const extras: Array<[number, number, number, number]> = [
    [0, 4.8, -32, 0xffe0a8],
    [-8, 4.6, -44, 0xffe6bc],
    [8, 4.6, -44, 0xffe6bc],
    [0, -6.2, -36, 0xffe2b0],
    [0, -6.2, -70, 0xffe2b0],
    [0, -6.2, -86, 0xdde8ff],
    [-70, 2.8, 26, 0xfff1d0],
    [-70, 5.8, 26, 0xfff1d0],
    [-70, 8.6, 26, 0xdde8ff],
  ];
  for (const [x, y, z, color] of extras) {
    const fixture = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.08, 0.4),
      new THREE.MeshStandardMaterial({ color: 0xfff4d2, emissive: 0xffd27a, emissiveIntensity: 2.2 }),
    );
    fixture.position.set(x, y + 0.2, z);
    group.add(fixture);
    const light = new THREE.PointLight(color, 18, 20, 1.55);
    light.position.set(x, y, z);
    group.add(light);
    lamps.push(light);
  }
}
