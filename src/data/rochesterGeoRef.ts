/**
 * Downtown Rochester geographic reference (game-local meters).
 *
 * Provenance:
 * - Street names, river corridor, and intersection topology are derived from
 *   publicly available downtown Rochester, NY layout references, including
 *   OpenStreetMap (© OpenStreetMap contributors, ODbL) and City of Rochester
 *   public street maps.
 * - Coordinates below are normalized into the BANKDRILL local meter frame
 *   centered near Main Street & Exchange Boulevard / the Genesee River.
 * - Building names, signage, and footprints in this game are fictionalized
 *   recreations of downtown character. They are not surveyed copies of
 *   private buildings.
 *
 * Axis convention matches the playable map: +X east, +Z south, origin near
 * Main Street plaza in front of BANKDRILL HQ.
 */

export const GEO_PROVENANCE = {
  locality: 'Downtown Rochester, New York',
  sources: [
    'OpenStreetMap downtown Rochester street and river centerlines (ODbL)',
    'Public municipal street layout of Main, Broad, State, Exchange, St. Paul, and South Ave',
  ],
  licenseNote:
    'OSM data is used only as a geographic reference for original game layout. Game meshes, names, and interiors are original / CC0 assets.',
  origin: {
    name: 'Main Street & Exchange Boulevard / Genesee River',
    lat: 43.15685,
    lon: -77.61115,
  },
} as const;

export interface GeoPoint {
  x: number;
  z: number;
  lat?: number;
  lon?: number;
}

export interface StreetCenterline {
  id: string;
  name: string;
  axis: 'ew' | 'ns';
  game: number;
  osmHint: string;
}

export interface IntersectionNode {
  id: string;
  name: string;
  x: number;
  z: number;
}

