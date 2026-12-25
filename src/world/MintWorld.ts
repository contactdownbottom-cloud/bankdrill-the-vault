import * as THREE from 'three';
import type { AssetLoader } from '../assets/AssetLoader';
import { cloneFitted, fitModel } from '../assets/fitModel';
import { MINT_MODEL_URLS } from '../assets/mintCatalog';
import { disablePropShadows, freezeStaticTree, setHeroShadows } from '../gfx/StaticScene';
import type { ArmoredVehicle } from '../vehicle/Vehicle';
import {
  GARAGE,
  RIVER_X,
} from './layout';
import type { WorldData } from './World';

export interface MintDressingResult {
  loaded: string[];
  failed: string[];
  suvApplied: boolean;
  vaultDoorApplied: boolean;
}

interface Placement {
  x: number;
  z: number;
  yaw?: number;
  y?: number;
}

const CELL = 48;

function placeClone(parent: THREE.Object3D, template: THREE.Group, placement: Placement, hero: boolean): THREE.Group {
  const clone = cloneFitted(template);
  clone.position.set(placement.x, placement.y ?? 0, placement.z);
  clone.rotation.y = placement.yaw ?? 0;
  if (hero) setHeroShadows(clone, true);
  else disablePropShadows(clone);
  parent.add(clone);
  freezeStaticTree(clone);
  return clone;
}

function meshParts(template: THREE.Object3D): Array<{ geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[]; local: THREE.Matrix4 }> {
  template.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(template.matrixWorld).invert();
  const parts: Array<{ geometry: THREE.BufferGeometry; material: THREE.Material | THREE.Material[]; local: THREE.Matrix4 }> = [];
  template.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    const local = obj.matrixWorld.clone().premultiply(inv);
    parts.push({ geometry: obj.geometry, material: obj.material, local });
  });
  return parts;
}

