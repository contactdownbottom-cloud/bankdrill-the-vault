import * as THREE from 'three';
import type { AABB, CoverPoint } from '../core/types';
import type { MaterialLibrary } from '../gfx/Materials';
import { createRiverMaterial } from '../gfx/WaterSurface';
import {
  BRIDGE_DECK,
  BROAD_STREET_Z,
  EXCHANGE_X,
  GARAGE,
  MAIN_STREET_Z,
  MAP_BOUNDS,
  RIVER_HALF,
  RIVER_X,
  SOUTH_AVE_X,
  STATE_STREET_X,
  ST_PAUL_X,
  STOREFRONTS,
} from './layout';
import { DOWNTOWN_BOUNDARY, LANDMARK_FOOTPRINTS } from '../data/rochesterGeoRef';

export interface DowntownBuild {
  water: THREE.Mesh;
  waterMat: THREE.ShaderMaterial;
  trafficLights: { group: THREE.Group; phase: number }[];
}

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
  cast = true,
  receive = true,
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

function signTexture(text: string, sub = ''): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0d3b24';
  ctx.fillRect(0, 0, 512, 160);
  ctx.strokeStyle = '#f4efe2';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 140);
  ctx.fillStyle = '#f4efe2';
  ctx.font = 'bold 54px Segoe UI, sans-serif';
  ctx.fillText(text, 28, 78);
  if (sub) {
    ctx.font = '28px Segoe UI, sans-serif';
    ctx.fillText(sub, 30, 122);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const EW_STREETS = [-96, -52, MAIN_STREET_Z, BROAD_STREET_Z, 96];
const NS_STREETS = [-120, SOUTH_AVE_X, STATE_STREET_X, 0, EXCHANGE_X, ST_PAUL_X, 128];

export function buildDowntown(
  group: THREE.Group,
  mats: MaterialLibrary,
  colliders: AABB[],
  covers: CoverPoint[],
  lamps: THREE.PointLight[],
): DowntownBuild {
  const terrain = new THREE.Group();
  terrain.name = 'chunk-terrain';
  buildGround(terrain, mats);
  buildRoads(terrain, mats);
  group.add(terrain);
  const riverRoot = new THREE.Group();
  riverRoot.name = 'chunk-river';
  const river = buildRiverAndBridges(riverRoot, mats, colliders, lamps);
  group.add(riverRoot);
  const buildings = new THREE.Group();
  buildings.name = 'proc-city-buildings';
  buildCityBlocks(buildings, mats, colliders, covers);
  group.add(buildings);
  const furniture = new THREE.Group();
  furniture.name = 'proc-street-furniture';
  buildStreetFurniture(furniture, mats, lamps, covers);
  group.add(furniture);
  const trafficRoot = new THREE.Group();
  trafficRoot.name = 'proc-traffic-lights';
  const trafficLights = buildTrafficLights(trafficRoot, mats);
  group.add(trafficRoot);
  const garage = new THREE.Group();
  garage.name = 'chunk-garage';
  buildParkingGarage(garage, mats, colliders, lamps);
  group.add(garage);
  const bounds = new THREE.Group();
  bounds.name = 'chunk-boundary';
  buildBoundary(bounds, mats, colliders);
  group.add(bounds);
  const skyline = new THREE.Group();
  skyline.name = 'chunk-skyline';
  buildSkyline(skyline, mats);
  group.add(skyline);
  return { ...river, trafficLights };
}

function buildGround(group: THREE.Group, mats: MaterialLibrary): void {
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), mats.asphalt);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(40, 0.08, 18), mats.plaza);
  plaza.position.set(0, 0.04, -16);
  plaza.receiveShadow = true;
  group.add(plaza);
}

