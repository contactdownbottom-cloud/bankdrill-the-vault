import * as THREE from 'three';
import type { PlayerInput } from '../core/Input';
import type { MissionDef } from '../core/types';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import type { ArmoredVehicle } from '../vehicle/Vehicle';
import { groundHeight } from '../world/World';
import type { AABB } from '../core/types';
import { PATROL_POINT } from '../world/layout';
import type { BankdrillCameraSystem } from './BankdrillCameraSystem';
import type { Actor } from './actors';

export interface VehicleHost {
  vehicle: ArmoredVehicle;
  physics: PhysicsWorld;
  cameras: BankdrillCameraSystem[];
  world: { colliders: AABB[] };
  audio: { engine: (amount: number) => void };
  mission: MissionDef | null;
  patrolDone: boolean;
}

export function toggleVehicle(host: VehicleHost, actor: Actor): void {
  if (actor.inVehicle) {
    actor.inVehicle = false;
    host.vehicle.occupied = false;
    const exitX = host.vehicle.position.x + 2.2;
    const exitZ = host.vehicle.position.z;
    actor.pos.set(exitX, groundHeight(exitX, exitZ, host.vehicle.position.y), exitZ);
    host.physics.place(`player-${actor.index}`, actor.pos, 0.38, 1.75);
    actor.rig.root.visible = true;
    host.cameras[actor.index]?.beginBlendFrom(host.cameras[actor.index].camera, 0.55);
    return;
  }
  if (actor.pos.distanceTo(host.vehicle.position) < 3.4 && !host.vehicle.occupied) {
    actor.inVehicle = true;
    host.vehicle.occupied = true;
    host.cameras[actor.index]?.beginBlendFrom(host.cameras[actor.index].camera, 0.55);
  }
}

export function updateVehicle(host: VehicleHost, input: PlayerInput, dt: number): void {
  if (!host.vehicle.occupied) return;
  const throttle = -input.moveY;
  const steer = input.moveX;
  const prevSpeed = host.vehicle.speed;
  host.vehicle.update(dt, throttle, steer, input.crouch, host.world.colliders, host.physics);
  if (Math.abs(prevSpeed) - Math.abs(host.vehicle.speed) > 4.5) {
    for (const cam of host.cameras) cam.addTrauma(0.35);
  }
  host.audio.engine(Math.abs(host.vehicle.speed) / 20);
  if (host.mission?.vehiclePatrol && host.vehicle.position.distanceTo(new THREE.Vector3(PATROL_POINT.x, PATROL_POINT.y, PATROL_POINT.z)) < 12) {
    host.patrolDone = true;
  }
}
