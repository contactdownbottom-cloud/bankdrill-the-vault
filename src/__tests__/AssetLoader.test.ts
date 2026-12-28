import { afterEach, describe, expect, it, vi } from 'vitest';
import { MODEL_CATALOG, probeModelUrl } from '../assets/AssetLoader';
import { MINT_MODEL_CATALOG } from '../assets/mintCatalog';

describe('AssetLoader catalog and probes', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('does not probe nonexistent guard model URLs', () => {
    const urls = MODEL_CATALOG.flatMap((entry) => entry.urls);
    expect(urls.some((url) => url.includes('guard-one') || url.includes('guard-two'))).toBe(false);
    expect(MINT_MODEL_CATALOG).toHaveLength(20);
    expect(urls.filter((url) => url.endsWith('.glb')).length).toBeGreaterThanOrEqual(20);
  });

  it('uses HEAD and rejects missing or HTML responses', async () => {
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      expect(init?.method).toBe('HEAD');
      if (String(url).includes('missing')) {
        return new Response(null, { status: 404 });
      }
      if (String(url).includes('spa')) {
        return new Response(null, { status: 200, headers: { 'content-type': 'text/html' } });
      }
      return new Response(null, { status: 200, headers: { 'content-type': 'model/gltf-binary' } });
    });
    vi.stubGlobal('fetch', fetchMock);

    await expect(probeModelUrl('./assets/models/downtown/park-bench.glb')).resolves.toBe(true);
    await expect(probeModelUrl('./missing.glb')).resolves.toBe(false);
    await expect(probeModelUrl('./spa.glb')).resolves.toBe(false);
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
