import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { finishReload, raySphere, wheelPick } from '../game/combatMath';
import type { PlayerInput } from '../core/Input';

const idle: PlayerInput = {
  moveX: 0, moveY: 0, lookX: 0, lookY: 0, sprint: false, jump: false, crouch: false, interact: false,
  reload: false, aim: false, fire: false, wheel: false, switchWeapon: false, melee: false, pause: false,
  vehicle: false, shoulder: false, cameraMode: false, cinematicDrive: false, inventory: false, ability: false, weaponSlot: 0, scroll: 0,
};

describe('combatMath', () => {
  it('returns the near intersection of a ray and a sphere', () => {
    const hit = raySphere(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, 5), 1);
    expect(hit).toBeCloseTo(4);
  });

  it('returns null when the ray misses', () => {
    expect(raySphere(new THREE.Vector3(0, 0, 0), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 5, 0), 1)).toBeNull();
  });

  it('ignores a centered stick on the weapon wheel', () => {
    expect(wheelPick(idle)).toBe(-1);
  });

  it('maps a forward stick to a wheel slot', () => {
    expect(wheelPick({ ...idle, moveY: -1 })).toBeGreaterThanOrEqual(0);
  });

  it('moves reserve ammo into the magazine', () => {
    const weapon = { id: 'pistol' as const, mag: 3, reserve: 20, cooldown: 0, reloading: 0 };
    finishReload(weapon);
    expect(weapon.mag).toBe(15);
    expect(weapon.reserve).toBe(8);
  });
});
