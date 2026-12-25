import * as THREE from 'three';
import type { AABB } from '../core/types';
import { groundHeight } from '../world/World';
import { clampToMap } from '../world/layout';
import type { MaterialLibrary } from '../gfx/Materials';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import { snapToGround } from '../assets/fitModel';

export class ArmoredVehicle {
  group: THREE.Group;
  position = new THREE.Vector3();
  yaw = 0;
  speed = 0;
  occupied = false;
  headlights: THREE.SpotLight[] = [];
  authoredBody: THREE.Group | null = null;
  private mats: MaterialLibrary;

  constructor(mats: MaterialLibrary, spawn: THREE.Vector3) {
    this.mats = mats;
    this.group = new THREE.Group();
    this.group.userData.kind = 'vehicle';
    this.position.copy(spawn);
    this.build();
    this.sync();
  }

  private addPart(geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0): THREE.Mesh {
    const part = new THREE.Mesh(geo, mat);
    part.position.set(x, y, z);
    part.rotation.set(rx, ry, rz);
    part.castShadow = true;
    part.receiveShadow = true;
    part.userData.procedural = true;
    this.group.add(part);
    return part;
  }

  applyAuthoredBody(body: THREE.Group): void {
    if (this.authoredBody) this.group.remove(this.authoredBody);
    this.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.userData.procedural) obj.visible = false;
    });
    body.name = 'authored-armored-suv';
    body.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    this.authoredBody = body;
    this.group.add(body);
    this.group.updateMatrixWorld(true);
    snapToGround(body, this.group.position.y);
    body.position.y -= this.group.position.y;
  }

  private build(): void {
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0x0d0d12,
      metalness: 0.78,
      roughness: 0.22,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.55,
    });
    const trim = this.mats.steel;
    const gold = this.mats.gold;
    const glass = this.mats.blackGlass;
    const rubber = this.mats.rubber;

    this.addPart(new THREE.BoxGeometry(2.02, 0.42, 4.55), bodyMat, 0, 0.62, 0);
    this.addPart(new THREE.BoxGeometry(1.92, 0.28, 1.55), bodyMat, 0, 0.92, 1.48);
    this.addPart(new THREE.BoxGeometry(1.88, 0.78, 2.05), bodyMat, 0, 1.22, -0.28);
    this.addPart(new THREE.BoxGeometry(1.78, 0.08, 1.92), bodyMat, 0, 1.64, -0.28);
    this.addPart(new THREE.BoxGeometry(1.7, 0.52, 0.08), glass, 0, 1.28, 0.72);
    this.addPart(new THREE.BoxGeometry(1.7, 0.46, 0.08), glass, 0, 1.28, -1.28);
    this.addPart(new THREE.BoxGeometry(0.08, 0.5, 1.7), glass, -0.92, 1.28, -0.28);
    this.addPart(new THREE.BoxGeometry(0.08, 0.5, 1.7), glass, 0.92, 1.28, -0.28);
    this.addPart(new THREE.BoxGeometry(2.16, 0.22, 0.28), trim, 0, 0.42, 2.38);
    this.addPart(new THREE.BoxGeometry(2.12, 0.2, 0.24), trim, 0, 0.44, -2.32);
    this.addPart(new THREE.BoxGeometry(2.08, 0.05, 4.35), gold, 0, 1.05, 0);
    this.addPart(new THREE.BoxGeometry(0.18, 0.12, 0.28), trim, -1.08, 1.18, 0.62);
    this.addPart(new THREE.BoxGeometry(0.18, 0.12, 0.28), trim, 1.08, 1.18, 0.62);
    this.addPart(new THREE.BoxGeometry(0.42, 0.08, 0.22), gold, 0, 0.98, 2.18);
    this.addPart(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 12), trim, -0.72, 0.28, -2.28, Math.PI / 2);
    this.addPart(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 12), trim, 0.72, 0.28, -2.28, Math.PI / 2);

    const tireGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.3, 24);
    const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.32, 16);
    const hubGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.34, 12);
    const positions: Array<[number, number, number]> = [
      [-0.98, 0.4, 1.48],
      [0.98, 0.4, 1.48],
      [-0.98, 0.4, -1.48],
      [0.98, 0.4, -1.48],
    ];
    for (const p of positions) {
      this.addPart(tireGeo, rubber, p[0], p[1], p[2], 0, 0, Math.PI / 2);
      this.addPart(rimGeo, trim, p[0], p[1], p[2], 0, 0, Math.PI / 2);
      this.addPart(hubGeo, gold, p[0], p[1], p[2], 0, 0, Math.PI / 2);
      this.addPart(new THREE.TorusGeometry(0.42, 0.05, 8, 20), bodyMat, p[0] > 0 ? 0.92 : -0.92, 0.58, p[2], 0, Math.PI / 2, 0);
    }

    for (const x of [-0.68, 0.68]) {
      const light = new THREE.SpotLight(0xfff1cc, 0, 36, 0.5, 0.4, 1.4);
      light.position.set(x, 0.72, 2.28);
      light.target.position.set(x, 0.2, 10);
      this.group.add(light);
      this.group.add(light.target);
      this.headlights.push(light);
      this.addPart(new THREE.SphereGeometry(0.11, 16, 12), this.mats.lamp, x, 0.72, 2.36);
      this.addPart(new THREE.BoxGeometry(0.28, 0.1, 0.06), this.mats.lamp, x, 0.7, -2.38);
    }
  }

  setHeadlights(on: boolean): void {
    for (const h of this.headlights) h.intensity = on ? 18 : 0;
  }

  update(dt: number, throttle: number, steer: number, brake: boolean, colliders: AABB[], physics: PhysicsWorld): void {
    const accel = 14;
    const max = 28;
    if (brake) this.speed = THREE.MathUtils.damp(this.speed, 0, 6, dt);
    else this.speed += throttle * accel * dt;
    this.speed *= 1 - 0.6 * dt;
    this.speed = THREE.MathUtils.clamp(this.speed, -10, max);
    this.yaw -= steer * dt * (0.9 + Math.abs(this.speed) * 0.04) * Math.sign(this.speed || 1);
    const vel = new THREE.Vector3(Math.sin(this.yaw) * this.speed, 0, Math.cos(this.yaw) * this.speed);
    physics.applyMotion('vehicle', this.position, vel, dt, 1.35, 1.6, colliders);
    clampToMap(this.position, 1.6);
    this.position.y = groundHeight(this.position.x, this.position.z, this.position.y);
    physics.place('vehicle', this.position, 1.35, 1.6);
    this.sync();
  }

  sync(): void {
    this.group.position.copy(this.position);
    this.group.rotation.y = this.yaw;
  }
}
