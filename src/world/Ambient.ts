import * as THREE from 'three';
import type { MaterialLibrary } from '../gfx/Materials';
import { createHumanoid, animateHumanoid, type HumanoidRig } from '../characters/Humanoid';
import {
  BROAD_STREET_Z,
  EXCHANGE_X,
  MAIN_STREET_Z,
  RIVER_HALF,
  RIVER_X,
  SOUTH_AVE_X,
  STATE_STREET_X,
  ST_PAUL_X,
} from './layout';

interface TrafficCar {
  mesh: THREE.Group;
  axis: 'x' | 'z';
  dir: number;
  speed: number;
  cruise: number;
  lane: number;
  street: number;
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
    this.group.name = 'chunk-ambient';
    const colors = [0x1b1e26, 0x2a3344, 0x3a2a22, 0x1d2c28, 0x2c2430];
    const ew = [MAIN_STREET_Z, BROAD_STREET_Z, -52, 96];
    const ns = [STATE_STREET_X, EXCHANGE_X, ST_PAUL_X, SOUTH_AVE_X];
    for (let i = 0; i < 16; i++) {
      const mesh = new THREE.Group();
      const bodyMat = new THREE.MeshPhysicalMaterial({
        color: colors[i % colors.length],
        metalness: 0.32,
        roughness: 0.48,
        clearcoat: 0.45,
      });
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.6, 4.0), bodyMat);
      body.position.y = 0.55;
      body.castShadow = true;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.5, 1.8), mats.blackGlass);
      cabin.position.set(0, 1.05, -0.2);
      mesh.add(body, cabin);
      this.group.add(mesh);
      const axis: 'x' | 'z' = i % 2 === 0 ? 'x' : 'z';
      const street = axis === 'x' ? ew[i % ew.length] : ns[i % ns.length];
      const dir = i % 4 < 2 ? 1 : -1;
      const cruise = 7 + (i % 5);
      this.cars.push({
        mesh,
        axis,
        dir,
        speed: cruise,
        cruise,
        street,
        lane: axis === 'x' ? street + (dir > 0 ? -3.3 : 3.3) : street + (dir > 0 ? -3.2 : 3.2),
      });
      mesh.position.set(axis === 'x' ? -120 + i * 14 : this.cars[i].lane, 0, axis === 'x' ? this.cars[i].lane : -120 + i * 12);
    }
    for (let i = 0; i < 14; i++) {
      const rig = createHumanoid(i % 2 === 0 ? 'civilianWoman' : 'civilianMan', mats);
      this.group.add(rig.root);
      const axis: 'x' | 'z' = i % 2 === 0 ? 'x' : 'z';
      const street = axis === 'x' ? ew[i % ew.length] : ns[i % ns.length];
      this.walkers.push({
        rig,
        axis,
        dir: i % 3 === 0 ? -1 : 1,
        speed: 1.15 + (i % 4) * 0.12,
        lane: street + (i % 2 === 0 ? 11.6 : -11.6),
        t: i,
      });
      rig.root.position.set(axis === 'x' ? -90 + i * 12 : this.walkers[i].lane, 0, axis === 'x' ? this.walkers[i].lane : -90 + i * 11);
    }
  }

  update(dt: number, player?: THREE.Vector3, vehicle?: THREE.Vector3): void {
    for (const car of this.cars) {
      const pos = car.mesh.position;
      let target = car.cruise;
      const blockers = [player, vehicle].filter((p): p is THREE.Vector3 => Boolean(p));
      for (const block of blockers) {
        const dist = Math.hypot(pos.x - block.x, pos.z - block.z);
        if (dist < 11) target = Math.min(target, dist < 5.5 ? 0 : car.cruise * 0.25);
      }
      car.speed = THREE.MathUtils.damp(car.speed, target, 4.5, dt);
      if (car.axis === 'x') {
        pos.x += car.dir * car.speed * dt;
        pos.z = car.lane;
        car.mesh.rotation.y = car.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        if (Math.abs(pos.x - RIVER_X) < RIVER_HALF - 1 && Math.abs(car.street) > 8 && Math.abs(car.street - BROAD_STREET_Z) > 8) {
          car.speed = 0;
        }
        if (pos.x > 140) pos.x = -140;
        if (pos.x < -140) pos.x = 140;
      } else {
        pos.z += car.dir * car.speed * dt;
        pos.x = car.lane;
        car.mesh.rotation.y = car.dir > 0 ? 0 : Math.PI;
        if (pos.z > 140) pos.z = -140;
        if (pos.z < -140) pos.z = 140;
      }
      pos.y = 0;
    }
    for (const w of this.walkers) {
      w.t += dt;
      if (w.axis === 'x') {
        w.rig.root.position.x += w.dir * w.speed * dt;
        w.rig.root.position.z = w.lane;
        w.rig.root.rotation.y = w.dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        if (Math.abs(w.rig.root.position.x - RIVER_X) < RIVER_HALF) w.rig.root.position.x += w.dir * 6;
        if (w.rig.root.position.x > 136) w.rig.root.position.x = -136;
        if (w.rig.root.position.x < -136) w.rig.root.position.x = 136;
      } else {
        w.rig.root.position.z += w.dir * w.speed * dt;
        w.rig.root.position.x = w.lane;
        w.rig.root.rotation.y = w.dir > 0 ? 0 : Math.PI;
        if (w.rig.root.position.z > 136) w.rig.root.position.z = -136;
        if (w.rig.root.position.z < -136) w.rig.root.position.z = 136;
      }
      w.rig.root.position.y = 0.02;
      animateHumanoid(w.rig, 'walk', w.t, w.speed, 0);
    }
  }
}
