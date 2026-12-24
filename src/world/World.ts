import * as THREE from 'three';
import type { AABB, CoverPoint, Interactable } from '../core/types';
import type { MaterialLibrary } from '../gfx/Materials';
import type { TextureLibrary } from '../gfx/Textures';

export interface WorldData {
  group: THREE.Group;
  colliders: AABB[];
  covers: CoverPoint[];
  interactables: Interactable[];
  vehicleSpawn: THREE.Vector3;
  goldBars: THREE.InstancedMesh;
  cashStacks: THREE.InstancedMesh;
  vaultDoor: THREE.Group;
  helicopter: THREE.Group;
  lamps: THREE.PointLight[];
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

export function groundHeight(x: number, z: number, y: number): number {
  if (y < -3 && x > -20 && x < 20 && z < -22 && z > -96) return -10;
  if (y > 38 && x > -18 && x < 18 && z > -54 && z < -26) return 42;
  if (y > 16 && y < 22 && x > -16 && x < 16 && z > -52 && z < -30) return 18;
  if (y > 10 && y < 16 && x > -16 && x < 16 && z > -52 && z < -30) return 12;
  if (y > 4.5 && y < 10 && x > -16 && x < 16 && z > -52 && z < -30) return 6;
  if (z > 88 && z < 122 && x > -8 && x < 8) return 2.2;
  if (x > -18 && x < 18 && z > -56 && z < -24 && y > -1 && y < 4) return 0.04;
  return 0;
}

export function inVault(x: number, z: number, y: number): boolean {
  return y < -3 && x > -20 && x < 20 && z < -22 && z > -96;
}

export class WorldBuilder {
  mats: MaterialLibrary;
  tex: TextureLibrary;

  constructor(mats: MaterialLibrary, tex: TextureLibrary) {
    this.mats = mats;
    this.tex = tex;
  }

  build(): WorldData {
    const group = new THREE.Group();
    const colliders: AABB[] = [];
    const covers: CoverPoint[] = [];
    const interactables: Interactable[] = [];
    const lamps: THREE.PointLight[] = [];

    this.buildGround(group);
    this.buildStreets(group);
    this.buildRiver(group, colliders);
    this.buildSkyline(group, colliders, covers);
    this.buildStreetProps(group, lamps, covers);
    this.buildHeadquarters(group, colliders, interactables, lamps);
    this.buildVault(group, colliders, interactables, lamps);
    const goldBars = this.buildGold(group);
    const cashStacks = this.buildCash(group);
    const vaultDoor = this.buildVaultDoor(group, interactables);
    const helicopter = this.buildHelicopter(group);
    this.buildParkingGarage(group, colliders);
    this.placeMissionProps(interactables);

    return {
      group,
      colliders,
      covers,
      interactables,
      vehicleSpawn: new THREE.Vector3(6.5, 0, 4),
      goldBars,
      cashStacks,
      vaultDoor,
      helicopter,
      lamps,
    };
  }

