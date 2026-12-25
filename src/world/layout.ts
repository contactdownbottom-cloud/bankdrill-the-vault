export const MAP_BOUNDS = {
  minX: -148,
  maxX: 148,
  minZ: -148,
  maxZ: 148,
};

export const WARN_MARGIN = 10;
export const RIVER_X = 58;
export const RIVER_HALF = 15;
export const BRIDGE_DECK = 2.15;
export const MAIN_STREET_Z = 0;
export const BROAD_STREET_Z = 52;
export const STATE_STREET_X = -32;
export const EXCHANGE_X = 34;
export const ST_PAUL_X = 98;
export const SOUTH_AVE_X = -88;
export const GARAGE = { x: -70, z: 26, w: 24, d: 20, openX: -58 };
export const PATROL_POINT = { x: RIVER_X, y: BRIDGE_DECK, z: MAIN_STREET_Z };

export const LANDMARKS: { name: string; x: number; z: number }[] = [
  { name: 'BANKDRILL HQ', x: 0, z: -40 },
  { name: 'Main Street', x: 0, z: 0 },
  { name: 'Main Street Bridge', x: RIVER_X, z: MAIN_STREET_Z },
  { name: 'Broad Street Bridge', x: RIVER_X, z: BROAD_STREET_Z },
  { name: 'Genesee Riverfront', x: 40, z: 24 },
  { name: 'Downtown Commercial Block', x: -70, z: -8 },
  { name: 'Parking Garage', x: GARAGE.x, z: GARAGE.z },
  { name: 'Underground Vault', x: 0, z: -58 },
];

export function inMap(x: number, z: number, pad = 0): boolean {
  return x >= MAP_BOUNDS.minX + pad && x <= MAP_BOUNDS.maxX - pad && z >= MAP_BOUNDS.minZ + pad && z <= MAP_BOUNDS.maxZ - pad;
}

export function nearBoundary(x: number, z: number): boolean {
  return (
    x < MAP_BOUNDS.minX + WARN_MARGIN ||
    x > MAP_BOUNDS.maxX - WARN_MARGIN ||
    z < MAP_BOUNDS.minZ + WARN_MARGIN ||
    z > MAP_BOUNDS.maxZ - WARN_MARGIN
  );
}

export function clampToMap(pos: { x: number; z: number }, radius: number): boolean {
  const minX = MAP_BOUNDS.minX + radius + 1.2;
  const maxX = MAP_BOUNDS.maxX - radius - 1.2;
  const minZ = MAP_BOUNDS.minZ + radius + 1.2;
  const maxZ = MAP_BOUNDS.maxZ - radius - 1.2;
  let hit = false;
  if (pos.x < minX) {
    pos.x = minX;
    hit = true;
  } else if (pos.x > maxX) {
    pos.x = maxX;
    hit = true;
  }
  if (pos.z < minZ) {
    pos.z = minZ;
    hit = true;
  } else if (pos.z > maxZ) {
    pos.z = maxZ;
    hit = true;
  }
  return hit;
}

export function onMainStreetBridge(x: number, z: number): boolean {
  return x > 34 && x < 82 && z > -11 && z < 11;
}

export function onBroadStreetBridge(x: number, z: number): boolean {
  return x > 34 && x < 82 && z > 41 && z < 63;
}

export function inRiverChannel(x: number, z: number): boolean {
  return Math.abs(x - RIVER_X) < RIVER_HALF && !onMainStreetBridge(x, z) && !onBroadStreetBridge(x, z);
}

export function inGarage(x: number, z: number): boolean {
  return Math.abs(x - GARAGE.x) < GARAGE.w / 2 - 0.6 && Math.abs(z - GARAGE.z) < GARAGE.d / 2 - 0.6;
}

function bridgeHeight(x: number): number {
  if (x <= 36 || x >= 80) return 0;
  if (x < 42) return ((x - 36) / 6) * BRIDGE_DECK;
  if (x > 74) return ((80 - x) / 6) * BRIDGE_DECK;
  return BRIDGE_DECK;
}

export function downtownGroundHeight(x: number, z: number, y: number): number | null {
  if (onMainStreetBridge(x, z) || onBroadStreetBridge(x, z)) return bridgeHeight(x);
  if (inGarage(x, z)) {
    if (y > 5.1) return 6.45;
    if (y > 2.5) return 3.25;
    if (x < GARAGE.x - 6) {
      const t = Math.max(0, Math.min(1, (GARAGE.z + 8 - z) / 10));
      if (y > 1.2) return 3.25 * t;
    }
    return 0.02;
  }
  if (inRiverChannel(x, z)) return -1.6;
  return null;
}

export function districtName(x: number, z: number, y: number): string {
  if (y < -3 && x > -20 && x < 20 && z < -22 && z > -96) return 'Underground Vault';
  if (x > -18 && x < 18 && z > -56 && z < -24) return 'BANKDRILL HQ';
  if (x > -22 && x < 22 && z > -24 && z < -10) return 'BANKDRILL HQ';
  if (onMainStreetBridge(x, z)) return 'Main Street Bridge';
  if (onBroadStreetBridge(x, z)) return 'Broad Street Bridge';
  if (inGarage(x, z)) return 'Parking Garage';
  if (Math.abs(x - RIVER_X) < 22) return 'Genesee Riverfront';
  if (Math.abs(z - MAIN_STREET_Z) < 12) return 'Main Street';
  if (Math.abs(z - BROAD_STREET_Z) < 12) return 'Broad Street';
  if (Math.abs(x - STATE_STREET_X) < 10) return 'State Street';
  if (Math.abs(x - EXCHANGE_X) < 10) return 'Exchange Blvd';
  if (Math.abs(x - ST_PAUL_X) < 10) return 'St. Paul St';
  if (Math.abs(x - SOUTH_AVE_X) < 10) return 'South Ave';
  if (x < -40 && z > -30 && z < 40) return 'Downtown Commercial Block';
  if (x > 78) return 'East End Downtown';
  return 'Downtown Rochester';
}
