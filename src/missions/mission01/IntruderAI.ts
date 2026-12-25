import * as THREE from 'three';
import { animateHumanoid, attachWeapon, createHumanoid, createWeaponMesh } from '../../characters/Humanoid';
import type { MaterialLibrary } from '../../gfx/Materials';
import type { AABB } from '../../core/types';
import { groundHeight, resolveCollisions } from '../../world/World';
import { GETAWAY_SPAWN } from './EscapeVehicle';
import { INTRUDER_DEFS, type IntruderActor, type IntruderId } from './types';

const HOMES: Record<IntruderId, THREE.Vector3> = {
  scout: new THREE.Vector3(-2.2, 0, -38),
  breacher: new THREE.Vector3(-11.2, -10, -39.5),
  hacker: new THREE.Vector3(1.4, -10, -58),
  enforcer: new THREE.Vector3(3.6, 0, -42),
};

const PLANNING: Record<IntruderId, THREE.Vector3> = {
  scout: new THREE.Vector3(-3.4, 0, -18.5),
  breacher: new THREE.Vector3(-1.6, 0, -19.4),
  hacker: new THREE.Vector3(0.4, 0, -18.2),
  enforcer: new THREE.Vector3(2.2, 0, -19.1),
};

export class IntruderAI {
  intruders: IntruderActor[] = [];
  private scene: THREE.Scene;
  private mats: MaterialLibrary;
  private colliders: AABB[];

  constructor(scene: THREE.Scene, mats: MaterialLibrary, colliders: AABB[]) {
    this.scene = scene;
    this.mats = mats;
    this.colliders = colliders;
  }

  spawnPlanning(): void {
    this.clear();
    for (const def of INTRUDER_DEFS) {
      const rig = createHumanoid(def.id, this.mats);
      this.scene.add(rig.root);
      const weapon = def.id === 'breacher' ? 'shotgun' : def.id === 'enforcer' ? 'marksman' : def.id === 'hacker' ? 'smg' : 'pistol';
      attachWeapon(rig, createWeaponMesh(weapon, this.mats));
      const pos = PLANNING[def.id].clone();
      const actor: IntruderActor = {
        id: def.id,
        name: def.name,
        role: def.role,
        accent: def.accent,
        rig,
        pos,
        yaw: Math.PI,
        health: def.health,
        maxHealth: def.health,
        fireCd: 0.8,
        status: 'planning',
        carryingTreasure: true,
        treasureId: `carry-${def.id}`,
        alive: true,
        cover: pos.clone(),
        home: HOMES[def.id].clone(),
      };
      this.sync(actor, 'idle');
      this.intruders.push(actor);
    }
  }

  deployForGameplay(): void {
    for (const actor of this.intruders) {
      actor.pos.copy(actor.home);
      actor.status = actor.id === 'hacker' || actor.id === 'breacher' ? 'looting' : 'combat';
      actor.yaw = 0;
      this.sync(actor, 'idle');
    }
  }

  get stoppedCount(): number {
    return this.intruders.filter((i) => !i.alive).length;
  }

  get allStopped(): boolean {
    return this.intruders.length === 4 && this.intruders.every((i) => !i.alive);
  }

  alive(): IntruderActor[] {
    return this.intruders.filter((i) => i.alive);
  }

  byId(id: IntruderId): IntruderActor | undefined {
    return this.intruders.find((i) => i.id === id);
  }

  damage(actor: IntruderActor, amount: number): boolean {
    if (!actor.alive) return false;
    actor.health -= amount;
    if (actor.health <= 0) {
      actor.health = 0;
      actor.alive = false;
      actor.status = 'stopped';
      actor.carryingTreasure = false;
      actor.rig.root.visible = false;
      return true;
    }
    return false;
  }

  update(
    dt: number,
    targets: { pos: THREE.Vector3 }[],
    timer: number,
    flee: boolean,
    fire: (from: IntruderActor, target: THREE.Vector3) => void,
  ): void {
    for (const actor of this.intruders) {
      if (!actor.alive) continue;
      const fleeing = flee || timer < 75;
      if (fleeing) actor.status = 'fleeing';
      let dest = actor.home;
      if (fleeing) dest = GETAWAY_SPAWN;
      else if (targets.length) {
        let nearest = targets[0];
        let best = nearest.pos.distanceTo(actor.pos);
        for (const t of targets) {
          const d = t.pos.distanceTo(actor.pos);
          if (d < best) {
            best = d;
            nearest = t;
          }
        }
        if (best < 26) {
          actor.status = 'combat';
          dest = best < 9 ? actor.pos : nearest.pos;
          actor.fireCd -= dt;
          if (actor.fireCd <= 0 && best < 28) {
            actor.fireCd = actor.id === 'enforcer' ? 0.45 : actor.id === 'hacker' ? 0.9 : 0.7;
            fire(actor, nearest.pos);
          }
        } else {
          dest = actor.home;
        }
      }

      const dir = dest.clone().sub(actor.pos);
      dir.y = 0;
      if (dir.length() > 1.4) {
        dir.normalize();
        const spd = fleeing ? 4.6 : actor.id === 'enforcer' ? 2.7 : 3.4;
        actor.pos.addScaledVector(dir, spd * dt);
        actor.yaw = Math.atan2(dir.x, dir.z);
      }
      actor.pos.y = groundHeight(actor.pos.x, actor.pos.z, actor.pos.y);
      resolveCollisions(actor.pos, 0.4, 1.75, this.colliders);
      this.sync(actor, actor.status === 'combat' ? 'aim' : 'walk');
    }
  }

  updateCinematic(dt: number, step: number): void {
    for (const actor of this.intruders) {
      if (step <= 2) {
        actor.status = 'planning';
        this.sync(actor, 'idle');
        continue;
      }
      const dest =
        step === 3
          ? actor.home
          : actor.status === 'fleeing'
            ? GETAWAY_SPAWN
            : actor.home;
      const dir = dest.clone().sub(actor.pos);
      dir.y = 0;
      if (dir.length() > 0.8) {
        dir.normalize();
        actor.pos.addScaledVector(dir, 3.8 * dt);
        actor.yaw = Math.atan2(dir.x, dir.z);
        actor.status = 'breaching';
      }
      actor.pos.y = groundHeight(actor.pos.x, actor.pos.z, actor.pos.y);
      this.sync(actor, dir.length() > 0.8 ? 'walk' : 'aim');
    }
  }

  forceStopAll(): void {
    for (const actor of this.intruders) {
      if (!actor.alive) continue;
      actor.health = 0;
      actor.alive = false;
      actor.status = 'stopped';
      actor.carryingTreasure = false;
      actor.rig.root.visible = false;
    }
  }

  clear(): void {
    for (const actor of this.intruders) this.scene.remove(actor.rig.root);
    this.intruders = [];
  }

  private sync(actor: IntruderActor, anim: 'idle' | 'walk' | 'aim'): void {
    actor.rig.root.visible = actor.alive;
    actor.rig.root.position.copy(actor.pos);
    actor.rig.root.rotation.y = actor.yaw;
    animateHumanoid(actor.rig, anim, performance.now() / 1000, anim === 'walk' ? 3.2 : 0, 0);
  }
}
