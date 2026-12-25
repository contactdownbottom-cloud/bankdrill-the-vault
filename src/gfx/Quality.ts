export type QualityPreset = 'performance' | 'balanced' | 'high';

export interface QualitySettings {
  preset: QualityPreset;
  pixelRatio: number;
  shadows: boolean;
  shadowMapSize: number;
  bloom: boolean;
  shadowExtent: number;
  maxPointLights: number;
  propDistance: number;
  buildingDistance: number;
}

export function normalizePreset(raw: string | undefined | null): QualityPreset {
  if (raw === 'performance' || raw === 'medium') return 'performance';
  if (raw === 'high' || raw === 'ultra') return 'high';
  return 'balanced';
}

export function qualitySettings(preset: QualityPreset, dpr = 1, adaptiveScale = 1): QualitySettings {
  const scale = Math.min(1, Math.max(0.7, adaptiveScale));
  if (preset === 'performance') {
    return {
      preset,
      pixelRatio: 1,
      shadows: true,
      shadowMapSize: 512,
      bloom: false,
      shadowExtent: 38,
      maxPointLights: 4,
      propDistance: 62,
      buildingDistance: 120,
    };
  }
  if (preset === 'high') {
    return {
      preset,
      pixelRatio: Math.min(dpr || 1, 1.75) * scale,
      shadows: true,
      shadowMapSize: 2048,
      bloom: true,
      shadowExtent: 45,
      maxPointLights: 6,
      propDistance: 78,
      buildingDistance: 155,
    };
  }
  return {
    preset: 'balanced',
    pixelRatio: Math.min(dpr || 1, 1.25) * scale,
    shadows: true,
      shadowMapSize: 1024,
      bloom: false,
      shadowExtent: 40,
    maxPointLights: 5,
    propDistance: 70,
    buildingDistance: 140,
  };
}
