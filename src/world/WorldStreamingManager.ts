import * as THREE from 'three';

export interface StreamChunk {
  id: string;
  group: THREE.Object3D;
  center: THREE.Vector3;
  radius: number;
  interior?: boolean;
  underground?: boolean;
  prop?: boolean;
}

export interface StreamingBudget {
  viewDistance: number;
  shadowDistance: number;
  maxVisibleChunks: number;
  propDistance: number;
}

export interface StreamingStats {
  activeChunks: number;
  totalChunks: number;
  drawCalls: number;
  triangles: number;
}

const DEFAULT_BUDGET: StreamingBudget = {
  viewDistance: 150,
  shadowDistance: 48,
  maxVisibleChunks: 28,
  propDistance: 70,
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

  registerNamed(
    root: THREE.Object3D,
    id: string,
    x: number,
    z: number,
    radius: number,
    interior = false,
    underground = false,
    prop = false,
  ): void {
    const group = root.getObjectByName(id);
    if (!group) return;
    if (this.chunks.some((chunk) => chunk.id === id)) return;
    this.register({
      id,
      group,
      center: new THREE.Vector3(x, 0, z),
      radius,
      interior,
      underground,
      prop,
    });
  }

  applyBudget(partial: Partial<StreamingBudget>): void {
    this.budget = { ...this.budget, ...partial };
  }

  update(focus: THREE.Vector3, renderer?: THREE.WebGLRenderer): void {
    const ranked = this.chunks
      .map((chunk) => ({
        chunk,
        dist: Math.hypot(focus.x - chunk.center.x, focus.z - chunk.center.z) - chunk.radius,
      }))
      .sort((a, b) => a.dist - b.dist);

    let visible = 0;
    const underground = focus.y < -2.2;
    for (const entry of ranked) {
      const { chunk, dist } = entry;
      let keep = false;
      if (chunk.underground) {
        keep = underground;
      } else if (chunk.interior) {
        keep = underground || dist < 36;
      } else if (chunk.prop) {
        keep = dist < this.budget.propDistance;
      } else {
        keep = dist < this.budget.viewDistance && visible < this.budget.maxVisibleChunks;
      }
      chunk.group.visible = keep || (!chunk.underground && !chunk.interior && dist < 28);
      if (chunk.group.visible) visible += 1;
    }
    this.stats.activeChunks = visible;
    this.stats.totalChunks = this.chunks.length;
    if (renderer) {
      this.stats.drawCalls = renderer.info.render.calls;
      this.stats.triangles = renderer.info.render.triangles;
    }
  }
}
