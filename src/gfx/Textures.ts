import * as THREE from 'three';

export interface PBRMaps {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
  emissiveMap?: THREE.CanvasTexture;
}

function makeCanvas(size: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('2D canvas unavailable');
  return { canvas, ctx };
}

function hash(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

function noise(x: number, y: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x: number, y: number, octaves = 5): number {
  let v = 0;
  let amp = 0.5;
  let f = 1;
  for (let i = 0; i < octaves; i++) {
    v += noise(x * f, y * f) * amp;
    f *= 2;
    amp *= 0.5;
  }
  return v;
}

function toTexture(canvas: HTMLCanvasElement, srgb: boolean, repeat = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 8;
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function heightToNormal(height: Float32Array, size: number, strength = 2.4): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(size);
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const l = height[y * size + ((x - 1 + size) % size)];
      const r = height[y * size + ((x + 1) % size)];
      const d = height[((y - 1 + size) % size) * size + x];
      const u = height[((y + 1) % size) * size + x];
      const dx = (l - r) * strength;
      const dy = (d - u) * strength;
      const dz = 1;
      const len = Math.hypot(dx, dy, dz) || 1;
      const i = (y * size + x) * 4;
      img.data[i] = ((dx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((dy / len) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((dz / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function grayCanvas(size: number, values: Float32Array): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(size);
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < values.length; i++) {
    const v = Math.max(0, Math.min(255, values[i] * 255));
    img.data[i * 4] = v;
    img.data[i * 4 + 1] = v;
    img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function rgbCanvas(size: number, paint: (x: number, y: number) => [number, number, number]): HTMLCanvasElement {
  const { canvas, ctx } = makeCanvas(size);
  const img = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [r, g, b] = paint(x, y);
      const i = (y * size + x) * 4;
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function pack(
  albedo: HTMLCanvasElement,
  height: Float32Array,
  rough: Float32Array,
  metal: Float32Array,
  size: number,
  repeat: number,
  emissive?: HTMLCanvasElement,
): PBRMaps {
  return {
    map: toTexture(albedo, true, repeat),
    normalMap: toTexture(heightToNormal(height, size), false, repeat),
    roughnessMap: toTexture(grayCanvas(size, rough), false, repeat),
    metalnessMap: toTexture(grayCanvas(size, metal), false, repeat),
    emissiveMap: emissive ? toTexture(emissive, true, repeat) : undefined,
  };
}

export function createAsphalt(size = 512, wet = true): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const albedo = rgbCanvas(size, (x, y) => {
    const n = fbm(x / 28, y / 28, 6);
    const grit = fbm(x / 6, y / 6, 3);
    const crack = Math.abs(fbm(x / 70, y / 18, 3) - 0.5);
    const v = 28 + n * 22 + grit * 10 - (crack < 0.03 ? 12 : 0);
    const i = y * size + x;
    height[i] = n * 0.55 + grit * 0.25;
    rough[i] = wet ? 0.18 + n * 0.16 : 0.72 + n * 0.12;
    metal[i] = wet ? 0.22 : 0.04;
    return [v, v + 1, v + 3];
  });
  return pack(albedo, height, rough, metal, size, 18);
}

export function createMarble(size = 512): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const albedo = rgbCanvas(size, (x, y) => {
    const n = fbm(x / 40, y / 40, 5);
    const vein = Math.pow(Math.abs(Math.sin((x + y * 0.35) / 18 + n * 6)), 8);
    const gold = Math.pow(Math.abs(Math.sin((x * 0.4 - y) / 26 + n * 4)), 12);
    const i = y * size + x;
    height[i] = n * 0.2 + vein * 0.15;
    rough[i] = 0.12 + n * 0.08;
    metal[i] = 0.08 + gold * 0.35;
    const base = 210 + n * 20;
    return [
      Math.min(255, base + gold * 40),
      Math.min(255, base - 6 + gold * 28),
      Math.min(255, base - 18 + vein * 10),
    ];
  });
  return pack(albedo, height, rough, metal, size, 6);
}

export function createConcrete(size = 512): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const albedo = rgbCanvas(size, (x, y) => {
    const n = fbm(x / 22, y / 22, 5);
    const i = y * size + x;
    height[i] = n;
    rough[i] = 0.78 + n * 0.1;
    metal[i] = 0.02;
    const v = 92 + n * 28;
    return [v, v, v + 2];
  });
  return pack(albedo, height, rough, metal, size, 8);
}

export function createSteel(size = 512, goldTint = false): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const albedo = rgbCanvas(size, (x, y) => {
    const n = fbm(x / 16, y / 16, 4);
    const brush = fbm(x / 3, y / 40, 3);
    const i = y * size + x;
    height[i] = brush * 0.35 + n * 0.2;
    rough[i] = 0.22 + n * 0.12;
    metal[i] = 0.92;
    if (goldTint) return [186 + n * 30, 148 + n * 20, 62 + brush * 18];
    const v = 78 + n * 24 + brush * 16;
    return [v, v + 2, v + 6];
  });
  return pack(albedo, height, rough, metal, size, 4);
}

export function createGold(size = 256): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const albedo = rgbCanvas(size, (x, y) => {
    const n = fbm(x / 10, y / 10, 4);
    const i = y * size + x;
    height[i] = n * 0.25;
    rough[i] = 0.18 + n * 0.08;
    metal[i] = 1;
    return [214 + n * 30, 168 + n * 24, 64 + n * 16];
  });
  return pack(albedo, height, rough, metal, size, 2);
}

export function createBrick(size = 512): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const albedo = rgbCanvas(size, (x, y) => {
    const bw = 48;
    const bh = 22;
    const row = Math.floor(y / bh);
    const ox = row % 2 === 0 ? 0 : bw / 2;
    const lx = (x + ox) % bw;
    const ly = y % bh;
    const mortar = lx < 3 || ly < 3;
    const n = fbm(x / 12, y / 12, 4);
    const i = y * size + x;
    height[i] = mortar ? 0.15 : 0.7 + n * 0.2;
    rough[i] = mortar ? 0.9 : 0.7;
    metal[i] = 0.02;
    if (mortar) return [92, 88, 82];
    return [118 + n * 30, 62 + n * 16, 48 + n * 10];
  });
  return pack(albedo, height, rough, metal, size, 6);
}

export function createFabric(size = 256, r = 18, g = 18, b = 22): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const albedo = rgbCanvas(size, (x, y) => {
    const weave = ((x % 4 < 2 ? 1 : 0) ^ (y % 4 < 2 ? 1 : 0)) * 8;
    const n = fbm(x / 8, y / 8, 3);
    const i = y * size + x;
    height[i] = weave / 20 + n * 0.2;
    rough[i] = 0.55 + n * 0.15;
    metal[i] = 0.08;
    return [r + weave + n * 10, g + weave + n * 10, b + weave + n * 12];
  });
  return pack(albedo, height, rough, metal, size, 3);
}

export function createLeather(size = 256): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const albedo = rgbCanvas(size, (x, y) => {
    const n = fbm(x / 9, y / 9, 5);
    const i = y * size + x;
    height[i] = n;
    rough[i] = 0.28 + n * 0.12;
    metal[i] = 0.18;
    const v = 12 + n * 16;
    return [v, v, v + 2];
  });
  return pack(albedo, height, rough, metal, size, 2);
}

