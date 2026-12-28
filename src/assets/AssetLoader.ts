import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MINT_MODEL_CATALOG } from './mintCatalog';

export interface ModelRequest {
  id: string;
  urls: string[];
}

export interface ModelLoadResult {
  id: string;
  url: string | null;
  loaded: boolean;
  format: 'glb' | 'gltf' | 'fbx' | null;
  error: string | null;
}

export const MODEL_CATALOG: ModelRequest[] = [
  { id: 'suv', urls: ['./assets/models/vehicles/armored-black-suv.glb'] },
  { id: 'hq', urls: ['./assets/models/downtown/neoclassical-bank-building.glb'] },
  { id: 'downtown', urls: ['./assets/models/downtown/modern-office-skyscraper.glb'] },
  ...MINT_MODEL_CATALOG,
];

function formatOf(url: string): ModelLoadResult['format'] {
  const lower = url.toLowerCase();
  if (lower.endsWith('.glb')) return 'glb';
  if (lower.endsWith('.gltf')) return 'gltf';
  if (lower.endsWith('.fbx')) return 'fbx';
  return null;
}

export async function probeModelUrl(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (res.status === 405 || res.status === 501) return true;
    if (!res.ok) return false;
    const type = (res.headers.get('content-type') || '').toLowerCase();
    if (type.includes('text/html')) return false;
    return true;
  } catch {
    return false;
  }
}

export class AssetLoader {
  private gltf = new GLTFLoader();
  private fbx = new FBXLoader();
  private cache = new Map<string, THREE.Group>();
  results: ModelLoadResult[] = [];

  async loadGroup(url: string): Promise<THREE.Group> {
    const cached = this.cache.get(url);
    if (cached) return cached.clone(true);
    const format = formatOf(url);
    let group: THREE.Group;
    if (format === 'fbx') {
      const root = await this.fbx.loadAsync(url);
      group = root;
    } else if (format === 'glb' || format === 'gltf') {
      const gltf = await this.gltf.loadAsync(url);
      group = gltf.scene;
    } else {
      throw new Error(`Unsupported model format: ${url}`);
    }
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = false;
        obj.receiveShadow = true;
      }
    });
    this.cache.set(url, group);
    return group.clone(true);
  }

  async tryLoad(request: ModelRequest): Promise<{ result: ModelLoadResult; group: THREE.Group | null }> {
    let lastError = 'No authored model is present for this slot';
    for (const url of request.urls) {
      try {
        if (!(await probeModelUrl(url))) {
          lastError = `Missing ${url}`;
          continue;
        }
        const group = await this.loadGroup(url);
        const result: ModelLoadResult = {
          id: request.id,
          url,
          loaded: true,
          format: formatOf(url),
          error: null,
        };
        return { result, group };
      } catch (error) {
        lastError = error instanceof Error ? error.message : String(error);
      }
    }
    return {
      result: {
        id: request.id,
        url: null,
        loaded: false,
        format: null,
        error: lastError,
      },
      group: null,
    };
  }

  async preloadCatalog(catalog: ModelRequest[] = MODEL_CATALOG): Promise<ModelLoadResult[]> {
    const seen = new Set<string>();
    const unique = catalog.filter((request) => {
      if (seen.has(request.id)) return false;
      seen.add(request.id);
      return true;
    });
    const loaded = await Promise.all(unique.map(async (request) => (await this.tryLoad(request)).result));
    this.results = loaded;
    return loaded;
  }
}
