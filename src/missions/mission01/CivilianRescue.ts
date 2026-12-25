import * as THREE from 'three';
import { civilianKindFor } from '../../characters/assets';
import { animateHumanoid, createHumanoid } from '../../characters/Humanoid';
import type { MaterialLibrary } from '../../gfx/Materials';
import { groundHeight, resolveCollisions } from '../../world/World';
import type { AABB } from '../../core/types';
import type { CivilianActor } from './types';

const CIVILIANS: { id: string; name: string; x: number; y: number; z: number }[] = [
  { id: 'civ-a', name: 'Teller Ruiz', x: -6.2, y: 0, z: -36.5 },
  { id: 'civ-b', name: 'Analyst Cho', x: 5.4, y: 0, z: -41.2 },
  { id: 'civ-c', name: 'Clerk Bennett', x: -2.4, y: 0, z: -46.4 },
  { id: 'civ-d', name: 'Guard Desk Hale', x: 3.1, y: 0, z: -34.8 },
];

export const EVAC_ZONE = new THREE.Vector3(0, 0, -16);

export class CivilianRescue {
  civilians: CivilianActor[] = [];
  rescued = 0;
  evacuated = 0;
  readonly total = 4;
  private scene: THREE.Scene;
  private mats: MaterialLibrary;
  private colliders: AABB[];

  constructor(scene: THREE.Scene, mats: MaterialLibrary, colliders: AABB[]) {
    this.scene = scene;
    this.mats = mats;
    this.colliders = colliders;
  }

  reset(): void {
    this.clear();
    this.rescued = 0;
    this.evacuated = 0;
    for (const def of CIVILIANS) {
      const rig = createHumanoid(civilianKindFor(def.id), this.mats);
      this.scene.add(rig.root);
      const pos = new THREE.Vector3(def.x, def.y, def.z);
      rig.root.position.copy(pos);
      this.civilians.push({
        id: def.id,
        name: def.name,
        rig,
        pos,
        rescued: false,
        evacuated: false,
        following: false,
      });
    }
  }

  nearest(from: THREE.Vector3, radius: number): CivilianActor | null {
    let best: CivilianActor | null = null;
    let bestD = radius;
    for (const civ of this.civilians) {
      if (civ.evacuated) continue;
      const d = Math.hypot(from.x - civ.pos.x, from.z - civ.pos.z) + Math.abs(from.y - civ.pos.y) * 0.5;
      if (d < bestD) {
        best = civ;
        bestD = d;
      }
    }
    return best;
  }

  interact(civ: CivilianActor): 'rescued' | 'already' {
    if (civ.evacuated) return 'already';
    if (!civ.rescued) {
      civ.rescued = true;
      civ.following = true;
      this.rescued += 1;
      return 'rescued';
    }
    civ.following = true;
    return 'already';
  }

  update(dt: number, escort: THREE.Vector3 | null): number {
    let newlyEvacuated = 0;
    for (const civ of this.civilians) {
      if (civ.evacuated) {
        civ.rig.root.visible = false;
        continue;
      }
      if (civ.following && escort) {
        const to = escort.clone().sub(civ.pos);
        to.y = 0;
        if (to.length() > 1.6) {
          to.normalize();
          civ.pos.addScaledVector(to, 3.6 * dt);
        }
      }
      civ.pos.y = groundHeight(civ.pos.x, civ.pos.z, civ.pos.y);
      resolveCollisions(civ.pos, 0.34, 1.7, this.colliders);
      if (civ.rescued && civ.pos.distanceTo(EVAC_ZONE) < 5.2 && Math.abs(civ.pos.y) < 2) {
        civ.evacuated = true;
        civ.following = false;
        this.evacuated += 1;
        newlyEvacuated += 1;
      }
      this.sync(civ, civ.following ? 'walk' : 'idle');
    }
    return newlyEvacuated;
  }

  get allSaved(): boolean {
    return this.evacuated >= this.total;
  }

  clear(): void {
    for (const civ of this.civilians) this.scene.remove(civ.rig.root);
    this.civilians = [];
  }

  private sync(civ: CivilianActor, anim: 'idle' | 'walk'): void {
    civ.rig.root.position.copy(civ.pos);
    animateHumanoid(civ.rig, anim, performance.now() / 1000, anim === 'walk' ? 3 : 0, 0);
  }
}