function bakeCell(
  parent: THREE.Object3D,
  name: string,
  template: THREE.Group,
  placements: Placement[],
  castShadow: boolean,
): THREE.Group | null {
  if (!placements.length) return null;
  const group = new THREE.Group();
  group.name = name;
  const parts = meshParts(template);
  const dummy = new THREE.Object3D();
  const composed = new THREE.Matrix4();
  for (const part of parts) {
    const inst = new THREE.InstancedMesh(part.geometry, part.material, placements.length);
    inst.castShadow = castShadow;
    inst.receiveShadow = true;
    inst.frustumCulled = true;
    placements.forEach((placement, index) => {
      dummy.position.set(placement.x, placement.y ?? 0, placement.z);
      dummy.rotation.set(0, placement.yaw ?? 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      composed.multiplyMatrices(dummy.matrix, part.local);
      inst.setMatrixAt(index, composed);
    });
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.matrixAutoUpdate = false;
    inst.updateMatrix();
    group.add(inst);
  }
  parent.add(group);
  return group;
}

function cellId(prefix: string, x: number, z: number): string {
  return `${prefix}-${Math.floor(x / CELL)}-${Math.floor(z / CELL)}`;
}

function addPlacementsByCell(
  parent: THREE.Object3D,
  prefix: string,
  template: THREE.Group,
  placements: Placement[],
  castShadow: boolean,
): void {
  const cells = new Map<string, Placement[]>();
  for (const placement of placements) {
    const id = cellId(prefix, placement.x, placement.z);
    const list = cells.get(id) ?? [];
    list.push(placement);
    cells.set(id, list);
  }
  for (const [id, list] of cells) bakeCell(parent, id, template, list, castShadow);
}

async function loadFitted(
  assets: AssetLoader,
  url: string,
  target: { length?: number; height?: number; width?: number; max?: number },
  yaw = 0,
): Promise<THREE.Group | null> {
  try {
    const source = await assets.loadGroup(url);
    return fitModel(source, { target, yaw, ground: true }).group;
  } catch {
    return null;
  }
}

export async function dressMintWorld(
  assets: AssetLoader,
  world: WorldData,
  vehicle: ArmoredVehicle,
): Promise<MintDressingResult> {
  const loaded: string[] = [];
  const failed: string[] = [];
  const root = new THREE.Group();
  root.name = 'mint-world';
  world.group.add(root);

  const take = async (
    id: string,
    url: string,
    target: { length?: number; height?: number; width?: number; max?: number },
    yaw = 0,
  ): Promise<THREE.Group | null> => {
    const fitted = await loadFitted(assets, url, target, yaw);
    if (fitted) loaded.push(id);
    else failed.push(id);
    return fitted;
  };

  const [
    suv,
    vaultDoor,
    bank,
    artDeco,
    glassOffice,
    modernOffice,
    storefront,
    garage,
    flyover,
    police,
    van,
    swat,
    black,
    lamp,
    bench,
    hydrant,
    boom,
    light,
    barrier,
    cone,
  ] = await Promise.all([
    take('armoredBlackSuv', MINT_MODEL_URLS.armoredBlackSuv, { length: 4.9 }, 0),
    take('bankVaultDoor', MINT_MODEL_URLS.bankVaultDoor, { height: 3.4 }, 0),
    take('neoclassicalBankBuilding', MINT_MODEL_URLS.neoclassicalBankBuilding, { width: 22 }, 0),
    take('artDecoSkyscraper', MINT_MODEL_URLS.artDecoSkyscraper, { height: 64 }),
    take('glassOfficeBuilding', MINT_MODEL_URLS.glassOfficeBuilding, { height: 42 }),
    take('modernOfficeSkyscraper', MINT_MODEL_URLS.modernOfficeSkyscraper, { height: 58 }),
    take('downtownStorefrontRow', MINT_MODEL_URLS.downtownStorefrontRow, { width: 18 }),
    take('concreteParkingGarage', MINT_MODEL_URLS.concreteParkingGarage, { width: 24 }),
    take('flyoverBridge', MINT_MODEL_URLS.flyoverBridge, { length: 48 }),
    take('policeSuv', MINT_MODEL_URLS.policeSuv, { length: 4.9 }),
    take('armoredSecurityVan', MINT_MODEL_URLS.armoredSecurityVan, { length: 5.6 }),
    take('swatArmoredTruck', MINT_MODEL_URLS.swatArmoredTruck, { length: 6.1 }),
    take('blackSuv', MINT_MODEL_URLS.blackSuv, { length: 4.8 }),
    take('doubleArmStreetLamp', MINT_MODEL_URLS.doubleArmStreetLamp, { height: 5.6 }),
    take('parkBench', MINT_MODEL_URLS.parkBench, { length: 1.85 }),
    take('redFireHydrant', MINT_MODEL_URLS.redFireHydrant, { height: 0.88 }),
    take('parkingBoomBarrierGate', MINT_MODEL_URLS.parkingBoomBarrierGate, { length: 3.6 }),
    take('threeLampTrafficLight', MINT_MODEL_URLS.threeLampTrafficLight, { height: 4.8 }),
    take('concreteRoadBarrier', MINT_MODEL_URLS.concreteRoadBarrier, { length: 2.1 }),
    take('orangeTrafficCone', MINT_MODEL_URLS.orangeTrafficCone, { height: 0.72 }),
  ]);

  let suvApplied = false;
  if (suv) {
    vehicle.applyAuthoredBody(suv);
    suvApplied = true;
  }

  let vaultDoorApplied = false;
  if (vaultDoor) {
    world.vaultDoor.clear();
    vaultDoor.position.set(0, -2.9, 0);
    world.vaultDoor.add(vaultDoor);
    setHeroShadows(vaultDoor, true);
    vaultDoorApplied = true;
  }

  if (bank) {
    placeClone(root, bank, { x: -30, z: -22, yaw: 0 }, false);
    placeClone(root, bank, { x: 30, z: -22, yaw: 0 }, false);
  }

  if (artDeco) {
    placeClone(root, artDeco, { x: -60, z: -26, yaw: Math.PI }, false);
  }

  if (glassOffice) placeClone(root, glassOffice, { x: 16, z: 26, yaw: Math.PI }, false);
  if (modernOffice) placeClone(root, modernOffice, { x: 16, z: -78, yaw: 0 }, false);
  if (glassOffice) placeClone(root, glassOffice, { x: 40, z: 26, yaw: Math.PI }, false);
  if (modernOffice) placeClone(root, modernOffice, { x: -16, z: 74, yaw: Math.PI }, false);
  if (storefront) {
    addPlacementsByCell(
      root,
      'mint-storefront',
      storefront,
      [
        { x: -48, z: -14, yaw: 0 },
        { x: 22, z: -14, yaw: 0 },
      ],
      false,
    );
  }

  if (garage) {
    placeClone(root, garage, { x: GARAGE.x - 18, z: GARAGE.z + 18, yaw: Math.PI / 2 }, false);
  }

  if (flyover) {
    const placed = placeClone(root, flyover, { x: RIVER_X, y: 0.05, z: 24, yaw: 0 }, false);
    placed.scale.z *= 16.4 / 44.5;
    placed.matrixAutoUpdate = false;
    placed.updateMatrix();
  }

  if (police) {
    placeClone(root, police, { x: -14.5, z: 8.4, yaw: Math.PI / 2 }, false);
  }
  if (van) {
    placeClone(root, van, { x: 14.5, z: 8.4, yaw: -Math.PI / 2 }, false);
  }
  if (swat) {
    placeClone(root, swat, { x: -18.5, z: -12.5, yaw: Math.PI / 2 }, false);
  }
  if (black) {
    placeClone(root, black, { x: 22, z: -6.5, yaw: Math.PI / 2 }, false);
  }

  // Repeated Mint street props are ~20k triangles each. Keep the GLBs loaded,
  // and use the cheap instanced downtown furniture for citywide coverage.
  void lamp;
  void hydrant;
  void bench;
  void boom;
  void light;
  void barrier;
  void cone;

  freezeStaticTree(root);
  return { loaded, failed, suvApplied, vaultDoorApplied };
}

export function registerMintStreaming(
  register: (id: string, x: number, z: number, radius: number) => void,
  root: THREE.Object3D,
): void {
  const mint = root.getObjectByName('mint-world');
  if (!mint) return;
  for (const child of mint.children) {
    if (!child.name.startsWith('mint-')) continue;
    const box = new THREE.Box3().setFromObject(child);
    if (!Number.isFinite(box.min.x)) continue;
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const radius = Math.max(18, Math.hypot(size.x, size.z) * 0.5);
    register(child.name, center.x, center.z, radius);
  }
}
