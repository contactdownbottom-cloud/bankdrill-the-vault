import * as THREE from 'three';
import type { MaterialLibrary } from '../gfx/Materials';
import { createHumanoid, animateHumanoid, type HumanoidRig } from '../characters/Humanoid';

interface TrafficCar {
  mesh: THREE.Group;
  axis: 'x' | 'z';
  dir: number;
  speed: number;
  lane: number;
}

interface Walker {
  rig: HumanoidRig;
  axis: 'x' | 'z';
  dir: number;
  speed: number;
  lane: number;
  t: number;
}

export class AmbientLife {
  group = new THREE.Group();
  cars: TrafficCar[] = [];
  walkers: Walker[] = [];

  constructor(mats: MaterialLibrary) {
    const bodyMat = new THREE.MeshPhysicalMaterial({ color: 0x1b1e26, metalness: 0.65, roughness: 0.3, clearcoat: 0.7 });
    for (let i = 0; i < 12; i++) {
      const mesh = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 4.0), bodyMat);
      body.position.y = 0.55;
      body.castShadow = true;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 1.8), mats.blackGlass);
      cabin.position.set(0, 1.05, -0.2);
      mesh.add(body, cabin);
      this.group.add(mesh);
      const axis: 'x' | 'z' = i % 2 === 0 ? 'x' : 'z';
      this.cars.push({
        mesh,
        axis,
        dir: i % 4 < 2 ? 1 : -1,
        speed: 8 + (i % 5),
        lane: axis === 'x' ? (i % 4 < 2 ? -3.4 : 3.4) : i % 4 < 2 ? -3.4 : 3.4,
      });
    }
    for (let i = 0; i < 10; i++) {
      const rig = createHumanoid('civilian', mats);
      this.group.add(rig.root);
      this.walkers.push({
        rig,
        axis: i % 2 === 0 ? 'x' : 'z',
        dir: i % 3 === 0 ? -1 : 1,
        speed: 1.2 + (i % 4) * 0.15,
        lane: 12.4 * (i % 2 === 0 ? 1 : -1),
        t: i,
      });
    }
  }

  update(dt: number): void {
    for (const car of this.cars) {
      if (car.axis === 'x') {
        car.mesh.position.x += car.dir * car.speed * dt;
        car.mesh.position.z = car.lane;
        car.mesh.rotation.y = car.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        if (car.mesh.position.x > 130) car.mesh.position.x = -130;
        if (car.mesh.position.x < -130) car.mesh.position.x = 130;
      } else {
        car.mesh.position.z += car.dir * car.speed * dt;
        car.mesh.position.x = car.lane + 40;
        car.mesh.rotation.y = car.dir > 0 ? 0 : Math.PI;
        if (car.mesh.position.z > 80) car.mesh.position.z = -80;
        if (car.mesh.position.z < -80) car.mesh.position.z = 80;
      }
      car.mesh.position.y = 0;
    }
    for (const w of this.walkers) {
      w.t += dt;
      if (w.axis === 'x') {
        w.rig.root.position.x += w.dir * w.speed * dt;
        w.rig.root.position.z = w.lane;
        w.rig.root.rotation.y = w.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        if (w.rig.root.position.x > 120) w.rig.root.position.x = -120;
        if (w.rig.root.position.x < -120) w.rig.root.position.x = 120;
      } else {
        w.rig.root.position.z += w.dir * w.speed * dt;
        w.rig.root.position.x = w.lane;
        w.rig.root.rotation.y = w.dir > 0 ? 0 : Math.PI;
        if (w.rig.root.position.z > 70) w.rig.root.position.z = -70;
        if (w.rig.root.position.z < -70) w.rig.root.position.z = 70;
      }
      w.rig.root.position.y = 0;
      animateHumanoid(w.rig, 'walk', w.t, w.speed, 0);
    }
  }
}
