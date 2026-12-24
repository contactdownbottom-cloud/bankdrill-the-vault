import * as THREE from 'three';

interface Pooled {
  mesh: THREE.Object3D;
  life: number;
  vel?: THREE.Vector3;
}

export class EffectsPool {
  scene: THREE.Scene;
  tracers: Pooled[] = [];
  flashes: Pooled[] = [];
  sparks: Pooled[] = [];
  decals: Pooled[] = [];
  private tracerIdx = 0;
  private flashIdx = 0;
  private sparkIdx = 0;
  private decalIdx = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    const tracerMat = new THREE.MeshBasicMaterial({ color: 0xffe08a });
    const flashMat = new THREE.MeshBasicMaterial({ color: 0xfff1c2, transparent: true, opacity: 0.9 });
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffc266 });
    const decalMat = new THREE.MeshBasicMaterial({ color: 0x1a120c, transparent: true, opacity: 0.7, depthWrite: false });
    for (let i = 0; i < 48; i++) {
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1, 5), tracerMat);
      mesh.visible = false;
      scene.add(mesh);
      this.tracers.push({ mesh, life: 0 });
    }
    for (let i = 0; i < 16; i++) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), flashMat);
      mesh.visible = false;
      scene.add(mesh);
      this.flashes.push({ mesh, life: 0 });
    }
    for (let i = 0; i < 64; i++) {
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 6), sparkMat);
      mesh.visible = false;
      scene.add(mesh);
      this.sparks.push({ mesh, life: 0, vel: new THREE.Vector3() });
    }
    for (let i = 0; i < 40; i++) {
      const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.12, 10), decalMat);
      mesh.visible = false;
      scene.add(mesh);
      this.decals.push({ mesh, life: 0 });
    }
  }

  tracer(from: THREE.Vector3, to: THREE.Vector3): void {
    const p = this.tracers[this.tracerIdx++ % this.tracers.length];
    const dir = to.clone().sub(from);
    const len = dir.length();
    p.mesh.visible = true;
    p.mesh.position.copy(from).add(to).multiplyScalar(0.5);
    p.mesh.scale.set(1, len, 1);
    p.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    p.life = 0.06;
  }

  muzzle(pos: THREE.Vector3): void {
    const p = this.flashes[this.flashIdx++ % this.flashes.length];
    p.mesh.visible = true;
    p.mesh.position.copy(pos);
    p.life = 0.05;
  }

  impact(pos: THREE.Vector3, normal: THREE.Vector3): void {
    for (let i = 0; i < 5; i++) {
      const p = this.sparks[this.sparkIdx++ % this.sparks.length];
      p.mesh.visible = true;
      p.mesh.position.copy(pos);
      p.vel!.set((Math.random() - 0.5) * 4, Math.random() * 3, (Math.random() - 0.5) * 4);
      p.life = 0.25;
    }
    const d = this.decals[this.decalIdx++ % this.decals.length];
    d.mesh.visible = true;
    d.mesh.position.copy(pos).addScaledVector(normal, 0.02);
    d.mesh.lookAt(pos.clone().add(normal));
    d.life = 12;
  }

  update(dt: number): void {
    for (const p of this.tracers) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) p.mesh.visible = false;
    }
    for (const p of this.flashes) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) p.mesh.visible = false;
    }
    for (const p of this.sparks) {
      if (p.life <= 0) continue;
      p.life -= dt;
      p.vel!.y -= 9 * dt;
      p.mesh.position.addScaledVector(p.vel!, dt);
      if (p.life <= 0) p.mesh.visible = false;
    }
    for (const p of this.decals) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) p.mesh.visible = false;
    }
  }
}