function buildRoads(group: THREE.Group, mats: MaterialLibrary): void {
  const mark = new THREE.MeshStandardMaterial({ color: 0xd8c98a, roughness: 0.45, metalness: 0.08 });
  const white = new THREE.MeshStandardMaterial({ color: 0xe8e4d8, roughness: 0.5, metalness: 0.05 });
  const span = 300;
  for (const z of EW_STREETS) {
    addMesh(group, new THREE.BoxGeometry(span, 0.14, 3.4), mats.sidewalk, 0, 0.07, z - 9.4, false, true);
    addMesh(group, new THREE.BoxGeometry(span, 0.14, 3.4), mats.sidewalk, 0, 0.07, z + 9.4, false, true);
    addMesh(group, new THREE.BoxGeometry(span, 0.16, 0.28), mats.concrete, 0, 0.08, z - 7.6, false, true);
    addMesh(group, new THREE.BoxGeometry(span, 0.16, 0.28), mats.concrete, 0, 0.08, z + 7.6, false, true);
    for (let x = -140; x <= 140; x += 8) {
      if (Math.abs(x - RIVER_X) < RIVER_HALF + 2) continue;
      addMesh(group, new THREE.BoxGeometry(3.6, 0.02, 0.18), mark, x, 0.03, z, false, false);
    }
  }
  for (const x of NS_STREETS) {
    if (x === 0) {
      addMesh(group, new THREE.BoxGeometry(3.4, 0.14, 70), mats.sidewalk, x - 9.4, 0.07, 48, false, true);
      addMesh(group, new THREE.BoxGeometry(3.4, 0.14, 70), mats.sidewalk, x + 9.4, 0.07, 48, false, true);
      addMesh(group, new THREE.BoxGeometry(3.4, 0.14, 70), mats.sidewalk, x - 9.4, 0.07, -88, false, true);
      addMesh(group, new THREE.BoxGeometry(3.4, 0.14, 70), mats.sidewalk, x + 9.4, 0.07, -88, false, true);
    } else {
      addMesh(group, new THREE.BoxGeometry(3.4, 0.14, span), mats.sidewalk, x - 9.4, 0.07, 0, false, true);
      addMesh(group, new THREE.BoxGeometry(3.4, 0.14, span), mats.sidewalk, x + 9.4, 0.07, 0, false, true);
    }
    for (let z = -140; z <= 140; z += 8) {
      if (x === 0 && z > -60 && z < -18) continue;
      addMesh(group, new THREE.BoxGeometry(0.18, 0.02, 3.6), mark, x, 0.03, z, false, false);
    }
  }
  for (const z of EW_STREETS) {
    for (const x of NS_STREETS) {
      if (Math.abs(x - RIVER_X) < 20) continue;
      if (x === 0 && z === -52) continue;
      for (let i = -3; i <= 3; i++) {
        addMesh(group, new THREE.BoxGeometry(0.55, 0.025, 3.4), white, x + i * 0.85, 0.035, z - 6.4, false, false);
        addMesh(group, new THREE.BoxGeometry(3.4, 0.025, 0.55), white, x - 6.4, 0.035, z + i * 0.85, false, false);
      }
      addMesh(group, new THREE.BoxGeometry(6.8, 0.03, 0.28), white, x, 0.04, z - 5.4, false, false);
      addMesh(group, new THREE.BoxGeometry(0.28, 0.03, 6.8), white, x - 5.4, 0.04, z, false, false);
    }
  }
  const alleys: [number, number, number, number][] = [
    [-60, 24, 28, 4.2],
    [-60, -24, 28, 4.2],
    [16, 26, 4.2, 28],
    [-108, 24, 4.2, 26],
  ];
  for (const [x, z, w, d] of alleys) {
    addMesh(group, new THREE.BoxGeometry(w, 0.04, d), mats.weatheredAsphalt, x, 0.02, z, false, true);
  }
}

