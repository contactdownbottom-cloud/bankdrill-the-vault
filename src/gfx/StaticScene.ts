import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const KEEP_DYNAMIC = new Set(['rotor', 'vault-door', 'authored-armored-suv']);

function isDynamic(obj: THREE.Object3D): boolean {
  if (KEEP_DYNAMIC.has(obj.name)) return true;
  if (obj instanceof THREE.SkinnedMesh) return true;
  if (obj instanceof THREE.Points) return true;
  const kind = obj.userData.kind;
  return Boolean(kind) || kind === 'vehicle' || kind === 'rain';
}

export function freezeStaticTree(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (isDynamic(obj)) return;
    let parent: THREE.Object3D | null = obj.parent;
    while (parent) {
      if (isDynamic(parent)) return;
      parent = parent.parent;
    }
    obj.matrixAutoUpdate = false;
    obj.updateMatrix();
  });
  root.updateMatrixWorld(true);
}

export function disablePropShadows(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) && !(obj instanceof THREE.InstancedMesh)) return;
    obj.castShadow = false;
    obj.receiveShadow = true;
  });
}

export function mergeStaticMeshes(root: THREE.Object3D): void {
  root.updateMatrixWorld(true);
  const groups: THREE.Object3D[] = [];
  root.traverse((obj) => {
    if (obj === root || obj instanceof THREE.Group) groups.push(obj);
  });
  for (const group of groups) {
    if (isDynamic(group)) continue;
    let ancestor: THREE.Object3D | null = group.parent;
    let skip = false;
    while (ancestor) {
      if (isDynamic(ancestor)) skip = true;
      ancestor = ancestor.parent;
    }
    if (skip) continue;
    const buckets = new Map<string, THREE.Mesh[]>();
    for (const child of group.children) {
      if (!(child instanceof THREE.Mesh) || child instanceof THREE.InstancedMesh) continue;
      if (!child.visible || isDynamic(child) || Array.isArray(child.material)) continue;
      const material = child.material;
      if (material.transparent) continue;
      const key = `${material.uuid}|${child.castShadow ? 1 : 0}|${child.receiveShadow ? 1 : 0}`;
      const list = buckets.get(key) ?? [];
      list.push(child);
      buckets.set(key, list);
    }
    const invGroup = new THREE.Matrix4().copy(group.matrixWorld).invert();
    for (const meshes of buckets.values()) {
      if (meshes.length < 2) continue;
      const prepared: THREE.BufferGeometry[] = [];
      for (const mesh of meshes) {
        const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
        geometry.applyMatrix4(mesh.matrixWorld);
        geometry.applyMatrix4(invGroup);
        prepared.push(geometry);
      }
      const merged = mergeGeometries(prepared, false);
      for (const geometry of prepared) geometry.dispose();
      if (!merged) continue;
      const combined = new THREE.Mesh(merged, meshes[0].material);
      combined.castShadow = meshes[0].castShadow;
      combined.receiveShadow = meshes[0].receiveShadow;
      combined.matrixAutoUpdate = false;
      combined.frustumCulled = true;
      group.add(combined);
      for (const mesh of meshes) group.remove(mesh);
    }
  }
  root.updateMatrixWorld(true);
}

export function setHeroShadows(root: THREE.Object3D, cast: boolean): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh) && !(obj instanceof THREE.InstancedMesh)) return;
    obj.castShadow = cast;
    obj.receiveShadow = true;
  });
}