export function createSkin(size = 256, tone: [number, number, number] = [168, 118, 92]): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const albedo = rgbCanvas(size, (x, y) => {
    const n = fbm(x / 14, y / 14, 4);
    const i = y * size + x;
    height[i] = n * 0.3;
    rough[i] = 0.48 + n * 0.1;
    metal[i] = 0.02;
    return [tone[0] + n * 12, tone[1] + n * 10, tone[2] + n * 8];
  });
  return pack(albedo, height, rough, metal, size, 1);
}

export function createLatex(size = 256): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const albedo = rgbCanvas(size, (x, y) => {
    const n = fbm(x / 18, y / 18, 4);
    const sheen = fbm(x / 7, y / 22, 3);
    const i = y * size + x;
    height[i] = n * 0.18 + sheen * 0.08;
    rough[i] = 0.08 + n * 0.06;
    metal[i] = 0.22 + sheen * 0.12;
    const v = 8 + n * 10 + sheen * 8;
    return [v, v, v + 3];
  });
  return pack(albedo, height, rough, metal, size, 2);
}

export function createKnit(size = 256): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const albedo = rgbCanvas(size, (x, y) => {
    const rib = Math.abs(Math.sin(x * 0.85)) * 10;
    const n = fbm(x / 6, y / 6, 3);
    const i = y * size + x;
    height[i] = rib / 18 + n * 0.2;
    rough[i] = 0.72 + n * 0.1;
    metal[i] = 0.04;
    const v = 10 + rib + n * 8;
    return [v, v, v + 2];
  });
  return pack(albedo, height, rough, metal, size, 3);
}

