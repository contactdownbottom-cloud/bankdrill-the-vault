import * as THREE from 'three';
import type { PBRMaps } from './Textures';
import type { TextureLibrary } from './Textures';

export function pbrMaterial(
  maps: PBRMaps,
  opts: {
    color?: number;
    metalness?: number;
    roughness?: number;
    emissive?: number;
    emissiveIntensity?: number;
    envMapIntensity?: number;
    clearcoat?: number;
    transparent?: boolean;
    opacity?: number;
  } = {},
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    map: maps.map,
    normalMap: maps.normalMap,
    roughnessMap: maps.roughnessMap,
    metalnessMap: maps.metalnessMap,
    color: opts.color ?? 0xffffff,
    metalness: opts.metalness ?? 1,
    roughness: opts.roughness ?? 1,
    emissive: opts.emissive ?? 0x000000,
    emissiveIntensity: opts.emissiveIntensity ?? 1,
    emissiveMap: maps.emissiveMap ?? null,
    envMapIntensity: opts.envMapIntensity ?? 1.15,
    transparent: opts.transparent ?? false,
    opacity: opts.opacity ?? 1,
  });
  if (maps.normalMap) mat.normalScale = new THREE.Vector2(0.85, 0.85);
  return mat;
}

export class MaterialLibrary {
  asphalt: THREE.MeshStandardMaterial;
  weatheredAsphalt: THREE.MeshStandardMaterial;
  sidewalk: THREE.MeshStandardMaterial;
  plaza: THREE.MeshStandardMaterial;
  marble: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  goldSteel: THREE.MeshStandardMaterial;
  brick: THREE.MeshStandardMaterial;
  limestone: THREE.MeshStandardMaterial;
  granite: THREE.MeshStandardMaterial;
  glass: THREE.MeshPhysicalMaterial;
  windows: THREE.MeshStandardMaterial;
  blackGlass: THREE.MeshPhysicalMaterial;
  visorGlass: THREE.MeshPhysicalMaterial;
  leather: THREE.MeshStandardMaterial;
  fabric: THREE.MeshStandardMaterial;
  skinLight: THREE.MeshStandardMaterial;
  skinDeep: THREE.MeshStandardMaterial;
  skinTan: THREE.MeshStandardMaterial;
  latex: THREE.MeshStandardMaterial;
  knit: THREE.MeshStandardMaterial;
  hair: THREE.MeshStandardMaterial;
  tattoo: THREE.MeshStandardMaterial;
  tactical: THREE.MeshStandardMaterial;
  combatLeather: THREE.MeshStandardMaterial;
  cash: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  lamp: THREE.MeshStandardMaterial;
  ledBlue: THREE.MeshStandardMaterial;
  hqBlack: THREE.MeshStandardMaterial;
  foliage: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;