export interface DistrictZone {
  id: string;
  name: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface LandmarkFootprint {
  id: string;
  fictionalName: string;
  inspiredBy: string;
  x: number;
  z: number;
  w: number;
  d: number;
}

/** Approximate WGS84 to local meters around the downtown origin, then snapped to the playable grid. */
export function wgs84ToGame(lat: number, lon: number): GeoPoint {
  const origin = GEO_PROVENANCE.origin;
  const mPerDegLat = 111_320;
  const mPerDegLon = 111_320 * Math.cos((origin.lat * Math.PI) / 180);
  const east = (lon - origin.lon) * mPerDegLon;
  const north = (lat - origin.lat) * mPerDegLat;
  return { x: east, z: -north, lat, lon };
}

export const STREET_CENTERLINES: StreetCenterline[] = [
  { id: 'main', name: 'Main Street', axis: 'ew', game: 0, osmHint: 'Main Street Bridge / Four Corners' },
  { id: 'broad', name: 'Broad Street', axis: 'ew', game: 52, osmHint: 'Broad Street Aqueduct / Bridge' },
  { id: 'north', name: 'Inner Loop North', axis: 'ew', game: -96, osmHint: 'Downtown north commercial spine' },
  { id: 'south', name: 'Inner Loop South', axis: 'ew', game: 96, osmHint: 'Downtown south commercial spine' },
  { id: 'court', name: 'Court Street', axis: 'ew', game: -52, osmHint: 'Court Street civic blocks' },
  { id: 'state', name: 'State Street', axis: 'ns', game: -32, osmHint: 'State Street west of the river' },
  { id: 'exchange', name: 'Exchange Boulevard', axis: 'ns', game: 34, osmHint: 'Exchange Blvd west bank' },
  { id: 'stpaul', name: 'St. Paul Street', axis: 'ns', game: 98, osmHint: 'St. Paul Street east of the Genesee' },
  { id: 'southave', name: 'South Avenue', axis: 'ns', game: -88, osmHint: 'South Avenue west downtown' },
  { id: 'mill', name: 'Mill Street', axis: 'ns', game: 0, osmHint: 'HQ plaza / river approach' },
];

export const INTERSECTION_NODES: IntersectionNode[] = [
  { id: 'main-state', name: 'Main & State', x: -32, z: 0 },
  { id: 'main-exchange', name: 'Main & Exchange', x: 34, z: 0 },
  { id: 'main-stpaul', name: 'Main & St. Paul', x: 98, z: 0 },
  { id: 'main-south', name: 'Main & South', x: -88, z: 0 },
  { id: 'broad-state', name: 'Broad & State', x: -32, z: 52 },
  { id: 'broad-exchange', name: 'Broad & Exchange', x: 34, z: 52 },
  { id: 'main-bridge', name: 'Main Street Bridge', x: 58, z: 0 },
  { id: 'broad-bridge', name: 'Broad Street Bridge', x: 58, z: 52 },
];

export const RIVER_CORRIDOR: GeoPoint[] = [
  { x: 58, z: -140 },
  { x: 58, z: -80 },
  { x: 58, z: -20 },
  { x: 58, z: 0 },
  { x: 58, z: 52 },
  { x: 58, z: 100 },
  { x: 58, z: 140 },
];

export const DISTRICT_ZONES: DistrictZone[] = [
  { id: 'hq', name: 'BANKDRILL HQ', minX: -22, maxX: 22, minZ: -62, maxZ: -10 },
  { id: 'four-corners', name: 'Four Corners', minX: -20, maxX: 20, minZ: -16, maxZ: 16 },
  { id: 'west-commercial', name: 'West Commercial', minX: -140, maxX: -40, minZ: -40, maxZ: 40 },
  { id: 'exchange', name: 'Exchange / Riverfront', minX: 20, maxX: 50, minZ: -40, maxZ: 70 },
  { id: 'east-end', name: 'East End', minX: 78, maxX: 148, minZ: -80, maxZ: 80 },
  { id: 'garage', name: 'Civic Garage', minX: -86, maxX: -54, minZ: 12, maxZ: 40 },
  { id: 'vault', name: 'Underground Vault', minX: -22, maxX: 22, minZ: -120, maxZ: -22 },
];

export const LANDMARK_FOOTPRINTS: LandmarkFootprint[] = [
  {
    id: 'genesee-wings',
    fictionalName: 'Genesee Wings Tower',
    inspiredBy: 'Art Deco twin-wing crown character of downtown Rochester Times Square architecture',
    x: -60,
    z: -26,
    w: 22,
    d: 18,
  },
  {
    id: 'midtown-spire',
    fictionalName: 'Midtown Spire',
    inspiredBy: 'Downtown office-tower skyline along the Main Street corridor',
    x: 16,
    z: 26,
    w: 16,
    d: 16,
  },
  {
    id: 'exchange-plaza',
    fictionalName: 'Exchange Plaza Tower',
    inspiredBy: 'West-bank office slabs facing Exchange Boulevard',
    x: 16,
    z: -78,
    w: 18,
    d: 16,
  },
  {
    id: 'hq',
    fictionalName: 'BANKDRILL Headquarters',
    inspiredBy: 'Neoclassical downtown bank facades',
    x: 0,
    z: -40,
    w: 36,
    d: 32,
  },
  {
    id: 'civic-exchange',
    fictionalName: 'Riverfront Civic Exchange',
    inspiredBy: 'Riverfront civic / commercial frontage along the Genesee',
    x: 40,
    z: 26,
    w: 16,
    d: 18,
  },
  {
    id: 'garage',
    fictionalName: 'Downtown Concrete Parking Garage',
    inspiredBy: 'Multi-level downtown parking structures',
    x: -70,
    z: 26,
    w: 24,
    d: 20,
  },
];

export const DOWNTOWN_BOUNDARY = {
  minX: -148,
  maxX: 148,
  minZ: -148,
  maxZ: 148,
  labels: [
    { text: 'INNER LOOP WEST', x: -146, z: 0 },
    { text: 'INNER LOOP EAST', x: 146, z: 0 },
    { text: 'INNER LOOP NORTH', x: 0, z: -146 },
    { text: 'INNER LOOP SOUTH', x: 0, z: 146 },
  ],
} as const;
