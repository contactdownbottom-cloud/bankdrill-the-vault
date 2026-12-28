import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { AABB } from '../core/types';
import { clampToMap, inMap } from '../world/layout';
import { raycastColliders, resolveCollisions } from '../world/World';

const box: AABB = { minX: -1, maxX: 1, minY: 0, maxY: 2, minZ: -1, maxZ: 1 };

describe('AABB / collision helpers', () => {
  it('detects ray hits and misses against a box', () => {
    const origin = new THREE.Vector3(0, 1, 4);
    const dir = new THREE.Vector3(0, 0, -1);
    expect(raycastColliders(origin, dir, 10, [box])).toBeCloseTo(3, 5);

    const missOrigin = new THREE.Vector3(4, 1, 4);
    expect(raycastColliders(missOrigin, dir, 10, [box])).toBe(10);

    const away = new THREE.Vector3(0, 0, 1);
    expect(raycastColliders(origin, away, 10, [box])).toBe(10);
  });

  it('returns the nearest collider along a ray', () => {
    const near: AABB = { minX: -1, maxX: 1, minY: 0, maxY: 2, minZ: 1, maxZ: 2 };
    const far: AABB = { minX: -1, maxX: 1, minY: 0, maxY: 2, minZ: -2, maxZ: -1 };
    const origin = new THREE.Vector3(0, 1, 5);
    const dir = new THREE.Vector3(0, 0, -1);
    expect(raycastColliders(origin, dir, 20, [far, near])).toBeCloseTo(3, 5);
  });

  it('pushes a capsule-like point out of an overlapping AABB', () => {
    const pos = new THREE.Vector3(0.9, 0, 0);
    resolveCollisions(pos, 0.4, 1.8, [box]);
    expect(pos.x).toBeGreaterThan(1);
    const inside = new THREE.Vector3(0, 0, 0);
    resolveCollisions(inside, 0.4, 1.8, [box]);
    expect(Math.abs(inside.x) >= 1.4 - 1e-6 || Math.abs(inside.z) >= 1.4 - 1e-6).toBe(true);
  });

  it('ignores colliders outside the actor height range', () => {
    const pos = new THREE.Vector3(0, 5, 0);
    resolveCollisions(pos, 0.4, 1.8, [box]);
    expect(pos.x).toBe(0);
    expect(pos.z).toBe(0);
  });

  it('clamps positions to the downtown map bounds', () => {
    expect(inMap(0, 0)).toBe(true);
    expect(inMap(200, 0)).toBe(false);
    const pos = { x: 400, z: -400 };
    expect(clampToMap(pos, 1)).toBe(true);
    expect(inMap(pos.x, pos.z, 1)).toBe(true);
    const inside = { x: 0, z: 0 };
    expect(clampToMap(inside, 1)).toBe(false);
  });
});