function buildRiverAndBridges(
  group: THREE.Group,
  mats: MaterialLibrary,
  colliders: AABB[],
  lamps: THREE.PointLight[],
): { water: THREE.Mesh; waterMat: THREE.ShaderMaterial } {
  const waterMat = createRiverMaterial();
  const water = new THREE.Mesh(new THREE.PlaneGeometry(RIVER_HALF * 2 - 1.2, 320, 24, 48), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(RIVER_X, -0.42, 0);
  group.add(water);

  const bankZ = 300;
  const bankMat = mats.granite.clone();
  if (bankMat.map) {
    bankMat.map = bankMat.map.clone();
    bankMat.map.repeat.set(2, 48);
    bankMat.map.needsUpdate = true;
  }
  if (bankMat.normalMap) {
    bankMat.normalMap = bankMat.normalMap.clone();
    bankMat.normalMap.repeat.set(2, 48);
    bankMat.normalMap.needsUpdate = true;
  }
  addMesh(group, new THREE.BoxGeometry(3.2, 2.2, bankZ), bankMat, RIVER_X - RIVER_HALF - 0.4, 0.2, 0);
  addMesh(group, new THREE.BoxGeometry(3.2, 2.2, bankZ), bankMat, RIVER_X + RIVER_HALF + 0.4, 0.2, 0);
  addMesh(group, new THREE.BoxGeometry(2.4, 0.12, bankZ), mats.sidewalk, RIVER_X - RIVER_HALF - 3.2, 0.12, 0, false, true);
  addMesh(group, new THREE.BoxGeometry(2.4, 0.12, bankZ), mats.sidewalk, RIVER_X + RIVER_HALF + 3.2, 0.12, 0, false, true);

  const gaps = [
    [MAIN_STREET_Z - 11, MAIN_STREET_Z + 11],
    [BROAD_STREET_Z - 11, BROAD_STREET_Z + 11],
  ];
  const pushBank = (x: number) => {
    let cursor = MAP_BOUNDS.minZ;
    const cuts = [...gaps, [MAP_BOUNDS.maxZ, MAP_BOUNDS.maxZ]];
    for (const [a, b] of cuts) {
      if (a > cursor) colliders.push(boxAABB(x, -1.2, (cursor + a) / 2, 2.4, 3.4, a - cursor));
      cursor = b;
    }
  };
  pushBank(RIVER_X - RIVER_HALF - 0.4);
  pushBank(RIVER_X + RIVER_HALF + 0.4);

  for (let z = -140; z <= 140; z += 8) {
    if (Math.abs(z - MAIN_STREET_Z) < 12 || Math.abs(z - BROAD_STREET_Z) < 12) continue;
    addMesh(group, new THREE.CylinderGeometry(0.06, 0.06, 1.15, 6), mats.steel, RIVER_X - RIVER_HALF - 2.1, 0.7, z, false, false);
    addMesh(group, new THREE.CylinderGeometry(0.06, 0.06, 1.15, 6), mats.steel, RIVER_X + RIVER_HALF + 2.1, 0.7, z, false, false);
  }

  buildStoneBridge(group, mats, colliders, lamps, MAIN_STREET_Z, 'MAIN ST');
  buildTrussBridge(group, mats, colliders, lamps, BROAD_STREET_Z, 'BROAD ST');
  return { water, waterMat };
}

function buildStoneBridge(
  group: THREE.Group,
  mats: MaterialLibrary,
  colliders: AABB[],
  lamps: THREE.PointLight[],
  z: number,
  label: string,
): void {
  addMesh(group, new THREE.BoxGeometry(48, 0.55, 16.4), mats.asphalt, RIVER_X, BRIDGE_DECK - 0.2, z, true, true);
  addMesh(group, new THREE.BoxGeometry(8, 0.4, 16.4), mats.asphalt, 38, 0.7, z, true, true);
  addMesh(group, new THREE.BoxGeometry(8, 0.4, 16.4), mats.asphalt, 78, 0.7, z, true, true);
  addMesh(group, new THREE.BoxGeometry(48, 0.16, 2.6), mats.sidewalk, RIVER_X, BRIDGE_DECK + 0.12, z - 7.1, false, true);
  addMesh(group, new THREE.BoxGeometry(48, 0.16, 2.6), mats.sidewalk, RIVER_X, BRIDGE_DECK + 0.12, z + 7.1, false, true);
  addMesh(group, new THREE.BoxGeometry(50, 1.3, 1.1), mats.limestone, RIVER_X, BRIDGE_DECK + 0.7, z - 8.3);
  addMesh(group, new THREE.BoxGeometry(50, 1.3, 1.1), mats.limestone, RIVER_X, BRIDGE_DECK + 0.7, z + 8.3);
  for (const ax of [46, 58, 70]) {
    const arch = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.48, 8, 20, Math.PI), mats.limestone);
    arch.position.set(ax, -1.45, z);
    group.add(arch);
  }
  colliders.push(boxAABB(RIVER_X, BRIDGE_DECK, z - 8.3, 50, 2.2, 1.1));
  colliders.push(boxAABB(RIVER_X, BRIDGE_DECK, z + 8.3, 50, 2.2, 1.1));
  placeBridgeLamps(group, mats, lamps, z);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.2), new THREE.MeshStandardMaterial({ map: signTexture(label, 'GENESEE RIVER') }));
  sign.position.set(RIVER_X, BRIDGE_DECK + 3.4, z - 8.9);
  group.add(sign);
}

