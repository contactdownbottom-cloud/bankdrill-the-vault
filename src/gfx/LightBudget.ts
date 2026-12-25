import * as THREE from 'three';
import { GARAGE, STOREFRONTS } from '../world/layout';

export type LightRole = 'character' | 'cine' | 'interior' | 'street' | 'treasure';

interface BudgetLight {
  light: THREE.PointLight;
  role: LightRole;
  baseIntensity: number;
}

const worldPos = new THREE.Vector3();
const sortPos = new THREE.Vector3();

function classify(light: THREE.PointLight): LightRole {
  const tagged = light.userData.lightRole as LightRole | undefined;
  if (tagged) return tagged;
  light.getWorldPosition(worldPos);
  const { x, y, z } = worldPos;
  if (y < -3) return 'interior';
  if (Math.abs(x - GARAGE.x) < 18 && Math.abs(z - GARAGE.z) < 16) return 'interior';
  if (x > -18 && x < 18 && z > -56 && z < -22) return 'interior';
  for (const shop of STOREFRONTS) {
    if (Math.abs(x - shop.x) < shop.w && Math.abs(z - shop.z) < shop.d) return 'interior';
  }
  return 'street';
}

function zoneOpen(light: THREE.PointLight, focus: THREE.Vector3): boolean {
  light.getWorldPosition(worldPos);
  const { x, y, z } = worldPos;
  if (y < -3) return focus.y < -2.2;
  if (Math.abs(x - GARAGE.x) < 18 && Math.abs(z - GARAGE.z) < 16) {
    return Math.hypot(focus.x - GARAGE.x, focus.z - GARAGE.z) < 22;
  }
  if (x > -18 && x < 18 && z > -56 && z < -22) {
    return focus.x > -20 && focus.x < 20 && focus.z > -58 && focus.z < -18 && focus.y > -2.5;
  }
  for (const shop of STOREFRONTS) {
    if (Math.abs(x - shop.x) < shop.w + 2 && Math.abs(z - shop.z) < shop.d + 2) {
      return Math.hypot(focus.x - shop.x, focus.z - shop.z) < 16;
    }
  }
  return Math.hypot(focus.x - x, focus.z - z) < 18 && Math.abs(focus.y - y) < 8;
}

export class LightBudget {
  private lights: BudgetLight[] = [];
  maxActive = 5;
  activeCount = 0;

  collect(root: THREE.Object3D): void {
    this.lights = [];
    root.traverse((obj) => {
      if (!(obj instanceof THREE.PointLight)) return;
      const role = classify(obj);
      obj.userData.lightRole = role;
      if (obj.userData.baseIntensity === undefined) obj.userData.baseIntensity = obj.intensity;
      this.lights.push({
        light: obj,
        role,
        baseIntensity: Number(obj.userData.baseIntensity) || obj.intensity,
      });
    });
  }

  update(focus: THREE.Vector3, cinematic: boolean): void {
    const interiors: BudgetLight[] = [];
    for (const entry of this.lights) {
      const { light, role, baseIntensity } = entry;
      if (role === 'character') {
        light.visible = light.intensity > 0.01;
        continue;
      }
      if (role === 'cine') {
        light.visible = cinematic && baseIntensity > 0.01;
        light.intensity = light.visible ? baseIntensity : 0;
        continue;
      }
      if (role === 'street' || role === 'treasure') {
        light.visible = false;
        light.intensity = 0;
        continue;
      }
      const open = zoneOpen(light, focus);
      if (!open) {
        light.visible = false;
        light.intensity = 0;
        continue;
      }
      interiors.push(entry);
    }

    interiors.sort((a, b) => {
      const da = a.light.getWorldPosition(worldPos).distanceToSquared(focus);
      b.light.getWorldPosition(sortPos);
      const db = sortPos.distanceToSquared(focus);
      return da - db;
    });

    let characterActive = 0;
    for (const entry of this.lights) {
      if (entry.role === 'character' && entry.light.visible && entry.light.intensity > 0.01) characterActive += 1;
    }
    const cineActive = cinematic ? 1 : 0;
    const remain = Math.max(0, this.maxActive - characterActive - cineActive);
    interiors.forEach((entry, index) => {
      const on = index < remain;
      entry.light.visible = on;
      entry.light.intensity = on ? entry.baseIntensity : 0;
    });

    this.activeCount = 0;
    for (const entry of this.lights) {
      if (entry.light.visible && entry.light.intensity > 0.01) this.activeCount += 1;
    }
  }
}
