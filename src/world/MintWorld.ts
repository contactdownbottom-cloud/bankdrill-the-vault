import * as THREE from 'three';
import type { AssetLoader } from '../assets/AssetLoader';
import { cloneFitted, fitModel } from '../assets/fitModel';
import { MINT_MODEL_URLS } from '../assets/mintCatalog';
import type { ArmoredVehicle } from '../vehicle/Vehicle';
import {
  BROAD_STREET_Z,
  EXCHANGE_X,
  GARAGE,
  MAIN_STREET_Z,
  RIVER_X,
  SOUTH_AVE_X,
  STATE_STREET_X,
  ST_PAUL_X,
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

const EW_STREETS = [-96, -52, MAIN_STREET_Z, BROAD_STREET_Z, 96];

function hideNamed(root: THREE.Object3D, names: string[]): void {
  for (const name of names) {
    const obj = root.getObjectByName(name);
    if (!obj) continue;
    obj.traverse((child) => {
      if (child instanceof THREE.Mesh || child instanceof THREE.InstancedMesh) child.visible = false;
    });
  }
}

function placeClone(parent: THREE.Object3D, template: THREE.Group, placement: Placement): THREE.Group {
  const clone = cloneFitted(template);
  clone.position.set(placement.x, placement.y ?? 0, placement.z);
  clone.rotation.y = placement.yaw ?? 0;
  parent.add(clone);
  return clone;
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

  const suv = await take('armoredBlackSuv', MINT_MODEL_URLS.armoredBlackSuv, { length: 4.9 }, 0);
  let suvApplied = false;
  if (suv) {
    vehicle.applyAuthoredBody(suv);
    suvApplied = true;
  }

  const vaultDoor = await take('bankVaultDoor', MINT_MODEL_URLS.bankVaultDoor, { height: 3.4 }, 0);
  let vaultDoorApplied = false;
  if (vaultDoor) {
    world.vaultDoor.clear();
    vaultDoor.position.set(0, -2.9, 0);
    world.vaultDoor.add(vaultDoor);
    vaultDoorApplied = true;
  }

  const bank = await take('neoclassicalBankBuilding', MINT_MODEL_URLS.neoclassicalBankBuilding, { width: 22 }, 0);
  if (bank) {
    placeClone(root, bank, { x: -30, z: -22, yaw: 0 });
    placeClone(root, bank, { x: 30, z: -22, yaw: 0 });
  }

  const artDeco = await take('artDecoSkyscraper', MINT_MODEL_URLS.artDecoSkyscraper, { height: 64 });
  if (artDeco) {
    placeClone(root, artDeco, { x: -60, z: -26, yaw: Math.PI });
  }
  const glassOffice = await take('glassOfficeBuilding', MINT_MODEL_URLS.glassOfficeBuilding, { height: 42 });
  const modernOffice = await take('modernOfficeSkyscraper', MINT_MODEL_URLS.modernOfficeSkyscraper, { height: 58 });
  const storefront = await take('downtownStorefrontRow', MINT_MODEL_URLS.downtownStorefrontRow, { width: 18 });
  const garage = await take('concreteParkingGarage', MINT_MODEL_URLS.concreteParkingGarage, { width: 24 });
  const flyover = await take('flyoverBridge', MINT_MODEL_URLS.flyoverBridge, { length: 48 });

  const skylineModels = [artDeco, glassOffice, modernOffice, storefront].filter((model): model is THREE.Group => Boolean(model));
  if (skylineModels.length) hideNamed(world.group, ['proc-city-buildings']);

  const blockX = [-136, -104, -60, -16, 16, 80, 114, 140];
  const blockZ = [-124, -74, -26, 26, 74, 124];
  let skylineIndex = 0;
  for (const x of blockX) {
    for (const z of blockZ) {
      if (Math.abs(x) < 24 && z < -10 && z > -70) continue;
      if (Math.abs(x - RIVER_X) < 24) continue;
      if (Math.abs(x - GARAGE.x) < 16 && Math.abs(z - GARAGE.z) < 16) continue;
      if (x === 0 && Math.abs(z) < 16) continue;
      if (Math.abs(x + 60) < 20 && Math.abs(z + 26) < 20) continue;
      if (Math.abs(x - 16) < 16 && Math.abs(z - 26) < 16) continue;
      if (Math.abs(x - 16) < 16 && Math.abs(z + 78) < 16) continue;
      if (Math.abs(x - 40) < 16 && Math.abs(z - 26) < 16) continue;
      if (Math.abs(x + 48) < 16 && Math.abs(z - 16) < 16) continue;
      if (Math.abs(x - 22) < 16 && Math.abs(z - 16) < 16) continue;
      const model = skylineModels[skylineIndex % skylineModels.length];
      if (!model) continue;
      const yaw = z >= 0 ? Math.PI : 0;
      placeClone(root, model, { x, z, yaw });
      skylineIndex++;
    }
  }
  if (storefront) {
    placeClone(root, storefront, { x: -48, z: -14, yaw: 0 });
    placeClone(root, storefront, { x: 22, z: -14, yaw: 0 });
  }

  if (garage) {
    placeClone(root, garage, { x: GARAGE.x - 18, z: GARAGE.z + 18, yaw: Math.PI / 2 });
  }

  if (flyover) {
    const placed = placeClone(root, flyover, { x: RIVER_X, y: 0.05, z: 24, yaw: 0 });
    placed.scale.z *= 16.4 / 44.5;
  }

  const police = await take('policeSuv', MINT_MODEL_URLS.policeSuv, { length: 4.9 });
  const van = await take('armoredSecurityVan', MINT_MODEL_URLS.armoredSecurityVan, { length: 5.6 });
  const swat = await take('swatArmoredTruck', MINT_MODEL_URLS.swatArmoredTruck, { length: 6.1 });
  const black = await take('blackSuv', MINT_MODEL_URLS.blackSuv, { length: 4.8 });
  if (police || van || swat || black) hideNamed(world.group, ['proc-parked-cars']);
  if (police) {
    placeClone(root, police, { x: -14.5, z: 8.4, yaw: Math.PI / 2 });
    placeClone(root, police, { x: STATE_STREET_X + 8.8, z: 18, yaw: 0 });
  }
  if (van) {
    placeClone(root, van, { x: 14.5, z: 8.4, yaw: -Math.PI / 2 });
    placeClone(root, van, { x: EXCHANGE_X - 8.8, z: -18, yaw: Math.PI });
  }
  if (swat) {
    placeClone(root, swat, { x: -18.5, z: -12.5, yaw: Math.PI / 2 });
    placeClone(root, swat, { x: 18.5, z: -12.5, yaw: -Math.PI / 2 });
  }
  if (black) {
    placeClone(root, black, { x: 22, z: -6.5, yaw: Math.PI / 2 });
    placeClone(root, black, { x: -22, z: 6.5, yaw: -Math.PI / 2 });
    placeClone(root, black, { x: -92, z: BROAD_STREET_Z + 6.5, yaw: Math.PI / 2 });
  }

  const lamp = await take('doubleArmStreetLamp', MINT_MODEL_URLS.doubleArmStreetLamp, { height: 5.6 });
  const bench = await take('parkBench', MINT_MODEL_URLS.parkBench, { length: 1.85 });
  const hydrant = await take('redFireHydrant', MINT_MODEL_URLS.redFireHydrant, { height: 0.88 });
  const boom = await take('parkingBoomBarrierGate', MINT_MODEL_URLS.parkingBoomBarrierGate, { length: 3.6 });
  const light = await take('threeLampTrafficLight', MINT_MODEL_URLS.threeLampTrafficLight, { height: 4.8 });
  const barrier = await take('concreteRoadBarrier', MINT_MODEL_URLS.concreteRoadBarrier, { length: 2.1 });
  const cone = await take('orangeTrafficCone', MINT_MODEL_URLS.orangeTrafficCone, { height: 0.72 });

  if (lamp || bench || hydrant) hideNamed(world.group, ['proc-street-furniture']);
  if (light) hideNamed(world.group, ['proc-traffic-lights']);

  if (lamp) {
    for (const z of EW_STREETS) {
      for (let x = -132; x <= 132; x += 22) {
        if (Math.abs(x - RIVER_X) < 20) continue;
        if (Math.abs(x) < 20 && z === -52) continue;
        placeClone(root, lamp, { x, z: z - 11.2, yaw: 0 });
        placeClone(root, lamp, { x: x + 8, z: z + 11.2, yaw: Math.PI });
      }
    }
  }
  if (hydrant) {
    for (const z of EW_STREETS) {
      for (let x = -132; x <= 132; x += 44) {
        if (Math.abs(x - RIVER_X) < 20) continue;
        placeClone(root, hydrant, { x: x + 3, z: z - 11.4 });
      }
    }
  }
  if (bench) {
    for (let i = 0; i < 12; i++) {
      const x = -40 + i * 8;
      if (Math.abs(x) < 18) continue;
      placeClone(root, bench, { x, z: i % 2 === 0 ? 12.6 : -12.6, yaw: i % 2 === 0 ? Math.PI : 0 });
    }
    placeClone(root, bench, { x: -10, z: -14.5, yaw: 0 });
    placeClone(root, bench, { x: 10, z: -14.5, yaw: 0 });
  }
  if (boom) {
    placeClone(root, boom, { x: GARAGE.openX + 1.2, z: GARAGE.z + 4.6, yaw: Math.PI / 2 });
  }
  if (light) {
    const spots: Array<[number, number, number]> = [
      [STATE_STREET_X, MAIN_STREET_Z, 0],
      [EXCHANGE_X, MAIN_STREET_Z, Math.PI],
      [ST_PAUL_X, MAIN_STREET_Z, 0],
      [STATE_STREET_X, BROAD_STREET_Z, Math.PI / 2],
      [SOUTH_AVE_X, MAIN_STREET_Z, -Math.PI / 2],
      [EXCHANGE_X, BROAD_STREET_Z, Math.PI],
    ];
    for (const [x, z, yaw] of spots) {
      placeClone(root, light, { x: x + 8.6, z: z + 8.6, yaw });
    }
  }
  if (barrier) {
    placeClone(root, barrier, { x: -8, z: 11.6, yaw: 0 });
    placeClone(root, barrier, { x: 8, z: 11.6, yaw: 0 });
    placeClone(root, barrier, { x: RIVER_X - 22, z: MAIN_STREET_Z - 8.6, yaw: Math.PI / 2 });
    placeClone(root, barrier, { x: RIVER_X + 22, z: MAIN_STREET_Z + 8.6, yaw: Math.PI / 2 });
  }
  if (cone) {
    const cones: Placement[] = [
      { x: -6.2, z: 10.8 },
      { x: -5.2, z: 10.8 },
      { x: 5.2, z: 10.8 },
      { x: 6.2, z: 10.8 },
      { x: GARAGE.openX + 2.4, z: GARAGE.z + 2.2 },
      { x: GARAGE.openX + 2.4, z: GARAGE.z - 2.2 },
      { x: STATE_STREET_X + 7.4, z: MAIN_STREET_Z + 7.4 },
      { x: EXCHANGE_X - 7.4, z: MAIN_STREET_Z - 7.4 },
    ];
    for (const spot of cones) placeClone(root, cone, spot);
  }

  return { loaded, failed, suvApplied, vaultDoorApplied };
}