function buildTrussBridge(
  group: THREE.Group,
  mats: MaterialLibrary,
  colliders: AABB[],
  lamps: THREE.PointLight[],
  z: number,
  label: string,
): void {
  addMesh(group, new THREE.BoxGeometry(48, 0.5, 16.2), mats.asphalt, RIVER_X, BRIDGE_DECK - 0.18, z, true, true);
  addMesh(group, new THREE.BoxGeometry(8, 0.38, 16.2), mats.asphalt, 38, 0.68, z, true, true);
  addMesh(group, new THREE.BoxGeometry(8, 0.38, 16.2), mats.asphalt, 78, 0.68, z, true, true);
  addMesh(group, new THREE.BoxGeometry(48, 0.14, 2.5), mats.sidewalk, RIVER_X, BRIDGE_DECK + 0.12, z - 7, false, true);
  addMesh(group, new THREE.BoxGeometry(48, 0.14, 2.5), mats.sidewalk, RIVER_X, BRIDGE_DECK + 0.12, z + 7, false, true);
  for (const side of [-8.1, 8.1]) {
    addMesh(group, new THREE.BoxGeometry(50, 0.18, 0.18), mats.steel, RIVER_X, BRIDGE_DECK + 3.4, z + side);
    addMesh(group, new THREE.BoxGeometry(50, 0.18, 0.18), mats.steel, RIVER_X, BRIDGE_DECK + 0.9, z + side);
    for (let x = 36; x <= 80; x += 5.5) {
      addMesh(group, new THREE.BoxGeometry(0.16, 2.6, 0.16), mats.steel, x, BRIDGE_DECK + 2.1, z + side);
      const diag = addMesh(group, new THREE.BoxGeometry(5.4, 0.12, 0.12), mats.steel, x + 2.6, BRIDGE_DECK + 2.1, z + side);
      diag.rotation.z = 0.45;
    }
  }
  colliders.push(boxAABB(RIVER_X, BRIDGE_DECK, z - 8.1, 50, 3.4, 0.5));
  colliders.push(boxAABB(RIVER_X, BRIDGE_DECK, z + 8.1, 50, 3.4, 0.5));
  placeBridgeLamps(group, mats, lamps, z);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.2), new THREE.MeshStandardMaterial({ map: signTexture(label, 'AQUEDUCT SPAN') }));
  sign.position.set(RIVER_X, BRIDGE_DECK + 4.2, z + 8.7);
  sign.rotation.y = Math.PI;
  group.add(sign);
}

function placeBridgeLamps(group: THREE.Group, mats: MaterialLibrary, lamps: THREE.PointLight[], z: number): void {
  for (const x of [42, 58, 74]) {
    for (const side of [-7.4, 7.4]) {
      addMesh(group, new THREE.CylinderGeometry(0.08, 0.1, 4.4, 8), mats.steel, x, BRIDGE_DECK + 2.2, z + side);
      addMesh(group, new THREE.SphereGeometry(0.2, 8, 8), mats.lamp, x, BRIDGE_DECK + 4.5, z + side, false, false);
      const light = new THREE.PointLight(0xffd7a0, 10, 22, 2);
      light.position.set(x, BRIDGE_DECK + 4.4, z + side);
      group.add(light);
      lamps.push(light);
    }
  }
}

interface BuildingSpec {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  kind: 'brick' | 'glass' | 'limestone';
}

function cityBuildings(): BuildingSpec[] {
  const list: BuildingSpec[] = [];
  const blocks: { x: number; z: number }[] = [];
  for (const x of [-136, -104, -60, -16, 16, 80, 114, 140]) {
    for (const z of [-124, -74, -26, 26, 74, 124]) {
      blocks.push({ x, z });
    }
  }
  for (const b of blocks) {
    if (Math.abs(b.x) < 24 && b.z < -10 && b.z > -70) continue;
    if (Math.abs(b.x - RIVER_X) < 24) continue;
    if (Math.abs(b.x - GARAGE.x) < 16 && Math.abs(b.z - GARAGE.z) < 16) continue;
    if (b.x === 0 && Math.abs(b.z) < 16) continue;
    if (LANDMARK_FOOTPRINTS.some((lm) => Math.abs(b.x - lm.x) < 18 && Math.abs(b.z - lm.z) < 18)) continue;
    if (STOREFRONTS.some((s) => Math.abs(b.x - s.x) < 16 && Math.abs(b.z - s.z) < 16)) continue;
    const seed = Math.abs(Math.sin(b.x * 12.1 + b.z * 4.7));
    const w = 12 + seed * 8;
    const d = 12 + ((seed * 17) % 7);
    const glass = b.x > 10 && b.x < 40 || seed > 0.72;
    const limestone = !glass && seed > 0.45;
    const h = glass ? 36 + seed * 28 : 16 + seed * 22;
    list.push({
      x: b.x,
      z: b.z,
      w,
      d,
      h,
      kind: glass ? 'glass' : limestone ? 'limestone' : 'brick',
    });
    if (seed > 0.35) {
      list.push({
        x: b.x + (b.x > 0 ? 9 : -9),
        z: b.z + 8,
        w: 9 + seed * 4,
        d: 10,
        h: h * 0.72,
        kind: glass ? 'limestone' : 'brick',
      });
    }
  }
  list.push({ x: -48, z: -8, w: 16, d: 18, h: 28, kind: 'brick' });
  list.push({ x: 22, z: -78, w: 18, d: 16, h: 46, kind: 'glass' });
  list.push({ x: -36, z: 78, w: 20, d: 16, h: 34, kind: 'limestone' });
  list.push({ x: 112, z: -28, w: 16, d: 18, h: 30, kind: 'brick' });
  return list.filter((b) => {
    if (Math.abs(b.x) < 22 && b.z < -8 && b.z > -62) return false;
    if (Math.abs(b.x - RIVER_X) < b.w / 2 + 18) return false;
    if (Math.abs(b.x) < 14 && Math.abs(b.z) < 14) return false;
    if (LANDMARK_FOOTPRINTS.some((lm) => Math.abs(b.x - lm.x) < lm.w / 2 + 8 && Math.abs(b.z - lm.z) < lm.d / 2 + 8)) return false;
    if (STOREFRONTS.some((s) => Math.abs(b.x - s.x) < 12 && Math.abs(b.z - s.z) < 12)) return false;
    return true;
  });
}

