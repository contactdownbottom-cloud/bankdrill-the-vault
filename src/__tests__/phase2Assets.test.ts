import { describe, expect, it } from 'vitest';
import { CHARACTER_ASSETS, CIVILIAN_PORTRAITS, FREE_ROAM_CAST, INTRUDER_FULL, INTRUDER_PORTRAITS, WEAPON_ASSETS } from '../characters/assets';
import { MINT_MODEL_CATALOG } from '../assets/mintCatalog';
import licenses from '../../ASSET_LICENSES.md?raw';
import physicsSource from '../physics/PhysicsWorld.ts?raw';
import loaderSource from '../assets/AssetLoader.ts?raw';
import gameSource from '../Game.ts?raw';

const assetUrls = import.meta.glob('../../public/assets/**/*', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>;

const imageInline = import.meta.glob('../../public/assets/**/*.{png,jpg,jpeg,webp}', {
  eager: true,
  query: '?inline',
  import: 'default',
}) as Record<string, string>;

function publicPath(modulePath: string): string {
  return modulePath.replace('../../public/', '');
}

async function sha256(dataUrl: string): Promise<string> {
  const encoded = dataUrl.slice(dataUrl.indexOf(',') + 1);
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

describe('Phase 2 asset and split boundaries', () => {
  it('keeps canonical character and weapon files on disk', () => {
    const available = new Set(Object.keys(assetUrls).map(publicPath));
    const paths = [
      ...Object.values(CHARACTER_ASSETS).flatMap((asset) => [
        asset.fullPng,
        asset.fullWebp,
        asset.portraitPng,
        asset.portraitWebp,
        asset.apose,
        asset.combat,
        asset.actions,
        asset.actionsAlt,
        asset.locomotion,
      ]),
      ...FREE_ROAM_CAST.flatMap((entry) => [entry.full, entry.portrait]),
      ...Object.values(INTRUDER_PORTRAITS),
      ...Object.values(INTRUDER_FULL),
      CIVILIAN_PORTRAITS.man,
      CIVILIAN_PORTRAITS.woman,
      CIVILIAN_PORTRAITS.manFull,
      CIVILIAN_PORTRAITS.womanFull,
      CIVILIAN_PORTRAITS.lineup,
      ...Object.values(WEAPON_ASSETS).map((asset) => asset!.src),
    ];
    for (const rel of paths) {
      expect(available.has(rel.replace(/^\.\//, '')), rel).toBe(true);
    }
  });

  it('has no remaining byte-identical image duplicates', async () => {
    const groups = new Map<string, string[]>();
    for (const [modulePath, dataUrl] of Object.entries(imageInline)) {
      const hash = await sha256(dataUrl);
      const list = groups.get(hash) ?? [];
      list.push(publicPath(modulePath));
      groups.set(hash, list);
    }
    const dups = [...groups.values()].filter((list) => list.length > 1);
    expect(dups).toEqual([]);
  });

  it('lists every public asset in ASSET_LICENSES.md', () => {
    for (const modulePath of Object.keys(assetUrls)) {
      const rel = `public/${publicPath(modulePath)}`;
      expect(licenses.includes(rel), rel).toBe(true);
    }
  });

  it('keeps the 20 Mint models and lazy-loads heavy runtime modules', () => {
    expect(MINT_MODEL_CATALOG).toHaveLength(20);
    expect(physicsSource.includes("import RAPIER from '@dimforge/rapier3d-compat'")).toBe(false);
    expect(physicsSource.includes("import('@dimforge/rapier3d-compat')")).toBe(true);
    expect(loaderSource.includes("from 'three/addons/loaders/FBXLoader.js'")).toBe(false);
    expect(loaderSource.includes("import('three/addons/loaders/FBXLoader.js')")).toBe(true);
    expect(gameSource.includes("import('./gfx/PostFX')")).toBe(true);
    expect(gameSource.includes("import('./missions/mission01/Mission01GameMode')")).toBe(true);
  });
});
