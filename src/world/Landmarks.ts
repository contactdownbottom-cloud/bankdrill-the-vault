import * as THREE from 'three';
import type { AABB } from '../core/types';
import type { MaterialLibrary } from '../gfx/Materials';
import type { TextureLibrary } from '../gfx/Textures';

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

function landmarkSign(text: string, sub: string): THREE.MeshStandardMaterial {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0b0d12';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 12;
  ctx.strokeRect(16, 16, 992, 224);
  ctx.fillStyle = '#f4efe2';
  ctx.font = 'bold 72px Segoe UI, sans-serif';
  ctx.fillText(text, 40, 120);
  ctx.fillStyle = '#d4af37';
  ctx.font = '36px Segoe UI, sans-serif';
  ctx.fillText(sub, 42, 186);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map, emissive: 0x3a2e10, emissiveIntensity: 0.45 });
}

export function buildLandmarks(
  group: THREE.Group,
  mats: MaterialLibrary,
  tex: TextureLibrary,
  colliders: AABB[],
  lamps: THREE.PointLight[],
): THREE.Group {
  const root = new THREE.Group();
  root.name = 'chunk-landmarks';

  const wings = new THREE.Group();
  wings.name = 'genesee-wings-tower';
  addMesh(wings, new THREE.BoxGeometry(18, 52, 14), mats.limestone, -60, 26, -26);
  addMesh(wings, new THREE.BoxGeometry(7, 18, 12), mats.goldSteel, -70.5, 43, -26);
  addMesh(wings, new THREE.BoxGeometry(7, 18, 12), mats.goldSteel, -49.5, 43, -26);
  addMesh(wings, new THREE.BoxGeometry(20, 1.2, 15.2), mats.gold, -60, 52.4, -26);
  addMesh(wings, new THREE.ConeGeometry(1.6, 4.2, 4), mats.gold, -70.5, 54.4, -26);
  addMesh(wings, new THREE.ConeGeometry(1.6, 4.2, 4), mats.gold, -49.5, 54.4, -26);
  const wingsSign = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.4), landmarkSign('GENESEE WINGS', 'TOWER'));
  wingsSign.position.set(-60, 8.4, -18.9);
  wings.add(wingsSign);
  const crownL = new THREE.PointLight(0xffd27a, 18, 28, 1.6);
  crownL.position.set(-70.5, 50, -26);
  const crownR = new THREE.PointLight(0xffd27a, 18, 28, 1.6);
  crownR.position.set(-49.5, 50, -26);
  wings.add(crownL, crownR);
  lamps.push(crownL, crownR);
  colliders.push(boxAABB(-60, 0, -26, 18, 52, 14));
  colliders.push(boxAABB(-70.5, 34, -26, 7, 18, 12));
  colliders.push(boxAABB(-49.5, 34, -26, 7, 18, 12));
  root.add(wings);

  const spire = new THREE.Group();
  addMesh(spire, new THREE.BoxGeometry(14, 68, 14), mats.windows, 16, 34, 26);
  addMesh(spire, new THREE.BoxGeometry(8, 10, 8), mats.steel, 16, 73, 26);
  addMesh(spire, new THREE.ConeGeometry(1.2, 8, 6), mats.gold, 16, 81, 26);
  const spireSign = new THREE.Mesh(new THREE.PlaneGeometry(10, 2), landmarkSign('MIDTOWN SPIRE', 'EXCHANGE PLAZA'));
  spireSign.position.set(16, 7.2, 33.1);
  spire.add(spireSign);
  colliders.push(boxAABB(16, 0, 26, 14, 68, 14));
  root.add(spire);

  const plaza = new THREE.Group();
  addMesh(plaza, new THREE.BoxGeometry(16, 58, 14), mats.blackGlass, 16, 29, -78);
  addMesh(plaza, new THREE.BoxGeometry(17, 1.1, 15), mats.goldSteel, 16, 58.4, -78);
  const plazaSign = new THREE.Mesh(new THREE.PlaneGeometry(11, 2), landmarkSign('EXCHANGE PLAZA', 'TOWER'));
  plazaSign.position.set(16, 7, -70.9);
  plaza.add(plazaSign);
  colliders.push(boxAABB(16, 0, -78, 16, 58, 14));
  root.add(plaza);

  const civic = new THREE.Group();
  addMesh(civic, new THREE.BoxGeometry(16, 18, 16), mats.limestone, 40, 9, 26);
  addMesh(civic, new THREE.BoxGeometry(18, 1.2, 18), mats.gold, 40, 18.4, 26);
  for (let i = 0; i < 4; i++) {
    addMesh(civic, new THREE.CylinderGeometry(0.38, 0.42, 8, 10), mats.limestone, 34.4 + i * 3.6, 4, 34.2);
  }
  const civicSign = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.1), landmarkSign('RIVERFRONT CIVIC', 'EXCHANGE'));
  civicSign.position.set(40, 10.4, 34.2);
  civic.add(civicSign);
  colliders.push(boxAABB(40, 0, 26, 16, 18, 16));
  root.add(civic);

  const hqSign = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 3.2),
    new THREE.MeshStandardMaterial({ map: tex.sign, emissive: 0x6a5420, emissiveIntensity: 0.95 }),
  );
  hqSign.position.set(0, 9.2, -23.7);
  root.add(hqSign);

  group.add(root);
  return root;
}
