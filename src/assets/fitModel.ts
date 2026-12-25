import * as THREE from 'three';

export interface FitTarget {
  length?: number;
  width?: number;
  height?: number;
  max?: number;
}

export interface FitOptions {
  target: FitTarget;
  yaw?: number;
  ground?: boolean;
  centerXZ?: boolean;
}

export interface FittedModel {
  group: THREE.Group;
  size: THREE.Vector3;
}

function enableShadows(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = false;
      obj.receiveShadow = true;
      obj.frustumCulled = true;
    }
  });
}

export function measureBox(root: THREE.Object3D): THREE.Box3 {
  root.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(root);
}

export function fitModel(source: THREE.Object3D, options: FitOptions): FittedModel {
  const wrapper = new THREE.Group();
  wrapper.add(source);
  enableShadows(wrapper);

  let box = measureBox(source);
  const size = box.getSize(new THREE.Vector3());
  const { target } = options;
  let scale = 1;
  if (target.height && size.y > 1e-4) scale = target.height / size.y;
  else if (target.length) {
    const longest = Math.max(size.x, size.z);
    if (longest > 1e-4) scale = target.length / longest;
  } else if (target.width && size.x > 1e-4) scale = target.width / size.x;
  else if (target.max) {
    const longest = Math.max(size.x, size.y, size.z);
    if (longest > 1e-4) scale = target.max / longest;
  }
  source.scale.multiplyScalar(scale);
  if (options.yaw) source.rotation.y += options.yaw;

  box = measureBox(source);
  const fitted = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  if (options.centerXZ !== false) {
    source.position.x -= center.x;
    source.position.z -= center.z;
  }
  if (options.ground !== false) {
    source.position.y -= box.min.y;
  }
  wrapper.updateMatrixWorld(true);
  snapToGround(wrapper);
  return { group: wrapper, size: fitted };
}

export function snapToGround(root: THREE.Object3D, groundY = 0): void {
  root.updateMatrixWorld(true);
  const box = measureBox(root);
  if (!Number.isFinite(box.min.y)) return;
  root.position.y += groundY - box.min.y;
  root.updateMatrixWorld(true);
}

export function cloneFitted(template: THREE.Object3D): THREE.Group {
  return template.clone(true) as THREE.Group;
}