function buildCityBlocks(group: THREE.Group, mats: MaterialLibrary, colliders: AABB[], covers: CoverPoint[]): void {
  const buildings = cityBuildings();
  const dummy = new THREE.Object3D();
  const byKind: Record<BuildingSpec['kind'], BuildingSpec[]> = { brick: [], glass: [], limestone: [] };
  for (const b of buildings) byKind[b.kind].push(b);
  const matsByKind = { brick: mats.brick, glass: mats.windows, limestone: mats.limestone };
  (Object.keys(byKind) as BuildingSpec['kind'][]).forEach((kind) => {
    const items = byKind[kind];
    if (!items.length) return;
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), matsByKind[kind], items.length);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    items.forEach((b, i) => {
      dummy.position.set(b.x, b.h / 2, b.z);
      dummy.scale.set(b.w, b.h, b.d);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      colliders.push(boxAABB(b.x, 0, b.z, b.w, b.h, b.d));
      covers.push({ x: b.x + b.w / 2 + 1.2, y: 0, z: b.z, nx: 1, nz: 0 });
      covers.push({ x: b.x - b.w / 2 - 1.2, y: 0, z: b.z, nx: -1, nz: 0 });
    });
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
  });

  const roofs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mats.concrete, buildings.length);
  const hvac = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 1.1, 1.2), mats.steel, buildings.length);
  const cornice = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.45, 1), mats.limestone, buildings.length);
  const shops = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 2.4, 0.12), mats.blackGlass, buildings.length);
  const awnings = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.08, 1.3), mats.goldSteel, buildings.length);
  buildings.forEach((b, i) => {
    dummy.position.set(b.x, b.h + 0.22, b.z);
    dummy.scale.set(b.w + 0.5, 0.45, b.d + 0.5);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    roofs.setMatrixAt(i, dummy.matrix);
    dummy.position.set(b.x + b.w * 0.18, b.h + 0.9, b.z - b.d * 0.12);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    hvac.setMatrixAt(i, dummy.matrix);
    dummy.position.set(b.x, b.h - 0.1, b.z);
    dummy.scale.set(b.w + 0.7, 1, b.d + 0.7);
    dummy.updateMatrix();
    cornice.setMatrixAt(i, dummy.matrix);
    dummy.position.set(b.x, 1.5, b.z + b.d / 2 + 0.08);
    dummy.scale.set(Math.max(4, b.w - 2.2), 1, 1);
    dummy.updateMatrix();
    shops.setMatrixAt(i, dummy.matrix);
    dummy.position.set(b.x, 2.85, b.z + b.d / 2 + 0.7);
    dummy.scale.set(Math.max(3.4, b.w - 3), 1, 1);
    dummy.updateMatrix();
    awnings.setMatrixAt(i, dummy.matrix);
  });
  roofs.instanceMatrix.needsUpdate = true;
  hvac.instanceMatrix.needsUpdate = true;
  cornice.instanceMatrix.needsUpdate = true;
  shops.instanceMatrix.needsUpdate = true;
  awnings.instanceMatrix.needsUpdate = true;
  group.add(roofs, hvac, cornice, shops, awnings);
}