export function createHair(size = 256): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const albedo = rgbCanvas(size, (x, y) => {
    const strand = fbm(x / 3.2, y / 28, 4);
    const n = fbm(x / 10, y / 10, 3);
    const i = y * size + x;
    height[i] = strand;
    rough[i] = 0.38 + n * 0.16;
    metal[i] = 0.12;
    const v = 8 + strand * 18 + n * 6;
    return [v, v * 0.92, v * 0.88];
  });
  return pack(albedo, height, rough, metal, size, 2);
}

export function createTattoo(size = 256): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const { canvas, ctx } = makeCanvas(size);
  ctx.fillStyle = '#b07a58';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#1a120e';
  ctx.fillStyle = '#241812';
  ctx.lineWidth = 3;
  for (let i = 0; i < 18; i++) {
    const x = 18 + (i % 6) * 40;
    const y = 16 + Math.floor(i / 6) * 78;
    ctx.beginPath();
    ctx.arc(x + 12, y + 18, 14 + (i % 3) * 3, 0.2, Math.PI * 1.6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y + 36);
    ctx.quadraticCurveTo(x + 22, y + 8, x + 34, y + 40);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 40; i++) {
    ctx.fillRect(hash(i, 2.2) * size, hash(i, 8.1) * size, 3, 10);
  }
  ctx.globalAlpha = 1;
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < size * size; i++) {
    const dark = img.data[i * 4] < 80;
    height[i] = dark ? 0.35 : 0.55;
    rough[i] = dark ? 0.62 : 0.48;
    metal[i] = 0.03;
  }
  return pack(canvas, height, rough, metal, size, 1);
}

export function createTacticalCloth(size = 256): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const albedo = rgbCanvas(size, (x, y) => {
    const weave = ((x % 3 < 1 ? 1 : 0) ^ (y % 3 < 1 ? 1 : 0)) * 6;
    const n = fbm(x / 10, y / 10, 4);
    const i = y * size + x;
    height[i] = weave / 16 + n * 0.25;
    rough[i] = 0.68 + n * 0.12;
    metal[i] = 0.06;
    const v = 22 + weave + n * 10;
    return [v, v + 1, v + 4];
  });
  return pack(albedo, height, rough, metal, size, 3);
}

export function createCombatLeather(size = 256): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const albedo = rgbCanvas(size, (x, y) => {
    const n = fbm(x / 11, y / 11, 5);
    const scuff = fbm(x / 4, y / 18, 3);
    const i = y * size + x;
    height[i] = n * 0.7 + scuff * 0.3;
    rough[i] = 0.58 + n * 0.16;
    metal[i] = 0.08;
    return [78 + n * 28 + scuff * 10, 52 + n * 16, 30 + n * 10];
  });
  return pack(albedo, height, rough, metal, size, 2);
}

export function createCash(size = 256): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const { canvas, ctx } = makeCanvas(size);
  ctx.fillStyle = '#c9d7b0';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#3f6b3a';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, size - 20, size - 20);
  ctx.fillStyle = '#2f5a32';
  ctx.font = 'bold 42px serif';
  ctx.fillText('100', 86, 140);
  ctx.font = '16px serif';
  ctx.fillText('BANKDRILL RESERVE', 48, 48);
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < size * size; i++) {
    height[i] = img.data[i * 4] / 255;
    rough[i] = 0.62;
    metal[i] = 0.02;
  }
  return pack(canvas, height, rough, metal, size, 1);
}