  constructor(tex: TextureLibrary) {
    this.asphalt = pbrMaterial(tex.asphalt, { roughness: 0.86, metalness: 0.08, envMapIntensity: 1.15, clearcoat: 0.22 });
    this.weatheredAsphalt = pbrMaterial(tex.weatheredAsphalt, { roughness: 1, metalness: 0.18, envMapIntensity: 1.35, clearcoat: 0.28 });
    this.sidewalk = pbrMaterial(tex.concrete, { color: 0xb7b3aa, roughness: 0.9, metalness: 0.05 });
    this.plaza = pbrMaterial(tex.plaza, { roughness: 0.72, metalness: 0.08, envMapIntensity: 1.2 });
    this.marble = pbrMaterial(tex.marble, { roughness: 0.35, metalness: 0.2, envMapIntensity: 1.4, clearcoat: 0.7 });
    this.concrete = pbrMaterial(tex.concrete, { roughness: 0.92, metalness: 0.04 });
    this.steel = pbrMaterial(tex.steel, { roughness: 0.4, metalness: 1, envMapIntensity: 1.3 });
    this.gold = pbrMaterial(tex.gold, { roughness: 0.28, metalness: 1, envMapIntensity: 1.5, emissive: 0x3a2a08, emissiveIntensity: 0.15 });
    this.goldSteel = pbrMaterial(tex.goldSteel, { roughness: 0.32, metalness: 1 });
    this.brick = pbrMaterial(tex.brick, { roughness: 0.85, metalness: 0.04 });
    this.limestone = pbrMaterial(tex.limestone, { roughness: 0.78, metalness: 0.06 });
    this.granite = pbrMaterial(tex.granite, { roughness: 0.7, metalness: 0.12 });
    this.glass = new THREE.MeshPhysicalMaterial({
      color: 0x88aacc,
      metalness: 0.1,
      roughness: 0.08,
      transparent: true,
      opacity: 0.45,
      envMapIntensity: 1.4,
    });
    this.windows = pbrMaterial(tex.windows, {
      color: 0x2a3140,
      roughness: 0.28,
      metalness: 0.4,
      emissive: 0xffffff,
      emissiveIntensity: 1.15,
    });
    this.windows.map!.repeat.set(3, 4);
    this.windows.normalMap!.repeat.set(3, 4);
    this.windows.roughnessMap!.repeat.set(3, 4);
    this.windows.metalnessMap!.repeat.set(3, 4);
    this.windows.emissiveMap!.repeat.set(3, 4);
    this.blackGlass = new THREE.MeshPhysicalMaterial({
      color: 0x0b1220,
      metalness: 0.7,
      roughness: 0.08,
      envMapIntensity: 1.8,
      clearcoat: 1,
    });
    this.visorGlass = new THREE.MeshPhysicalMaterial({
      color: 0x243044,
      metalness: 0.9,
      roughness: 0.05,
      envMapIntensity: 2.4,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      emissive: 0x1a2838,
      emissiveIntensity: 0.22,
    });
    this.leather = pbrMaterial(tex.leather, { roughness: 0.4, metalness: 0.2, clearcoat: 0.85, envMapIntensity: 1.2 });
    this.fabric = pbrMaterial(tex.fabric, { roughness: 0.7, metalness: 0.08 });
    this.skinLight = pbrMaterial(tex.skinLight, { roughness: 0.55, metalness: 0.02 });
    this.skinDeep = pbrMaterial(tex.skinDeep, { roughness: 0.55, metalness: 0.02 });
    this.skinTan = pbrMaterial(tex.skinTan, { roughness: 0.42, metalness: 0.04, clearcoat: 0.28, envMapIntensity: 1.15 });
    this.latex = pbrMaterial(tex.latex, { roughness: 0.16, metalness: 0.28, clearcoat: 1, envMapIntensity: 1.7 });
    this.knit = pbrMaterial(tex.knit, { roughness: 0.78, metalness: 0.04 });
    this.hair = pbrMaterial(tex.hair, { roughness: 0.42, metalness: 0.14, clearcoat: 0.35, envMapIntensity: 1.2 });
    this.tattoo = pbrMaterial(tex.tattoo, { roughness: 0.5, metalness: 0.03, clearcoat: 0.18 });
    this.tactical = pbrMaterial(tex.tactical, { color: 0x3d4656, roughness: 0.68, metalness: 0.08, envMapIntensity: 1.2 });
    this.combatLeather = pbrMaterial(tex.combatLeather, { roughness: 0.62, metalness: 0.08, clearcoat: 0.12 });
    this.cash = pbrMaterial(tex.cash, { roughness: 0.7, metalness: 0.02 });
    this.wood = pbrMaterial(tex.wood, { roughness: 0.6, metalness: 0.05 });
    this.water = pbrMaterial(tex.water, { roughness: 0.12, metalness: 0.7, envMapIntensity: 1.8, transparent: true, opacity: 0.88 });
    this.lamp = new THREE.MeshStandardMaterial({
      color: 0xffe2a8,
      emissive: 0xffc978,
      emissiveIntensity: 1.8,
      roughness: 0.3,
      metalness: 0.1,
    });
    this.ledBlue = new THREE.MeshStandardMaterial({
      color: 0x123044,
      emissive: 0x2aa8ff,
      emissiveIntensity: 2.4,
      roughness: 0.35,
      metalness: 0.4,
    });
    this.hqBlack = pbrMaterial(tex.steel, { color: 0x2a2c33, roughness: 0.48, metalness: 0.32, envMapIntensity: 1.25, clearcoat: 0.22 });
    this.foliage = new THREE.MeshStandardMaterial({ color: 0x2f4a2c, roughness: 0.85, metalness: 0.02 });
    this.rubber = new THREE.MeshStandardMaterial({ color: 0x111114, roughness: 0.9, metalness: 0.05 });
    tex.onReady(() => this.refreshMaps(tex));
  }

  private refreshMaps(tex: TextureLibrary): void {
    const apply = (mat: THREE.MeshStandardMaterial, maps: TextureLibrary['asphalt']) => {
      mat.map = maps.map;
      mat.normalMap = maps.normalMap;
      mat.roughnessMap = maps.roughnessMap;
      mat.needsUpdate = true;
    };
    apply(this.asphalt, tex.asphalt);
    apply(this.weatheredAsphalt, tex.weatheredAsphalt);
    apply(this.brick, tex.brick);
    apply(this.concrete, tex.concrete);
    apply(this.sidewalk, tex.concrete);
    apply(this.plaza, tex.plaza);
    apply(this.limestone, tex.limestone);
    apply(this.granite, tex.granite);
    apply(this.steel, tex.steel);
    apply(this.windows, tex.windows);
  }
}
