import * as THREE from 'three';
import type { MaterialLibrary } from '../../gfx/Materials';

export const GETAWAY_SPAWN = new THREE.Vector3(-9.5, 0, -14);

export class EscapeVehicle {
  group: THREE.Group;
  position = new THREE.Vector3();
  yaw = Math.PI;
  fleeing = false;
  escaped = false;
  private mats: MaterialLibrary;
  private scene: THREE.Scene;

  constructor(scene: THREE.Scene, mats: MaterialLibrary) {
    this.scene = scene;
    this.mats = mats;
    this.group = new THREE.Group();
    this.group.name = 'mission01-getaway';
    this.build();
    this.scene.add(this.group);
    this.reset();
  }

  reset(): void {
    this.position.copy(GETAWAY_SPAWN);
    this.yaw = Math.PI * 0.15;
    this.fleeing = false;
    this.escaped = false;
    this.group.visible = true;
    this.sync();
  }

  startGetaway(): void {
    this.fleeing = true;
  }

  update(dt: number): void {
    if (!this.fleeing) return;
    this.yaw = Math.PI;
    this.position.z += 16 * dt;
    this.position.x -= 2.2 * dt;
    if (this.position.z > 40) this.escaped = true;
    this.sync();
  }

  near(pos: THREE.Vector3, radius = 4.2): boolean {
    return pos.distanceTo(this.position) < radius;
  }

  dispose(): void {
    this.scene.remove(this.group);
  }

  private build(): void {
    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: 0x1a1010,
      metalness: 0.55,
      roughness: 0.38,
      clearcoat: 0.4,
    });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.15, 5.1), bodyMat);
    body.position.y = 0.85;
    body.castShadow = true;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.7, 2.1), this.mats.blackGlass);
    cabin.position.set(0, 1.55, 0.7);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.08, 5.0), this.mats.gold);
    stripe.position.y = 1.15;
    this.group.add(body, cabin, stripe);
    const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 10);
    for (const p of [
      [-0.95, 0.36, 1.55],
      [0.95, 0.36, 1.55],
      [-0.95, 0.36, -1.55],
      [0.95, 0.36, -1.55],
    ]) {
      const w = new THREE.Mesh(wheelGeo, this.mats.rubber);
      w.rotation.z = Math.PI / 2;
      w.position.set(p[0], p[1], p[2]);
      this.group.add(w);
    }
  }

  private sync(): void {
    this.group.position.copy(this.position);
    this.group.rotation.y = this.yaw;
  }
}