export function createLimestone(size = 512): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const albedo = rgbCanvas(size, (x, y) => {
    const n = fbm(x / 18, y / 18, 5);
    const block = (Math.floor(x / 64) + Math.floor(y / 28)) % 2 === 0 ? 8 : 0;
    const i = y * size + x;
    height[i] = n * 0.4;
    rough[i] = 0.7 + n * 0.12;
    metal[i] = 0.04;
    const v = 168 + n * 22 + block;
    return [v, v - 6, v - 18];
  });
  return pack(albedo, height, rough, metal, size, 5);
}

export function createGranite(size = 512): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const albedo = rgbCanvas(size, (x, y) => {
    const n = fbm(x / 10, y / 10, 5);
    const speck = hash(x, y);
    const i = y * size + x;
    height[i] = n * 0.5;
    rough[i] = 0.55 + n * 0.15;
    metal[i] = 0.1;
    const v = 70 + n * 30 + speck * 18;
    return [v, v + 2, v + 4];
  });
  return pack(albedo, height, rough, metal, size, 4);
}

export function createWindowAtlas(size = 512): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const { canvas, ctx } = makeCanvas(size);
  const { canvas: emit, ctx: ectx } = makeCanvas(size);
  ctx.fillStyle = '#1a1d24';
  ctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000';
  ectx.fillRect(0, 0, size, size);
  const cols = 8;
  const rows = 12;
  const cw = size / cols;
  const rh = size / rows;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const lit = hash(x + 3.1, y + 7.7) > 0.38;
      const warm = hash(x, y) > 0.5;
      ctx.fillStyle = lit ? (warm ? '#d8c48a' : '#9ec7e8') : '#12151c';
      ctx.fillRect(x * cw + 6, y * rh + 6, cw - 12, rh - 12);
      if (lit) {
        ectx.fillStyle = warm ? '#c9a85a' : '#6aa8d8';
        ectx.fillRect(x * cw + 6, y * rh + 6, cw - 12, rh - 12);
      }
    }
  }
  const img = ctx.getImageData(0, 0, size, size);
  for (let i = 0; i < size * size; i++) {
    height[i] = 0.4;
    rough[i] = 0.18;
    metal[i] = 0.35;
    void img;
  }
  return pack(canvas, height, rough, metal, size, 1, emit);
}

export function createWood(size = 256): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const albedo = rgbCanvas(size, (x, y) => {
    const n = fbm(x / 40, y / 6, 4);
    const i = y * size + x;
    height[i] = n;
    rough[i] = 0.55;
    metal[i] = 0.04;
    return [92 + n * 40, 58 + n * 22, 32 + n * 12];
  });
  return pack(albedo, height, rough, metal, size, 2);
}

export function createWater(size = 512): PBRMaps {
  const height = new Float32Array(size * size);
  const rough = new Float32Array(size * size);
  const metal = new Float32Array(size * size);
  const albedo = rgbCanvas(size, (x, y) => {
    const n = fbm(x / 18, y / 18, 5);
    const i = y * size + x;
    height[i] = n;
    rough[i] = 0.08 + n * 0.06;
    metal[i] = 0.55;
    return [18 + n * 16, 32 + n * 20, 42 + n * 24];
  });
  return pack(albedo, height, rough, metal, size, 10);
}

export function createSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0b0b10';
  ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 10;
  ctx.strokeRect(16, 16, 992, 224);
  ctx.fillStyle = '#f0d36a';
  ctx.font = 'bold 92px Georgia, serif';
  ctx.fillText('BANKDRILL', 70, 130);
  ctx.font = '42px Georgia, serif';
  ctx.fillStyle = '#d4af37';
  ctx.fillText('THE VAULT  ·  ROCHESTER, NY', 74, 196);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

