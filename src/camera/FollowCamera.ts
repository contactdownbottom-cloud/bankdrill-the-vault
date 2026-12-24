import * as THREE from 'three';
import type { AABB } from '../core/types';
import { raycastColliders } from '../world/World';

export class FollowCamera {
  camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = 0.18;
  distance = 3.4;
  shoulder = 0.55;
  ads = false;
  shake = 0;
  recoil = 0;
  private current = new THREE.Vector3();
  private look = new THREE.Vector3();

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(62, aspect, 0.08, 500);
    this.current.set(0, 2, 6);
  }

  swapShoulder(): void {
    this.shoulder *= -1;
  }

  addRecoil(amount: number): void {
    this.recoil += amount;
    this.shake = Math.min(0.18, this.shake + amount * 1.4);
  }

  update(
    dt: number,
    target: THREE.Vector3,
    lookX: number,
    lookY: number,
    aiming: boolean,
    colliders: AABB[],
    height: number,
  ): void {
    this.ads = aiming;
    const sens = aiming ? 0.72 : 1;
    this.yaw -= lookX * 0.045 * sens;
    this.pitch += lookY * 0.04 * sens;
    this.pitch = Math.max(-0.85, Math.min(0.72, this.pitch));
    this.recoil = THREE.MathUtils.damp(this.recoil, 0, 8, dt);
    this.shake = THREE.MathUtils.damp(this.shake, 0, 10, dt);
    this.pitch -= this.recoil;

    const dist = aiming ? 1.85 : this.distance;
    const fov = aiming ? 48 : 62;
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, fov, 10, dt);
    this.camera.updateProjectionMatrix();

    const pivot = new THREE.Vector3(target.x, target.y + height * 0.82, target.z);
    const offset = new THREE.Vector3(
      Math.sin(this.yaw) * dist + Math.cos(this.yaw) * this.shoulder,
      Math.sin(this.pitch) * dist + 0.35,
      Math.cos(this.yaw) * dist - Math.sin(this.yaw) * this.shoulder,
    );
    const desired = pivot.clone().add(offset);
    const dir = desired.clone().sub(pivot).normalize();
    const hit = raycastColliders(pivot, dir, dist + 0.2, colliders);
    if (hit < dist) desired.copy(pivot).addScaledVector(dir, Math.max(0.6, hit - 0.2));

    this.current.lerp(desired, 1 - Math.exp(-12 * dt));
    this.look.lerp(pivot.clone().add(new THREE.Vector3(-Math.sin(this.yaw), -Math.sin(this.pitch) * 0.2, -Math.cos(this.yaw)).multiplyScalar(4)), 1 - Math.exp(-14 * dt));

    const shakeX = (Math.random() - 0.5) * this.shake;
    const shakeY = (Math.random() - 0.5) * this.shake;
    this.camera.position.copy(this.current).add(new THREE.Vector3(shakeX, shakeY, 0));
    this.camera.lookAt(this.look);
  }

  aimDirection(): THREE.Vector3 {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    return dir;
  }
}
