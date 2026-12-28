import * as THREE from 'three';
import type { AABB } from '../core/types';
import { resolveCollisions } from '../world/World';

type RapierModule = typeof import('@dimforge/rapier3d-compat').default;

interface CapsuleBody {
  collider: InstanceType<RapierModule['Collider']>;
  radius: number;
  height: number;
}

export class PhysicsWorld {
  ready = false;
  backend: 'rapier' | 'aabb' = 'aabb';
  colliderCount = 0;
  private rapier: RapierModule | null = null;
  private world: InstanceType<RapierModule['World']> | null = null;
  private controller: InstanceType<RapierModule['KinematicCharacterController']> | null = null;
  private capsules = new Map<string, CapsuleBody>();

  async init(colliders: AABB[]): Promise<void> {
    try {
      const RAPIER = (await import('@dimforge/rapier3d-compat')).default;
      await RAPIER.init();
      this.rapier = RAPIER;
      this.world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
      for (const box of colliders) {
        const hx = (box.maxX - box.minX) * 0.5;
        const hy = (box.maxY - box.minY) * 0.5;
        const hz = (box.maxZ - box.minZ) * 0.5;
        if (hx < 0.02 || hy < 0.02 || hz < 0.02) continue;
        const desc = RAPIER.ColliderDesc.cuboid(hx, hy, hz).setTranslation(
          (box.minX + box.maxX) * 0.5,
          (box.minY + box.maxY) * 0.5,
          (box.minZ + box.maxZ) * 0.5,
        );
        this.world.createCollider(desc);
        this.colliderCount += 1;
      }
      this.controller = this.world.createCharacterController(0.02);
      this.controller.setSlideEnabled(true);
      this.controller.enableAutostep(0.32, 0.18, false);
      this.controller.setMaxSlopeClimbAngle((48 * Math.PI) / 180);
      this.controller.disableSnapToGround();
      this.world.step();
      this.ready = true;
      this.backend = 'rapier';
    } catch (error) {
      console.warn('BANKDRILL Rapier init failed; using AABB fallback', error);
      this.ready = false;
      this.backend = 'aabb';
    }
  }

  step(): void {
    this.world?.step();
  }

  applyMotion(
    id: string,
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    dt: number,
    radius: number,
    height: number,
    colliders: AABB[],
  ): void {
    if (!this.ready || !this.world || !this.controller) {
      pos.addScaledVector(vel, dt);
      resolveCollisions(pos, radius, height, colliders);
      return;
    }
    const body = this.ensureCapsule(id, radius, height);
    this.placeCapsule(body, pos);
    this.controller.computeColliderMovement(body.collider, {
      x: vel.x * dt,
      y: vel.y * dt,
      z: vel.z * dt,
    });
    const moved = this.controller.computedMovement();
    pos.x += moved.x;
    pos.y += moved.y;
    pos.z += moved.z;
    this.placeCapsule(body, pos);
  }

  resolveOverlap(id: string, pos: THREE.Vector3, radius: number, height: number, colliders: AABB[]): void {
    if (!this.ready || !this.controller) {
      resolveCollisions(pos, radius, height, colliders);
      return;
    }
    const body = this.ensureCapsule(id, radius, height);
    this.placeCapsule(body, pos);
    this.controller.computeColliderMovement(body.collider, { x: 0, y: 0, z: 0 });
    const moved = this.controller.computedMovement();
    pos.x += moved.x;
    pos.y += moved.y;
    pos.z += moved.z;
    this.placeCapsule(body, pos);
  }

  place(id: string, pos: THREE.Vector3, radius: number, height: number): void {
    if (!this.ready) return;
    const body = this.ensureCapsule(id, radius, height);
    this.placeCapsule(body, pos);
  }

  private ensureCapsule(id: string, radius: number, height: number): CapsuleBody {
    const existing = this.capsules.get(id);
    const fittedRadius = Math.min(radius, Math.max(0.12, height * 0.42));
    if (existing && Math.abs(existing.radius - fittedRadius) < 1e-4 && Math.abs(existing.height - height) < 1e-4) {
      return existing;
    }
    if (existing && this.world) {
      this.world.removeCollider(existing.collider, true);
      this.capsules.delete(id);
    }
    if (!this.world || !this.rapier) {
      throw new Error('Rapier world is not ready');
    }
    const halfHeight = Math.max(0.05, height * 0.5 - fittedRadius);
    const collider = this.world.createCollider(this.rapier.ColliderDesc.capsule(halfHeight, fittedRadius));
    const body = { collider, radius: fittedRadius, height };
    this.capsules.set(id, body);
    return body;
  }

  private placeCapsule(body: CapsuleBody, pos: THREE.Vector3): void {
    const halfHeight = Math.max(0.05, body.height * 0.5 - body.radius);
    body.collider.setTranslation({
      x: pos.x,
      y: pos.y + body.radius + halfHeight,
      z: pos.z,
    });
  }
}