function buildStreetFurniture(
  group: THREE.Group,
  mats: MaterialLibrary,
  lamps: THREE.PointLight[],
  covers: CoverPoint[],
): void {
  const lampCount = 72;
  const poles = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.11, 5.4, 8), mats.steel, lampCount);
  const heads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 10, 10), mats.lamp, lampCount);
  const hydrants = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.2, 0.85, 8), mats.gold, 28);
  const bollards = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.14, 0.9, 8), mats.steel, 36);
  const benches = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 0.12, 0.5), mats.wood, 20);
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.22, 2.4, 7), mats.wood, 32);
  const crowns = new THREE.InstancedMesh(new THREE.ConeGeometry(1.35, 3.3, 8), mats.foliage, 32);
  const dummy = new THREE.Object3D();
  let li = 0;
  let hi = 0;
  let bi = 0;
  let be = 0;
  let ti = 0;
  const placeLamp = (x: number, z: number, warm: boolean) => {
    if (li >= lampCount) return;
    dummy.position.set(x, 2.7, z);
    dummy.scale.set(1, 1, 1);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    poles.setMatrixAt(li, dummy.matrix);
    dummy.position.set(x, 5.45, z);
    dummy.updateMatrix();
    heads.setMatrixAt(li, dummy.matrix);
    if (li % 5 === 0) {
      const light = new THREE.PointLight(warm ? 0xffd7a0 : 0xdde8ff, 11, 24, 2);
      light.position.set(x, 5.3, z);
      group.add(light);
      lamps.push(light);
    }
    li++;
  };
  for (const z of EW_STREETS) {
    for (let x = -132; x <= 132; x += 22) {
      if (Math.abs(x - RIVER_X) < 20) continue;
      placeLamp(x, z - 11.2, true);
      placeLamp(x + 8, z + 11.2, false);
      if (hi < 28 && x % 44 === 0) {
        dummy.position.set(x + 3, 0.45, z - 11.4);
        dummy.updateMatrix();
        hydrants.setMatrixAt(hi++, dummy.matrix);
      }
      if (ti < 32 && Math.abs(x) > 20) {
        dummy.position.set(x + 5, 1.2, z + 13.1);
        dummy.updateMatrix();
        trunks.setMatrixAt(ti, dummy.matrix);
        dummy.position.set(x + 5, 3.5, z + 13.1);
        dummy.updateMatrix();
        crowns.setMatrixAt(ti, dummy.matrix);
        ti++;
      }
    }
  }
  for (let i = 0; i < 36; i++) {
    dummy.position.set(-16 + (i % 9) * 4, 0.45, i < 18 ? -11.5 : 11.5);
    dummy.updateMatrix();
    bollards.setMatrixAt(bi++, dummy.matrix);
  }
  for (let i = 0; i < 20; i++) {
    dummy.position.set(-40 + i * 6, 0.42, i % 2 === 0 ? 12.6 : -12.6);
    dummy.updateMatrix();
    benches.setMatrixAt(be++, dummy.matrix);
  }
  poles.count = li;
  heads.count = li;
  hydrants.count = hi;
  poles.instanceMatrix.needsUpdate = true;
  heads.instanceMatrix.needsUpdate = true;
  hydrants.instanceMatrix.needsUpdate = true;
  bollards.instanceMatrix.needsUpdate = true;
  benches.instanceMatrix.needsUpdate = true;
  trunks.count = ti;
  crowns.count = ti;
  trunks.instanceMatrix.needsUpdate = true;
  crowns.instanceMatrix.needsUpdate = true;
  poles.castShadow = false;
  group.add(poles, heads, hydrants, bollards, benches, trunks, crowns);

  const signs: [string, string, number, number, number][] = [
    ['MAIN ST', 'ROCHESTER', -18, 3.4, 12.4],
    ['STATE ST', '', STATE_STREET_X + 11, 3.4, 8],
    ['BROAD ST', '', -18, 3.4, BROAD_STREET_Z + 12.2],
    ['EXCHANGE', 'BLVD', EXCHANGE_X + 11, 3.4, -8],
    ['ST PAUL', 'ST', ST_PAUL_X + 11, 3.4, 8],
    ['SOUTH AVE', '', SOUTH_AVE_X + 11, 3.4, -8],
  ];
  for (const [title, sub, x, y, z] of signs) {
    addMesh(group, new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6), mats.steel, x, 1.6, z);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.8), new THREE.MeshStandardMaterial({ map: signTexture(title, sub) }));
    plate.position.set(x, y, z);
    group.add(plate);
  }

  const parked = new THREE.Group();
  parked.name = 'proc-parked-cars';
  const carMat = new THREE.MeshPhysicalMaterial({ color: 0x1a1c22, metalness: 0.7, roughness: 0.28, clearcoat: 0.8 });
  for (let i = 0; i < 12; i++) {
    const x = -120 + i * 14;
    if (Math.abs(x - RIVER_X) < 22 || Math.abs(x) < 24) continue;
    const z = BROAD_STREET_Z + (i % 2 === 0 ? -6.4 : 6.4);
    const car = new THREE.Group();
    addMesh(car, new THREE.BoxGeometry(4.2, 0.7, 1.8), carMat, 0, 0.55, 0);
    addMesh(car, new THREE.BoxGeometry(2.2, 0.55, 1.7), mats.blackGlass, -0.2, 1.1, 0);
    car.position.set(x, 0, z);
    parked.add(car);
    covers.push({ x, y: 0, z: z + (z > 0 ? 1.4 : -1.4), nx: 0, nz: z > 0 ? 1 : -1 });
  }
  group.add(parked);
}

