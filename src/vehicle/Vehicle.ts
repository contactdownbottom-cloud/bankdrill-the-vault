import * as THREE from 'three';
import type { AABB } from '../core/types';
import { groundHeight, resolveCollisions } from '../world/World';
import { clampToMap } from '../world/layout';
import type { MaterialLibrary } from '../gfx/Materials';

export class ArmoredVehicle {
  group: THREE.Group;
  position = new THREE.Vector3();
  yaw = 0;
  speed = 0;
  occupied = false;
  headlights: THREE.SpotLight[] = [];
  private mats: MaterialLibrary;

  constructor(mats: MaterialLibrary, spawn: THREE.Vector3) {
    this.mats = mats;
    this.group = new THREE.Group();
    this.position.copy(spawn);
    this.build();
    this.sync();
  }

  private build(): void {
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0x0d0d12,
      metalness: 0.75,
      roughness: 0.24,
      clearcoat: 0.9,
      envMapIntensity: 1.4,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.7, 4.8), bodyMat);
    body.position.y = 0.7;
    body.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.7, 2.2), this.mats.blackGlass);
    cabin.position.set(0, 1.25, -0.2);
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.28, 0.3), this.mats.steel);
    bumper.position.set(0, 0.5, 2.4);
    const gold = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.06, 4.6), this.mats.gold);
    gold.position.y = 1.05;
    this.group.add(body, cabin, bumper, gold);
    const wheelGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.28, 12);
    const positions = [
      [-0.95, 0.38, 1.5],
      [0.95, 0.38, 1.5],
      [-0.95, 0.38, -1.5],
      [0.95, 0.38, -1.5],
    ];
    for (const p of positions) {
      const w = new THREE.Mesh(wheelGeo, this.mats.rubber);
      w.rotation.z = Math.PI / 2;
      w.position.set(p[0], p[1], p[2]);
      this.group.add(w);
    }
    for (const x of [-0.7, 0.7]) {
      const light = new THREE.SpotLight(0xfff1cc, 0, 36, 0.5, 0.4, 1.4);
      light.position.set(x, 0.7, 2.3);
      light.target.position.set(x, 0.2, 10);
      this.group.add(light);
      this.group.add(light.target);
      this.headlights.push(light);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), this.mats.lamp);
      lamp.position.set(x, 0.7, 2.42);
      this.group.add(lamp);
    }
  }

  setHeadlights(on: boolean): void {
    for (const h of this.headlights) h.intensity = on ? 18 : 0;
  }

  update(dt: number, throttle: number, steer: number, brake: boolean, colliders: AABB[]): void {
    const accel = 14;
    const max = 28;
    if (brake) this.speed = THREE.MathUtils.damp(this.speed, 0, 6, dt);
    else this.speed += throttle * accel * dt;
    this.speed *= 1 - 0.6 * dt;
    this.speed = THREE.MathUtils.clamp(this.speed, -10, max);
    this.yaw -= steer * dt * (0.9 + Math.abs(this.speed) * 0.04) * Math.sign(this.speed || 1);
    this.position.x += Math.sin(this.yaw) * this.speed * dt;
    this.position.z += Math.cos(this.yaw) * this.speed * dt;
    clampToMap(this.position, 1.6);
    resolveCollisions(this.position, 1.5, 1.6, colliders);
    this.position.y = groundHeight(this.position.x, this.position.z, this.position.y);
    this.sync();
  }

  sync(): void {
    this.group.position.copy(this.position);
    this.group.rotation.y = this.yaw;
  }
}
