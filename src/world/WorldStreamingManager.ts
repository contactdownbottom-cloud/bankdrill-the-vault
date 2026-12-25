import * as THREE from 'three';

export interface StreamChunk {
  id: string;
  group: THREE.Object3D;
  center: THREE.Vector3;
  radius: number;
  interior?: boolean;
}

export interface StreamingBudget {
  viewDistance: number;
  shadowDistance: number;
  maxVisibleChunks: number;
}

export interface StreamingStats {
  activeChunks: number;
  totalChunks: number;
  drawCalls: number;
  triangles: number;
}

const DEFAULT_BUDGET: StreamingBudget = {
  viewDistance: 168,
  shadowDistance: 72,
  maxVisibleChunks: 18,
};

export class WorldStreamingManager {
  chunks: StreamChunk[] = [];
  budget: StreamingBudget;
  stats: StreamingStats = { activeChunks: 0, totalChunks: 0, drawCalls: 0, triangles: 0 };

  constructor(budget: Partial<StreamingBudget> = {}) {
    this.budget = { ...DEFAULT_BUDGET, ...budget };
  }

  register(chunk: StreamChunk): void {
    this.chunks.push(chunk);
    this.stats.totalChunks = this.chunks.length;
  }

  registerNamed(root: THREE.Object3D, id: string, x: number, z: number, radius: number, interior = false): void {
    const group = root.getObjectByName(id);
    if (!group) return;
    if (this.chunks.some((chunk) => chunk.id === id)) return;
    this.register({
      id,
      group,
      center: new THREE.Vector3(x, 0, z),
      radius,
      interior,
    });
  }

  update(focus: THREE.Vector3, renderer?: THREE.WebGLRenderer): void {
    const ranked = this.chunks
      .map((chunk) => ({
        chunk,
        dist: Math.hypot(focus.x - chunk.center.x, focus.z - chunk.center.z) - chunk.radius,
      }))
      .sort((a, b) => a.dist - b.dist);

    let visible = 0;
    for (const entry of ranked) {
      const { chunk, dist } = entry;
      const keep =
        chunk.interior
          ? dist < this.budget.viewDistance * 0.55 || Math.abs(focus.y) > 3
          : dist < this.budget.viewDistance && visible < this.budget.maxVisibleChunks;
      chunk.group.visible = keep || dist < 28;
      if (chunk.group.visible) visible += 1;
      chunk.group.traverse((obj) => {
        if (obj instanceof THREE.PointLight) {
          obj.visible = chunk.group.visible && dist < this.budget.shadowDistance + 28;
        }
      });
    }
    this.stats.activeChunks = visible;
    this.stats.totalChunks = this.chunks.length;
    if (renderer) {
      this.stats.drawCalls = renderer.info.render.calls;
      this.stats.triangles = renderer.info.render.triangles;
    }
  }
}
