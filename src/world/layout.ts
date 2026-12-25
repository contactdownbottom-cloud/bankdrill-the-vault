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
  { name: 'Genesee Wings Tower', x: -60, z: -26 },
  { name: 'Midtown Spire', x: 16, z: 26 },
  { name: 'Exchange Plaza Tower', x: 16, z: -78 },
  { name: 'Riverfront Civic Exchange', x: 40, z: 26 },
  { name: 'Service Passage Exit', x: 42, z: -108 },
];

export const STOREFRONTS = [
  { id: 'annex-west', x: -48, z: 16, w: 14, d: 12, door: 'south' as const },
  { id: 'annex-east', x: 22, z: 16, w: 14, d: 12, door: 'south' as const },
];

export const PASSAGE = {
  vaultMouthZ: -94,
  southZ: -118,
  eastX: 42,
  exitZ: -108,
  halfW: 2.6,
};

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

export function inStorefront(x: number, z: number): boolean {
  return STOREFRONTS.some((s) => Math.abs(x - s.x) < s.w / 2 - 0.4 && Math.abs(z - s.z) < s.d / 2 - 0.4);
}

export function inServicePassage(x: number, z: number, y: number): boolean {
  if (y > -2.2) return false;
  const ns = Math.abs(x) < PASSAGE.halfW + 0.4 && z < PASSAGE.vaultMouthZ + 1 && z > PASSAGE.southZ - 1;
  const ew = Math.abs(z - PASSAGE.southZ) < PASSAGE.halfW + 0.4 && x > -1 && x < PASSAGE.eastX + 1;
  const ramp = Math.abs(x - PASSAGE.eastX) < 3.2 && z > PASSAGE.southZ - 1 && z < PASSAGE.exitZ + 8;
  return ns || ew || ramp;
}

export function inHqStairwell(x: number, z: number): boolean {
  return Math.abs(x) < 2.6 && z < -50.2 && z > -57.4;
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
  if (inStorefront(x, z) && y > -1 && y < 4) return 0.06;
  if (inHqStairwell(x, z) && y > -11 && y < 1.4) {
    const t = THREE_CLAMP((z + 50.2) / -7.2);
    return -10 * t;
  }
  if (inServicePassage(x, z, y) || (y < -2.2 && inServicePassage(x, z, -10))) {
    if (Math.abs(x - PASSAGE.eastX) < 3.2 && z > PASSAGE.exitZ - 2) {
      const t = THREE_CLAMP((PASSAGE.exitZ + 6 - z) / 12);
      return -10 * (1 - t);
    }
    return -10;
  }
  if (inRiverChannel(x, z)) return -1.6;
  const bank = Math.abs(x - RIVER_X);
  if (bank > RIVER_HALF && bank < RIVER_HALF + 6 && y > -2 && y < 2) {
    const t = (bank - RIVER_HALF) / 6;
    return -1.15 + t * 1.15;
  }
  return null;
}

function THREE_CLAMP(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function districtName(x: number, z: number, y: number): string {
  if (y < -3 && inServicePassage(x, z, y)) return 'Underground Service Passage';
  if (y < -3 && x > -20 && x < 20 && z < -22 && z > -96) return 'Underground Vault';
  if (inStorefront(x, z)) return 'Downtown Annex Interior';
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
  if (Math.hypot(x + 60, z + 26) < 16) return 'Genesee Wings Tower';
  if (Math.hypot(x - 16, z - 26) < 14) return 'Midtown Spire';
  if (Math.hypot(x - 16, z + 78) < 14) return 'Exchange Plaza Tower';
  if (Math.hypot(x - 40, z - 26) < 14) return 'Riverfront Civic Exchange';
  if (x > 78) return 'East End Downtown';
  return 'Downtown Rochester';
}