export function createCrownTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);
  ctx.fillStyle = '#f0d36a';
  ctx.beginPath();
  ctx.moveTo(28, 170);
  ctx.lineTo(48, 70);
  ctx.lineTo(88, 130);
  ctx.lineTo(128, 48);
  ctx.lineTo(168, 130);
  ctx.lineTo(208, 70);
  ctx.lineTo(228, 170);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(28, 170, 200, 28);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export class TextureLibrary {
  asphalt: PBRMaps;
  weatheredAsphalt: PBRMaps;
  plaza: PBRMaps;
  marble: PBRMaps;
  concrete: PBRMaps;
  steel: PBRMaps;
  goldSteel: PBRMaps;
  gold: PBRMaps;
  brick: PBRMaps;
  limestone: PBRMaps;
  granite: PBRMaps;
  fabric: PBRMaps;
  leather: PBRMaps;
  skinLight: PBRMaps;
  skinDeep: PBRMaps;
  skinTan: PBRMaps;
  latex: PBRMaps;
  knit: PBRMaps;
  hair: PBRMaps;
  tattoo: PBRMaps;
  tactical: PBRMaps;
  combatLeather: PBRMaps;
  cash: PBRMaps;
  windows: PBRMaps;
  wood: PBRMaps;
  water: PBRMaps;
  sign: THREE.CanvasTexture;
  crown: THREE.CanvasTexture;
  listeners: Array<() => void> = [];

  constructor() {
    this.asphalt = createAsphalt();
    this.weatheredAsphalt = createAsphalt(512, true);
    this.plaza = createLimestone();
    this.marble = createMarble();
    this.concrete = createConcrete();
    this.steel = createSteel();
    this.goldSteel = createSteel(512, true);
    this.gold = createGold();
    this.brick = createBrick();
    this.limestone = createLimestone();
    this.granite = createGranite();
    this.fabric = createFabric();
    this.leather = createLeather();
    this.skinLight = createSkin(256, [196, 150, 122]);
    this.skinDeep = createSkin(256, [92, 62, 48]);
    this.skinTan = createSkin(256, [186, 132, 96]);
    this.latex = createLatex();
    this.knit = createKnit();
    this.hair = createHair();
    this.tattoo = createTattoo();
    this.tactical = createTacticalCloth();
    this.combatLeather = createCombatLeather();
    this.cash = createCash();
    this.windows = createWindowAtlas();
    this.wood = createWood();
    this.water = createWater();
    this.sign = createSignTexture();
    this.crown = createCrownTexture();
    void this.applyCc0Maps();
  }

  onReady(cb: () => void): void {
    this.listeners.push(cb);
  }

  private async applyCc0Maps(): Promise<void> {
    const loader = new THREE.TextureLoader();
    const load = (file: string, srgb: boolean, repeat: number) =>
      new Promise<THREE.Texture>((resolve, reject) => {
        loader.load(
          file.startsWith('./') ? file : `./assets/textures/${file}`,
          (tex) => {
            tex.wrapS = THREE.RepeatWrapping;
            tex.wrapT = THREE.RepeatWrapping;
            tex.repeat.set(repeat, repeat);
            tex.anisotropy = 8;
            tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
            resolve(tex);
          },
          undefined,
          reject,
        );
      });
    const applyMaps = (target: PBRMaps, diff: THREE.Texture, nor: THREE.Texture, rough: THREE.Texture) => {
      target.map = diff as THREE.CanvasTexture;
      target.normalMap = nor as THREE.CanvasTexture;
      target.roughnessMap = rough as THREE.CanvasTexture;
    };
    try {
      const [
        asphaltDiff,
        asphaltNor,
        asphaltRough,
        brickDiff,
        brickNor,
        brickRough,
        concDiff,
        concNor,
        concRough,
        limeDiff,
        limeNor,
        limeRough,
        granDiff,
        granNor,
        granRough,
      ] = await Promise.all([
        load('asphalt_01_diff_1k.jpg', true, 18),
        load('asphalt_01_nor_gl_1k.jpg', false, 18),
        load('asphalt_01_rough_1k.jpg', false, 18),
        load('red_brick_diff_1k.jpg', true, 6),
        load('red_brick_nor_gl_1k.jpg', false, 6),
        load('red_brick_rough_1k.jpg', false, 6),
        load('concrete_pavement_diff_1k.jpg', true, 8),
        load('concrete_pavement_nor_gl_1k.jpg', false, 8),
        load('concrete_pavement_rough_1k.jpg', false, 8),
        load('white_sandstone_bricks_diff_1k.jpg', true, 5),
        load('white_sandstone_bricks_nor_gl_1k.jpg', false, 5),
        load('white_sandstone_bricks_rough_1k.jpg', false, 5),
        load('granite_wall_diff_1k.jpg', true, 4),
        load('granite_wall_nor_gl_1k.jpg', false, 4),
        load('granite_wall_rough_1k.jpg', false, 4),
      ]);
      applyMaps(this.asphalt, asphaltDiff, asphaltNor, asphaltRough);
      applyMaps(this.brick, brickDiff, brickNor, brickRough);
      applyMaps(this.concrete, concDiff, concNor, concRough);
      applyMaps(this.limestone, limeDiff, limeNor, limeRough);
      applyMaps(this.granite, granDiff, granNor, granRough);
    } catch {
      // Keep procedural maps if a CC0 file is unavailable.
    }
    try {
      const pbr = (name: string) => `./assets/textures/pbr/${name}`;
      const [
        roadDiff,
        roadNor,
        roadRough,
        wornDiff,
        wornNor,
        wornRough,
        weatherDiff,
        weatherNor,
        weatherRough,
        plazaDiff,
        plazaNor,
        plazaRough,
        brickDiff,
        brickNor,
        brickRough,
        steelDiff,
        steelNor,
        steelRough,
        wallDiff,
        wallNor,
        wallRough,
        glassDiff,
        glassNor,
        glassRough,
      ] = await Promise.all([
        load(pbr('asphalt_02_diff_1k.jpg'), true, 22),
        load(pbr('asphalt_02_nor_gl_1k.jpg'), false, 22),
        load(pbr('asphalt_02_rough_1k.jpg'), false, 22),
        load(pbr('concrete_floor_worn_001_diff_1k.jpg'), true, 10),
        load(pbr('concrete_floor_worn_001_nor_gl_1k.jpg'), false, 10),
        load(pbr('concrete_floor_worn_001_rough_1k.jpg'), false, 10),
        load(pbr('asphalt_weathered_diff_1k.jpg'), true, 16),
        load(pbr('asphalt_weathered_nor_gl_1k.jpg'), false, 16),
        load(pbr('asphalt_weathered_rough_1k.jpg'), false, 16),
        load(pbr('checkered_pavement_tiles_diff_1k.jpg'), true, 8),
        load(pbr('checkered_pavement_tiles_nor_gl_1k.jpg'), false, 8),
        load(pbr('checkered_pavement_tiles_rough_1k.jpg'), false, 8),
        load(pbr('red_brick_03_diff_1k.jpg'), true, 7),
        load(pbr('red_brick_03_nor_gl_1k.jpg'), false, 7),
        load(pbr('red_brick_03_rough_1k.jpg'), false, 7),
        load(pbr('metal_plate_diff_1k.jpg'), true, 5),
        load(pbr('metal_plate_nor_gl_1k.jpg'), false, 5),
        load(pbr('metal_plate_rough_1k.jpg'), false, 5),
        load(pbr('concrete_wall_003_diff_1k.jpg'), true, 6),
        load(pbr('concrete_wall_003_nor_gl_1k.jpg'), false, 6),
        load(pbr('concrete_wall_003_rough_1k.jpg'), false, 6),
        load(pbr('facade_glass_diff_1k.jpg'), true, 4),
        load(pbr('facade_glass_nor_gl_1k.jpg'), false, 4),
        load(pbr('facade_glass_rough_1k.jpg'), false, 4),
      ]);
      applyMaps(this.asphalt, roadDiff, roadNor, roadRough);
      applyMaps(this.concrete, wornDiff, wornNor, wornRough);
      applyMaps(this.weatheredAsphalt, weatherDiff, weatherNor, weatherRough);
      applyMaps(this.plaza, plazaDiff, plazaNor, plazaRough);
      applyMaps(this.brick, brickDiff, brickNor, brickRough);
      applyMaps(this.steel, steelDiff, steelNor, steelRough);
      applyMaps(this.limestone, wallDiff, wallNor, wallRough);
      applyMaps(this.windows, glassDiff, glassNor, glassRough);
    } catch {
      // Keep earlier CC0 or procedural maps if the Mint PBR pack is unavailable.
    }
    for (const cb of this.listeners) cb();
  }
}