function buildTrafficLights(group: THREE.Group, mats: MaterialLibrary): { group: THREE.Group; phase: number }[] {
  const lights: { group: THREE.Group; phase: number }[] = [];
  const spots: [number, number][] = [
    [STATE_STREET_X, MAIN_STREET_Z],
    [EXCHANGE_X, MAIN_STREET_Z],
    [ST_PAUL_X, MAIN_STREET_Z],
    [STATE_STREET_X, BROAD_STREET_Z],
    [SOUTH_AVE_X, MAIN_STREET_Z],
    [EXCHANGE_X, BROAD_STREET_Z],
  ];
  spots.forEach(([x, z], i) => {
    const g = new THREE.Group();
    addMesh(g, new THREE.CylinderGeometry(0.08, 0.1, 5.6, 8), mats.steel, 0, 2.8, 0);
    addMesh(g, new THREE.BoxGeometry(0.38, 1.15, 0.28), mats.hqBlack, 0.28, 5.3, 0);
    const red = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshStandardMaterial({ color: 0x330808, emissive: 0xff2a2a, emissiveIntensity: 1.6 }));
    const yel = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshStandardMaterial({ color: 0x332808, emissive: 0x221800, emissiveIntensity: 0.2 }));
    const grn = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshStandardMaterial({ color: 0x083308, emissive: 0x113311, emissiveIntensity: 0.2 }));
    red.position.set(0.28, 5.62, 0.16);
    yel.position.set(0.28, 5.3, 0.16);
    grn.position.set(0.28, 4.98, 0.16);
    red.name = 'red';
    yel.name = 'yel';
    grn.name = 'grn';
    g.add(red, yel, grn);
    g.position.set(x + 8.6, 0, z + 8.6);
    group.add(g);
    lights.push({ group: g, phase: i * 0.7 });
  });
  return lights;
}

function buildParkingGarage(group: THREE.Group, mats: MaterialLibrary, colliders: AABB[], lamps: THREE.PointLight[]): void {
  const { x, z, w, d } = GARAGE;
  addMesh(group, new THREE.BoxGeometry(w, 10.2, 0.5), mats.concrete, x, 5.1, z - d / 2);
  addMesh(group, new THREE.BoxGeometry(w, 10.2, 0.5), mats.concrete, x, 5.1, z + d / 2);
  addMesh(group, new THREE.BoxGeometry(0.5, 10.2, d), mats.concrete, x - w / 2, 5.1, z);
  addMesh(group, new THREE.BoxGeometry(0.5, 4.2, 6), mats.concrete, x + w / 2, 7.9, z - 6);
  addMesh(group, new THREE.BoxGeometry(0.5, 4.2, 6), mats.concrete, x + w / 2, 7.9, z + 6);
  addMesh(group, new THREE.BoxGeometry(w - 1.2, 0.28, d - 1.2), mats.concrete, x, 3.25, z, false, true);
  addMesh(group, new THREE.BoxGeometry(w - 1.2, 0.28, d - 1.2), mats.concrete, x, 6.45, z, false, true);
  addMesh(group, new THREE.BoxGeometry(6.5, 0.22, 8), mats.concrete, x - 7, 1.6, z + 2, false, true).rotation.x = -0.32;
  colliders.push(boxAABB(x, 0, z - d / 2, w, 10.2, 0.5));
  colliders.push(boxAABB(x, 0, z + d / 2, w, 10.2, 0.5));
  colliders.push(boxAABB(x - w / 2, 0, z, 0.5, 10.2, d));
  colliders.push(boxAABB(x + w / 2, 6.2, z - 6, 0.5, 4.2, 6));
  colliders.push(boxAABB(x + w / 2, 6.2, z + 6, 0.5, 4.2, 6));
  colliders.push(boxAABB(x, 10.05, z, w, 0.28, d));
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.4), new THREE.MeshStandardMaterial({ map: signTexture('PARKING', 'DOWNTOWN GARAGE'), emissive: 0x223311, emissiveIntensity: 0.4 }));
  sign.position.set(x + w / 2 + 0.3, 4.4, z);
  sign.rotation.y = Math.PI / 2;
  group.add(sign);
  for (const y of [2.6, 5.6, 8.6]) {
    const light = new THREE.PointLight(0xfff1d0, 16, 18, 1.6);
    light.position.set(x, y, z);
    group.add(light);
    lamps.push(light);
    const fixture = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 0.08, 0.4),
      new THREE.MeshStandardMaterial({ color: 0xfff4d2, emissive: 0xffd27a, emissiveIntensity: 2.1 }),
    );
    fixture.position.set(x, y + 0.35, z);
    group.add(fixture);
  }
}