  private buildGround(group: THREE.Group): void {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), this.mats.asphalt);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    group.add(ground);
  }

  private buildStreets(group: THREE.Group): void {
    const sidewalk = this.mats.sidewalk;
    const mark = new THREE.MeshStandardMaterial({ color: 0xd8c98a, roughness: 0.6, metalness: 0.1 });
    for (let i = -4; i <= 4; i++) {
      const z = i * 40;
      addMesh(group, new THREE.BoxGeometry(280, 0.12, 3.2), sidewalk, 0, 0.06, z - 9.2, false, true);
      addMesh(group, new THREE.BoxGeometry(280, 0.12, 3.2), sidewalk, 0, 0.06, z + 9.2, false, true);
      addMesh(group, new THREE.BoxGeometry(3.2, 0.12, 280), sidewalk, i * 40 - 9.2, 0.06, 0, false, true);
      addMesh(group, new THREE.BoxGeometry(3.2, 0.12, 280), sidewalk, i * 40 + 9.2, 0.06, 0, false, true);
    }
    for (let x = -120; x <= 120; x += 8) {
      addMesh(group, new THREE.BoxGeometry(3.4, 0.02, 0.18), mark, x, 0.03, 0, false, false);
      addMesh(group, new THREE.BoxGeometry(0.18, 0.02, 3.4), mark, 0, 0.03, x, false, false);
    }
  }

  private buildRiver(group: THREE.Group, colliders: AABB[]): void {
    const water = new THREE.Mesh(new THREE.PlaneGeometry(280, 36), this.mats.water);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -0.35, 105);
    group.add(water);
    addMesh(group, new THREE.BoxGeometry(18, 0.5, 36), this.mats.concrete, 0, 1.9, 105, true, true);
    addMesh(group, new THREE.BoxGeometry(1.1, 1.4, 36), this.mats.steel, -8.4, 2.6, 105);
    addMesh(group, new THREE.BoxGeometry(1.1, 1.4, 36), this.mats.steel, 8.4, 2.6, 105);
    for (let z = 90; z <= 120; z += 6) {
      addMesh(group, new THREE.CylinderGeometry(0.12, 0.12, 4.2, 8), this.mats.gold, -8.4, 3.4, z);
      addMesh(group, new THREE.CylinderGeometry(0.12, 0.12, 4.2, 8), this.mats.gold, 8.4, 3.4, z);
    }
    colliders.push(boxAABB(-8.4, 1.8, 105, 1.1, 2.2, 36));
    colliders.push(boxAABB(8.4, 1.8, 105, 1.1, 2.2, 36));
    const bank = this.mats.concrete;
    addMesh(group, new THREE.BoxGeometry(280, 1.4, 3), bank, 0, 0.2, 86);
    addMesh(group, new THREE.BoxGeometry(280, 1.4, 3), bank, 0, 0.2, 124);
  }

  private buildSkyline(group: THREE.Group, colliders: AABB[], covers: CoverPoint[]): void {
    const buildings: { x: number; z: number; w: number; d: number; h: number; brick: boolean }[] = [];
    for (let gx = -3; gx <= 3; gx++) {
      for (let gz = -3; gz <= 3; gz++) {
        if (gx === 0 && gz === -1) continue;
        if (gz === 2) continue;
        const x = gx * 40 + (gx >= 0 ? 20 : -20);
        const z = gz * 40 + (gz >= 0 ? 20 : -20);
        if (Math.abs(x) < 26 && z < -10 && z > -70) continue;
        const w = 14 + ((gx * 13 + gz * 7) % 8);
        const d = 14 + ((gx * 5 + gz * 11) % 8);
        const h = 18 + ((Math.abs(gx) + Math.abs(gz) * 3) % 7) * 8 + (gx === 0 ? 10 : 0);
        buildings.push({ x, z, w, d, h, brick: (gx + gz) % 2 === 0 });
      }
    }
    buildings.push({ x: -48, z: -8, w: 16, d: 18, h: 28, brick: true });
    buildings.push({ x: 48, z: -28, w: 18, d: 16, h: 46, brick: false });
    buildings.push({ x: -36, z: 48, w: 20, d: 16, h: 34, brick: false });
    buildings.push({ x: 40, z: 52, w: 16, d: 18, h: 30, brick: true });

    const dummy = new THREE.Object3D();
    const body = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.mats.windows, buildings.length);
    body.castShadow = false;
    body.receiveShadow = true;
    buildings.forEach((b, i) => {
      dummy.position.set(b.x, b.h / 2, b.z);
      dummy.scale.set(b.w, b.h, b.d);
      dummy.updateMatrix();
      body.setMatrixAt(i, dummy.matrix);
      colliders.push(boxAABB(b.x, 0, b.z, b.w, b.h, b.d));
      covers.push({ x: b.x + b.w / 2 + 1.2, y: 0, z: b.z, nx: 1, nz: 0 });
      covers.push({ x: b.x - b.w / 2 - 1.2, y: 0, z: b.z, nx: -1, nz: 0 });
    });
    body.instanceMatrix.needsUpdate = true;
    group.add(body);

    const roofMat = this.mats.concrete;
    buildings.forEach((b) => {
      addMesh(group, new THREE.BoxGeometry(b.w + 0.4, 0.5, b.d + 0.4), roofMat, b.x, b.h + 0.2, b.z, false, true);
    });
  }

  private buildStreetProps(group: THREE.Group, lamps: THREE.PointLight[], covers: CoverPoint[]): void {
    const poleGeo = new THREE.CylinderGeometry(0.08, 0.1, 5.2, 8);
    const headGeo = new THREE.SphereGeometry(0.22, 10, 10);
    const treeTrunk = new THREE.CylinderGeometry(0.16, 0.22, 2.4, 7);
    const treeTop = new THREE.ConeGeometry(1.3, 3.2, 8);
    const lampCount = 48;
    const poles = new THREE.InstancedMesh(poleGeo, this.mats.steel, lampCount);
    const heads = new THREE.InstancedMesh(headGeo, this.mats.lamp, lampCount);
    const trunks = new THREE.InstancedMesh(treeTrunk, this.mats.wood, 36);
    const crowns = new THREE.InstancedMesh(treeTop, this.mats.foliage, 36);
    const dummy = new THREE.Object3D();
    let li = 0;
    let ti = 0;
    for (let i = -5; i <= 5; i++) {
      for (const side of [-11.4, 11.4]) {
        if (li >= lampCount) break;
        const x = i * 22;
        dummy.position.set(x, 2.6, side);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        poles.setMatrixAt(li, dummy.matrix);
        dummy.position.set(x, 5.3, side);
        dummy.updateMatrix();
        heads.setMatrixAt(li, dummy.matrix);
        if (li % 6 === 0) {
          const light = new THREE.PointLight(0xffd7a0, 12, 26, 2);
          light.position.set(x, 5.2, side);
          group.add(light);
          lamps.push(light);
        }
        li++;
      }
      if (ti < 36) {
        dummy.position.set(i * 18 + 6, 1.2, 13.2);
        dummy.updateMatrix();
        trunks.setMatrixAt(ti, dummy.matrix);
        dummy.position.set(i * 18 + 6, 3.4, 13.2);
        dummy.updateMatrix();
        crowns.setMatrixAt(ti, dummy.matrix);
        ti++;
      }
    }
    poles.castShadow = true;
    group.add(poles, heads, trunks, crowns);

    const carMat = new THREE.MeshPhysicalMaterial({ color: 0x1a1c22, metalness: 0.7, roughness: 0.28, clearcoat: 0.8 });
    for (let i = 0; i < 10; i++) {
      const x = -50 + i * 11;
      const z = i % 2 === 0 ? -6.4 : 6.4;
      const car = new THREE.Group();
      addMesh(car, new THREE.BoxGeometry(4.2, 0.7, 1.8), carMat, 0, 0.55, 0);
      addMesh(car, new THREE.BoxGeometry(2.2, 0.55, 1.7), this.mats.blackGlass, -0.2, 1.1, 0);
      car.position.set(x, 0, z);
      group.add(car);
      covers.push({ x, y: 0, z: z + (z > 0 ? 1.4 : -1.4), nx: 0, nz: z > 0 ? 1 : -1 });
    }
  }

  private buildHeadquarters(
    group: THREE.Group,
    colliders: AABB[],
    interactables: Interactable[],
    lamps: THREE.PointLight[],
  ): void {
    const hq = new THREE.Group();
    const black = this.mats.hqBlack;
    const gold = this.mats.gold;
    addMesh(hq, new THREE.BoxGeometry(36, 42, 4), black, 0, 21, -54);
    addMesh(hq, new THREE.BoxGeometry(4, 42, 28), black, -18, 21, -40);
    addMesh(hq, new THREE.BoxGeometry(4, 42, 28), black, 18, 21, -40);
    addMesh(hq, new THREE.BoxGeometry(14, 42, 2.2), black, -11, 21, -25.2);
    addMesh(hq, new THREE.BoxGeometry(14, 42, 2.2), black, 11, 21, -25.2);
    addMesh(hq, new THREE.BoxGeometry(8.4, 36.5, 2.2), black, 0, 23.2, -25.2);
    addMesh(hq, new THREE.BoxGeometry(36.6, 0.6, 32.6), black, 0, 42.2, -40);
    addMesh(hq, new THREE.BoxGeometry(10, 0.3, 0.3), gold, 0, 5.1, -24.8);
    addMesh(hq, new THREE.BoxGeometry(0.3, 4.6, 0.3), gold, -4.1, 2.3, -24.8);
    addMesh(hq, new THREE.BoxGeometry(0.3, 4.6, 0.3), gold, 4.1, 2.3, -24.8);

    const glass = addMesh(hq, new THREE.BoxGeometry(28, 34, 0.2), this.mats.blackGlass, 0, 22, -24.4, false, false);
    glass.castShadow = false;

    const sign = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.4), new THREE.MeshStandardMaterial({ map: this.tex.sign, emissive: 0x6a5420, emissiveIntensity: 0.85 }));
    sign.position.set(0, 8.4, -23.9);
    hq.add(sign);
    const crown = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: this.tex.crown, transparent: true }));
    crown.position.set(0, 44.2, -40);
    hq.add(crown);
    addMesh(hq, new THREE.ConeGeometry(1.4, 2.4, 4), gold, 0, 44.6, -40);

    addMesh(hq, new THREE.BoxGeometry(32, 0.12, 28), this.mats.marble, 0, 0.06, -40, false, true);
    addMesh(hq, new THREE.BoxGeometry(32, 5.4, 0.4), this.mats.marble, 0, 2.7, -53.6);
    addMesh(hq, new THREE.BoxGeometry(0.4, 5.4, 26), this.mats.marble, -15.6, 2.7, -40);
    addMesh(hq, new THREE.BoxGeometry(0.4, 5.4, 26), this.mats.marble, 15.6, 2.7, -40);
    addMesh(hq, new THREE.BoxGeometry(8, 3.2, 1.4), this.mats.hqBlack, 0, 1.6, -50.5);
    const lobbySign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.4), new THREE.MeshStandardMaterial({ map: this.tex.sign, emissive: 0x221c08, emissiveIntensity: 0.5 }));
    lobbySign.position.set(0, 3.6, -49.7);
    hq.add(lobbySign);

    const lobbyLight = new THREE.PointLight(0xffe0a8, 18, 28, 2);
    lobbyLight.position.set(0, 4.6, -38);
    hq.add(lobbyLight);
    lamps.push(lobbyLight);
    const facade = new THREE.PointLight(0xffd27a, 22, 36, 2);
    facade.position.set(0, 8, -20);
    hq.add(facade);
    lamps.push(facade);
    addMesh(hq, new THREE.BoxGeometry(0.25, 38, 0.25), gold, -16.2, 21, -24.6);
    addMesh(hq, new THREE.BoxGeometry(0.25, 38, 0.25), gold, 16.2, 21, -24.6);

    this.buildInteriorFloor(hq, 6, 'GYM', -8, -40, this.mats.rubber);
    this.buildInteriorFloor(hq, 12, 'SERVER ROOM', -8, -42, this.mats.steel);
    this.buildInteriorFloor(hq, 18, 'EXECUTIVE OFFICE', 8, -40, this.mats.wood);
    addMesh(hq, new THREE.BoxGeometry(32, 0.2, 28), this.mats.concrete, 0, 42, -40, false, true);
    addMesh(hq, new THREE.CylinderGeometry(6.5, 6.5, 0.08, 32), this.mats.gold, 0, 42.12, -40, false, true);
    addMesh(hq, new THREE.BoxGeometry(2.2, 0.04, 0.4), this.mats.lamp, 0, 42.16, -40, false, false);

    addMesh(hq, new THREE.BoxGeometry(3.2, 0.2, 18), this.mats.steel, 13.2, 3, -40);
    for (let y = 0; y <= 42; y += 6) {
      addMesh(hq, new THREE.BoxGeometry(3.2, 0.18, 3.2), this.mats.gold, 13.2, y + 0.1, -48);
    }

    group.add(hq);

    colliders.push(boxAABB(0, 0, -54, 36, 42, 4));
    colliders.push(boxAABB(-18, 0, -40, 4, 42, 28));
    colliders.push(boxAABB(18, 0, -40, 4, 42, 28));
    colliders.push(boxAABB(-11, 0, -25.2, 14, 42, 2.2));
    colliders.push(boxAABB(11, 0, -25.2, 14, 42, 2.2));
    colliders.push(boxAABB(0, 5.2, -25.2, 8.4, 36.8, 2.2));
    colliders.push(boxAABB(0, 0, -50.5, 8, 3.2, 1.4));

    interactables.push({ id: 'elev-lobby', kind: 'elevator', x: 13.2, y: 0, z: -48, radius: 2.2, label: 'Elevator — Lobby / Gym / Server / Executive / Roof / Vault', data: { floor: 0 } });
    interactables.push({ id: 'elev-gym', kind: 'elevator', x: 13.2, y: 6, z: -48, radius: 2.2, label: 'Elevator', data: { floor: 6 } });
    interactables.push({ id: 'elev-server', kind: 'elevator', x: 13.2, y: 12, z: -48, radius: 2.2, label: 'Elevator', data: { floor: 12 } });
    interactables.push({ id: 'elev-exec', kind: 'elevator', x: 13.2, y: 18, z: -48, radius: 2.2, label: 'Elevator', data: { floor: 18 } });
    interactables.push({ id: 'elev-roof', kind: 'elevator', x: 13.2, y: 42, z: -48, radius: 2.2, label: 'Elevator', data: { floor: 42 } });
    interactables.push({ id: 'stairs-vault', kind: 'door', x: 0, y: 0, z: -52, radius: 2.4, label: 'Descend to Underground Vault' });
    interactables.push({ id: 'stairs-up', kind: 'door', x: 0, y: -10, z: -26, radius: 2.4, label: 'Return to Lobby' });
  }

  private buildInteriorFloor(hq: THREE.Group, y: number, _name: string, x: number, z: number, floorMat: THREE.Material): void {
    addMesh(hq, new THREE.BoxGeometry(30, 0.16, 24), floorMat, 0, y, -40, false, true);
    addMesh(hq, new THREE.BoxGeometry(30, 4.4, 0.3), this.mats.concrete, 0, y + 2.2, -51.6);
    if (y === 12) {
      for (let i = 0; i < 6; i++) {
        addMesh(hq, new THREE.BoxGeometry(1.1, 2.6, 0.7), this.mats.steel, -12 + i * 2.2, y + 1.4, z);
        addMesh(hq, new THREE.BoxGeometry(0.9, 2.2, 0.08), this.mats.ledBlue, -12 + i * 2.2, y + 1.4, z + 0.4, false, false);
      }
      const l = new THREE.PointLight(0x3db7ff, 10, 16, 2);
      l.position.set(x, y + 3, z);
      hq.add(l);
    } else if (y === 6) {
      addMesh(hq, new THREE.BoxGeometry(2.4, 0.4, 1.1), this.mats.steel, -6, y + 0.4, -38);
      addMesh(hq, new THREE.BoxGeometry(2.4, 0.4, 1.1), this.mats.steel, -2, y + 0.4, -38);
      addMesh(hq, new THREE.TorusGeometry(0.7, 0.08, 8, 16), this.mats.steel, 4, y + 1.2, -42);
    } else {
      addMesh(hq, new THREE.BoxGeometry(3.4, 0.8, 1.6), this.mats.wood, 6, y + 0.5, -42);
      addMesh(hq, new THREE.BoxGeometry(1.2, 1.4, 1.2), this.mats.leather, 8.4, y + 0.8, -40);
      const l = new THREE.PointLight(0xffd9a0, 8, 14, 2);
      l.position.set(6, y + 3, -40);
      hq.add(l);
    }
  }

  private buildVault(
    group: THREE.Group,
    colliders: AABB[],
    interactables: Interactable[],
    lamps: THREE.PointLight[],
  ): void {
    const v = new THREE.Group();
    addMesh(v, new THREE.BoxGeometry(40, 0.2, 74), this.mats.concrete, 0, -10.05, -58, false, true);
    addMesh(v, new THREE.BoxGeometry(40, 6, 0.5), this.mats.steel, 0, -7, -22.2);
    addMesh(v, new THREE.BoxGeometry(40, 6, 0.5), this.mats.steel, 0, -7, -95.5);
    addMesh(v, new THREE.BoxGeometry(0.5, 6, 74), this.mats.steel, -20, -7, -58);
    addMesh(v, new THREE.BoxGeometry(0.5, 6, 74), this.mats.steel, 20, -7, -58);
    addMesh(v, new THREE.BoxGeometry(12, 6, 0.4), this.mats.steel, -13, -7, -48);
    addMesh(v, new THREE.BoxGeometry(12, 6, 0.4), this.mats.steel, 13, -7, -48);
    addMesh(v, new THREE.BoxGeometry(0.4, 6, 16), this.mats.steel, -8, -7, -40);
    addMesh(v, new THREE.BoxGeometry(0.4, 6, 16), this.mats.steel, 8, -7, -40);

    for (let i = 0; i < 8; i++) {
      const rackL = addMesh(v, new THREE.BoxGeometry(1.4, 3.2, 8), this.mats.steel, -16, -8.3, -58 - i * 0.1);
      rackL.position.z = -56 - (i % 4) * 3.2;
      rackL.position.x = i < 4 ? -16 : 16;
      addMesh(v, new THREE.BoxGeometry(1.2, 2.8, 0.08), this.mats.gold, rackL.position.x + (i < 4 ? 0.7 : -0.7), -8.3, rackL.position.z, false, false);
    }

    for (let i = 0; i < 6; i++) {
      addMesh(v, new THREE.BoxGeometry(1.6, 2.4, 0.5), this.mats.steel, 12, -8.7, -36 - i * 1.4);
      addMesh(v, new THREE.BoxGeometry(1.3, 2.1, 0.06), this.mats.lamp, 12, -8.7, -35.7 - i * 1.4, false, false);
    }
    addMesh(v, new THREE.BoxGeometry(4.2, 0.8, 1.6), this.mats.steel, 10, -9.5, -42);

    for (let i = 0; i < 4; i++) {
      addMesh(v, new THREE.BoxGeometry(1.8, 1.1, 0.12), this.mats.ledBlue, -16 + i * 2.1, -7.4, -33.2, false, false);
    }
    addMesh(v, new THREE.BoxGeometry(5, 0.8, 1.8), this.mats.steel, -12, -9.5, -40);

    const vaultLight = new THREE.PointLight(0xffe2b0, 14, 30, 2);
    vaultLight.position.set(0, -6.5, -58);
    v.add(vaultLight);
    lamps.push(vaultLight);
    const blue = new THREE.PointLight(0x3db7ff, 8, 16, 2);
    blue.position.set(-12, -7, -38);
    v.add(blue);

    group.add(v);
    colliders.push(boxAABB(0, -10, -22.2, 40, 6, 0.5));
    colliders.push(boxAABB(0, -10, -95.5, 40, 6, 0.5));
    colliders.push(boxAABB(-20, -10, -58, 0.5, 6, 74));
    colliders.push(boxAABB(20, -10, -58, 0.5, 6, 74));
    colliders.push(boxAABB(-13, -10, -48, 12, 6, 0.4));
    colliders.push(boxAABB(13, -10, -48, 12, 6, 0.4));

    interactables.push({ id: 'vault-door', kind: 'vault', x: 0, y: -10, z: -47, radius: 3.2, label: 'Open / Close Vault Door' });
    interactables.push({ id: 'node-1', kind: 'terminal', x: -12, y: 12, z: -40, radius: 2, label: 'Restore security node' });
    interactables.push({ id: 'node-2', kind: 'terminal', x: -8, y: 12, z: -44, radius: 2, label: 'Restore security node' });
    interactables.push({ id: 'node-3', kind: 'terminal', x: -4, y: 12, z: -40, radius: 2, label: 'Restore security node' });
    interactables.push({ id: 'hack-1', kind: 'terminal', x: -14, y: -10, z: -36, radius: 2, label: 'Interrupt hack' });
    interactables.push({ id: 'hack-2', kind: 'terminal', x: -10, y: -10, z: -40, radius: 2, label: 'Interrupt hack' });
    interactables.push({ id: 'hack-3', kind: 'terminal', x: -12, y: -10, z: -44, radius: 2, label: 'Interrupt hack' });
  }

  private buildVaultDoor(group: THREE.Group, interactables: Interactable[]): THREE.Group {
    void interactables;
    const door = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.TorusGeometry(3.3, 0.28, 12, 40), this.mats.steel);
    const face = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.15, 0.55, 40), this.mats.steel);
    face.rotation.x = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.7, 20), this.mats.gold);
    hub.rotation.x = Math.PI / 2;
    door.add(ring, face, hub);
    for (let i = 0; i < 8; i++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.12), this.mats.gold);
      spoke.rotation.z = (i / 8) * Math.PI;
      door.add(spoke);
    }
    door.position.set(0, -7.1, -48);
    group.add(door);
    return door;
  }

  private buildGold(group: THREE.Group): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.16, 0.2), this.mats.gold, 240);
    const dummy = new THREE.Object3D();
    let i = 0;
    for (let p = 0; p < 8; p++) {
      const px = p < 4 ? -10 : 10;
      const pz = -60 - (p % 4) * 4;
      addMesh(group, new THREE.BoxGeometry(2.2, 0.18, 1.6), this.mats.wood, px, -9.9, pz, false, true);
      for (let n = 0; n < 24 && i < 240; n++) {
        dummy.position.set(px - 0.7 + (n % 4) * 0.45, -9.7 + Math.floor(n / 8) * 0.18, pz - 0.5 + Math.floor((n % 8) / 4) * 0.28);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i++, dummy.matrix);
      }
    }
    for (let n = 0; n < 48 && i < 240; n++) {
      dummy.position.set(-6 + (n % 8) * 0.5, -9.7, -84 - Math.floor(n / 8) * 0.4);
      dummy.updateMatrix();
      mesh.setMatrixAt(i++, dummy.matrix);
    }
    mesh.castShadow = true;
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
    return mesh;
  }

  private buildCash(group: THREE.Group): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.18, 0.28), this.mats.cash, 160);
    const dummy = new THREE.Object3D();
    let i = 0;
    for (let p = 0; p < 6; p++) {
      const px = -8 + (p % 3) * 8;
      const pz = -82 - Math.floor(p / 3) * 4;
      addMesh(group, new THREE.BoxGeometry(2.4, 0.16, 1.8), this.mats.wood, px, -9.9, pz, false, true);
      for (let n = 0; n < 20 && i < 160; n++) {
        dummy.position.set(px - 0.8 + (n % 5) * 0.38, -9.7 + Math.floor(n / 10) * 0.2, pz - 0.5 + Math.floor((n % 10) / 5) * 0.4);
        dummy.updateMatrix();
        mesh.setMatrixAt(i++, dummy.matrix);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    group.add(mesh);
    return mesh;
  }

  private buildHelicopter(group: THREE.Group): THREE.Group {
    const heli = new THREE.Group();
    const body = new THREE.MeshPhysicalMaterial({ color: 0x111114, metalness: 0.7, roughness: 0.28, clearcoat: 0.6 });
    addMesh(heli, new THREE.BoxGeometry(4.6, 1.3, 1.6), body, 0, 0.9, 0);
    addMesh(heli, new THREE.BoxGeometry(1.6, 0.9, 1.4), this.mats.blackGlass, 1.4, 1.15, 0);
    addMesh(heli, new THREE.BoxGeometry(3.4, 0.18, 0.28), body, -3.4, 1.15, 0);
    const rotor = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.05, 0.22), this.mats.steel);
    rotor.position.set(0, 1.7, 0);
    rotor.name = 'rotor';
    heli.add(rotor);
    addMesh(heli, new THREE.BoxGeometry(0.18, 0.05, 1.6), this.mats.steel, -5, 1.3, 0);
    heli.position.set(0, 42.1, -40);
    group.add(heli);
    return heli;
  }

  private buildParkingGarage(group: THREE.Group, colliders: AABB[]): void {
    addMesh(group, new THREE.BoxGeometry(22, 10, 16), this.mats.concrete, 62, 5, 8);
    addMesh(group, new THREE.BoxGeometry(20, 0.3, 14), this.mats.concrete, 62, 3.4, 8, false, true);
    addMesh(group, new THREE.BoxGeometry(20, 0.3, 14), this.mats.concrete, 62, 6.6, 8, false, true);
    colliders.push(boxAABB(62, 0, 8, 22, 10, 16));
  }

  private placeMissionProps(interactables: Interactable[]): void {
    interactables.push({ id: 'civ-1', kind: 'civilian', x: -6, y: 0, z: -36, radius: 2, label: 'Rescue civilian' });
    interactables.push({ id: 'civ-2', kind: 'civilian', x: 5, y: 0, z: -42, radius: 2, label: 'Rescue civilian' });
    interactables.push({ id: 'civ-3', kind: 'civilian', x: -3, y: 0, z: -46, radius: 2, label: 'Rescue civilian' });
    interactables.push({ id: 'vip', kind: 'vip', x: 4, y: 42, z: -36, radius: 2.2, label: 'Rescue VIP' });
    interactables.push({ id: 'crate-1', kind: 'crate', x: 12, y: -10, z: -38, radius: 2, label: 'Recover stolen crate' });
    interactables.push({ id: 'crate-2', kind: 'crate', x: 8, y: -10, z: -44, radius: 2, label: 'Recover stolen crate' });
    interactables.push({ id: 'crate-3', kind: 'crate', x: 14, y: -10, z: -42, radius: 2, label: 'Recover stolen crate' });
    interactables.push({ id: 'gold-1', kind: 'gold', x: -10, y: -10, z: -60, radius: 2.2, label: 'Recover gold pallet' });
    interactables.push({ id: 'gold-2', kind: 'gold', x: 10, y: -10, z: -60, radius: 2.2, label: 'Recover gold pallet' });
    interactables.push({ id: 'gold-3', kind: 'gold', x: -10, y: -10, z: -68, radius: 2.2, label: 'Recover gold pallet' });
    interactables.push({ id: 'gold-4', kind: 'gold', x: 10, y: -10, z: -68, radius: 2.2, label: 'Recover gold pallet' });
    interactables.push({ id: 'gold-5', kind: 'gold', x: -4, y: -10, z: -84, radius: 2.2, label: 'Secure cash pallet' });
    interactables.push({ id: 'gold-6', kind: 'gold', x: 4, y: -10, z: -84, radius: 2.2, label: 'Secure cash pallet' });
    interactables.push({ id: 'patrol', kind: 'extract', x: 0, y: 2.2, z: 104, radius: 8, label: 'Patrol checkpoint' });
    interactables.push({ id: 'm1-security', kind: 'terminal', x: -12, y: -10, z: -40, radius: 2.4, label: 'Secure Security Console' });
    interactables.push({ id: 'm1-vault-lock', kind: 'terminal', x: 0, y: -10, z: -52, radius: 2.6, label: 'Lock Vault Security Terminal' });
    interactables.push({ id: 'm1-evac', kind: 'extract', x: 0, y: 0, z: -16, radius: 5.5, label: 'HQ Safe Evacuation Zone' });
  }
}

