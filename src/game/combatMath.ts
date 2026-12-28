import * as THREE from 'three';
import { WEAPONS } from '../core/types';
import type { PlayerInput } from '../core/Input';
import type { WeaponState } from './actors';

export function raySphere(origin: THREE.Vector3, dir: THREE.Vector3, center: THREE.Vector3, radius: number): number | null {
  const oc = origin.clone().sub(center);
  const b = oc.dot(dir);
  const c = oc.dot(oc) - radius * radius;
  const disc = b * b - c;
  if (disc < 0) return null;
  const t = -b - Math.sqrt(disc);
  return t > 0 ? t : null;
}

export function wheelPick(input: PlayerInput): number {
  if (Math.abs(input.moveX) + Math.abs(input.moveY) < 0.4 && !input.fire) return -1;
  const ang = Math.atan2(input.moveX, -input.moveY);
  return Math.round(((ang + Math.PI) / (Math.PI * 2)) * 5) % 5;
}

export function finishReload(w: WeaponState): void {
  const def = WEAPONS[w.id];
  const need = def.magSize - w.mag;
  const take = Math.min(need, w.reserve);
  w.mag += take;
  w.reserve -= take;
}
