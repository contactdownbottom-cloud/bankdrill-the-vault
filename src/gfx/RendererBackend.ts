import * as THREE from 'three';

export interface RendererBackendInfo {
  backend: 'webgl2' | 'webgl';
  webgpuAvailable: boolean;
  webgpuCompatibility: boolean;
  reason: string;
}

export function createGameRenderer(canvas: HTMLCanvasElement): {
  renderer: THREE.WebGLRenderer;
  info: RendererBackendInfo;
} {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false,
  });
  const gl = renderer.getContext();
  const webgl2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  return {
    renderer,
    info: {
      backend: webgl2 ? 'webgl2' : 'webgl',
      webgpuAvailable: false,
      webgpuCompatibility: false,
      reason: 'Gameplay currently uses the WebGL path because bloom, SMAA, and the existing post stack are WebGL-only.',
    },
  };
}

export async function probeWebGPU(info: RendererBackendInfo): Promise<RendererBackendInfo> {
  try {
    const present = Boolean(navigator.gpu);
    return {
      ...info,
      webgpuAvailable: present,
      webgpuCompatibility: present,
      reason: present
        ? 'WebGPU API is present. The playable renderer stays on WebGL 2 until the post stack is ported.'
        : 'WebGPU is not available in this browser. Rendering stays on WebGL.',
    };
  } catch (error) {
    return {
      ...info,
      webgpuAvailable: false,
      webgpuCompatibility: false,
      reason: error instanceof Error ? error.message : 'WebGPU probe failed',
    };
  }
}