function buildBoundary(group: THREE.Group, mats: MaterialLibrary, colliders: AABB[]): void {
  const h = 4.2;
  const t = 2.4;
  const lenX = MAP_BOUNDS.maxX - MAP_BOUNDS.minX + 8;
  const lenZ = MAP_BOUNDS.maxZ - MAP_BOUNDS.minZ + 8;
  addMesh(group, new THREE.BoxGeometry(lenX, h, t), mats.concrete, 0, h / 2, MAP_BOUNDS.minZ);
  addMesh(group, new THREE.BoxGeometry(lenX, h, t), mats.concrete, 0, h / 2, MAP_BOUNDS.maxZ);
  addMesh(group, new THREE.BoxGeometry(t, h, lenZ), mats.concrete, MAP_BOUNDS.minX, h / 2, 0);
  addMesh(group, new THREE.BoxGeometry(t, h, lenZ), mats.concrete, MAP_BOUNDS.maxX, h / 2, 0);
  colliders.push(boxAABB(0, 0, MAP_BOUNDS.minZ, lenX, h, t));
  colliders.push(boxAABB(0, 0, MAP_BOUNDS.maxZ, lenX, h, t));
  colliders.push(boxAABB(MAP_BOUNDS.minX, 0, 0, t, h, lenZ));
  colliders.push(boxAABB(MAP_BOUNDS.maxX, 0, 0, t, h, lenZ));

  const express = mats.asphalt;
  addMesh(group, new THREE.BoxGeometry(340, 1.1, 14), express, 0, 7.4, -168, false, true);
  addMesh(group, new THREE.BoxGeometry(340, 1.1, 14), express, 0, 7.4, 168, false, true);
  addMesh(group, new THREE.BoxGeometry(14, 1.1, 340), express, -168, 7.4, 0, false, true);
  addMesh(group, new THREE.BoxGeometry(14, 1.1, 340), express, 168, 7.4, 0, false, true);
  for (const z of [-168, 168]) {
    for (let x = -150; x <= 150; x += 30) {
      addMesh(group, new THREE.BoxGeometry(1.4, 7.2, 1.4), mats.concrete, x, 3.6, z);
    }
  }
  for (const mark of DOWNTOWN_BOUNDARY.labels) {
    addMesh(group, new THREE.CylinderGeometry(0.12, 0.16, 3.4, 8), mats.gold, mark.x, 1.7, mark.z);
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(6.4, 1.2),
      new THREE.MeshStandardMaterial({ map: signTexture(mark.text, 'DOWNTOWN LIMIT'), emissive: 0x3a2e10, emissiveIntensity: 0.4 }),
    );
    plate.position.set(mark.x, 3.6, mark.z);
    if (Math.abs(mark.x) > 100) plate.rotation.y = mark.x > 0 ? -Math.PI / 2 : Math.PI / 2;
    group.add(plate);
  }
}

function buildSkyline(group: THREE.Group, mats: MaterialLibrary): void {
  const count = 36;
  const towers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mats.windows, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2;
    const r = 188 + (i % 5) * 8;
    const h = 40 + (i % 7) * 12;
    dummy.position.set(Math.cos(ang) * r, h / 2, Math.sin(ang) * r);
    dummy.scale.set(10 + (i % 4) * 3, h, 10 + (i % 3) * 3);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    towers.setMatrixAt(i, dummy.matrix);
  }
  towers.instanceMatrix.needsUpdate = true;
  group.add(towers);
}

export function updateDowntown(
  dt: number,
  time: number,
  waterMat: THREE.ShaderMaterial,
  trafficLights: { group: THREE.Group; phase: number }[],
  night: boolean,
): void {
  waterMat.uniforms.uTime.value = time;
  waterMat.uniforms.uNight.value = night ? 1 : 0.25;
  for (const light of trafficLights) {
    const cycle = (time + light.phase) % 9;
    const red = light.group.getObjectByName('red') as THREE.Mesh;
    const yel = light.group.getObjectByName('yel') as THREE.Mesh;
    const grn = light.group.getObjectByName('grn') as THREE.Mesh;
    const set = (mesh: THREE.Mesh, on: boolean, color: number) => {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.emissive.setHex(on ? color : 0x111111);
      mat.emissiveIntensity = on ? 2.2 : 0.15;
    };
    set(red, cycle < 4.2, 0xff2a2a);
    set(yel, cycle >= 4.2 && cycle < 5.1, 0xffcc33);
    set(grn, cycle >= 5.1, 0x33ff66);
  }
  void dt;
}