export function resolveCollisions(pos: THREE.Vector3, radius: number, height: number, colliders: AABB[]): void {
  for (const c of colliders) {
    if (pos.y + height < c.minY || pos.y > c.maxY) continue;
    const nearestX = Math.max(c.minX, Math.min(pos.x, c.maxX));
    const nearestZ = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
    const dx = pos.x - nearestX;
    const dz = pos.z - nearestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      if (distSq < 1e-6) {
        const left = pos.x - c.minX;
        const right = c.maxX - pos.x;
        const near = pos.z - c.minZ;
        const far = c.maxZ - pos.z;
        const m = Math.min(left, right, near, far);
        if (m === left) pos.x = c.minX - radius;
        else if (m === right) pos.x = c.maxX + radius;
        else if (m === near) pos.z = c.minZ - radius;
        else pos.z = c.maxZ + radius;
      } else {
        const dist = Math.sqrt(distSq);
        const push = (radius - dist) / dist;
        pos.x += dx * push;
        pos.z += dz * push;
      }
    }
  }
}

export function raycastColliders(
  origin: THREE.Vector3,
  dir: THREE.Vector3,
  maxDist: number,
  colliders: AABB[],
): number {
  let best = maxDist;
  for (const c of colliders) {
    const t = rayAABB(origin, dir, c, maxDist);
    if (t !== null && t < best) best = t;
  }
  return best;
}

function rayAABB(origin: THREE.Vector3, dir: THREE.Vector3, c: AABB, maxDist: number): number | null {
  let tmin = 0;
  let tmax = maxDist;
  const axes: Array<['x' | 'y' | 'z', number, number]> = [
    ['x', c.minX, c.maxX],
    ['y', c.minY, c.maxY],
    ['z', c.minZ, c.maxZ],
  ];
  for (const [axis, min, max] of axes) {
    const o = origin[axis];
    const d = dir[axis];
    if (Math.abs(d) < 1e-8) {
      if (o < min || o > max) return null;
    } else {
      let t1 = (min - o) / d;
      let t2 = (max - o) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
  }
  return tmin;
}
