import * as THREE from 'three';
import type { AABB } from '../core/types';
import { inVault, raycastColliders } from '../world/World';
import { inGarage, inStorefront } from '../world/layout';

export const CAMERA_SETTINGS_KEY = 'bankdrill_camera_settings_v1';
export const CM_PER_METER = 100;

export type CameraModeId =
  | 'standard'
  | 'close'
  | 'shoulder'
  | 'aim'
  | 'cinematic'
  | 'vehicle'
  | 'interior'
  | 'exploration'
  | 'firstPerson';

export type ShoulderSide = 'right' | 'left';
export type CycleModeId = 'standard' | 'close' | 'shoulder' | 'exploration' | 'firstPerson';

export interface BankdrillCameraSettings {
  sensitivity: number;
  distanceCm: number;
  heightCm: number;
  fov: number;
  smoothing: number;
  aimSensitivity: number;
  aimFov: number;
  shoulder: ShoulderSide;
  invertY: boolean;
  invertX: boolean;
  shakeIntensity: number;
  firstPerson: boolean;
  collision: boolean;
  deadzone: number;
  vibration: boolean;
  vibrationIntensity: number;
}

export interface BankdrillCameraState {
  yaw: number;
  pitch: number;
  shoulderSign: number;
  preferredMode: CycleModeId;
  activeMode: CameraModeId;
  aiming: boolean;
  cinematicDriving: boolean;
  interiorBlend: number;
  trauma: number;
  landSpring: number;
  collisionDistance: number;
  snap: boolean;
}

export interface CameraGameplayContext {
  sprinting: boolean;
  walking: boolean;
  running: boolean;
  crouching: boolean;
  grounded: boolean;
  jumping: boolean;
  climbing: boolean;
  melee: boolean;
  combat: boolean;
  inVehicle: boolean;
  vehicleYaw: number;
  vehicleSpeed: number;
  cinematic: boolean;
  characterHeight: number;
}

export const CAMERA_MODE_LABELS: Record<CameraModeId, string> = {
  standard: 'Standard Third-Person',
  close: 'Close Third-Person',
  shoulder: 'Over-the-Shoulder',
  aim: 'Aiming Camera',
  cinematic: 'Cinematic Camera',
  vehicle: 'Vehicle Camera',
  interior: 'Interior Camera',
  exploration: 'Exploration Camera',
  firstPerson: 'First-Person',
};

const CYCLE_ORDER: CycleModeId[] = ['standard', 'close', 'shoulder', 'exploration'];

export function defaultCameraSettings(): BankdrillCameraSettings {
  return {
    sensitivity: 1,
    distanceCm: 350,
    heightCm: 65,
    fov: 90,
    smoothing: 8,
    aimSensitivity: 0.72,
    aimFov: 70,
    shoulder: 'right',
    invertY: false,
    invertX: false,
    shakeIntensity: 1,
    firstPerson: false,
    collision: true,
    deadzone: 0.18,
    vibration: true,
    vibrationIntensity: 1,
  };
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function sanitizeCameraSettings(raw: Partial<BankdrillCameraSettings> | null | undefined): BankdrillCameraSettings {
  const base = defaultCameraSettings();
  if (!raw) return base;
  return {
    sensitivity: clamp(Number(raw.sensitivity ?? base.sensitivity), 0.3, 2.2),
    distanceCm: clamp(Number(raw.distanceCm ?? base.distanceCm), 220, 500),
    heightCm: clamp(Number(raw.heightCm ?? base.heightCm), 30, 110),
    fov: clamp(Number(raw.fov ?? base.fov), 70, 110),
    smoothing: clamp(Number(raw.smoothing ?? base.smoothing), 2, 16),
    aimSensitivity: clamp(Number(raw.aimSensitivity ?? base.aimSensitivity), 0.2, 1.6),
    aimFov: clamp(Number(raw.aimFov ?? base.aimFov), 55, 80),
    shoulder: raw.shoulder === 'left' ? 'left' : 'right',
    invertY: Boolean(raw.invertY),
    invertX: Boolean(raw.invertX),
    shakeIntensity: clamp(Number(raw.shakeIntensity ?? base.shakeIntensity), 0, 1.5),
    firstPerson: Boolean(raw.firstPerson),
    collision: raw.collision !== false,
    deadzone: clamp(Number(raw.deadzone ?? base.deadzone), 0.05, 0.4),
    vibration: raw.vibration !== false,
    vibrationIntensity: clamp(Number(raw.vibrationIntensity ?? base.vibrationIntensity), 0, 1),
  };
}

export function loadCameraSettings(): BankdrillCameraSettings {
  try {
    const raw = localStorage.getItem(CAMERA_SETTINGS_KEY);
    if (!raw) return defaultCameraSettings();
    return sanitizeCameraSettings(JSON.parse(raw) as Partial<BankdrillCameraSettings>);
  } catch {
    return defaultCameraSettings();
  }
}

export function saveCameraSettings(settings: BankdrillCameraSettings): void {
  localStorage.setItem(CAMERA_SETTINGS_KEY, JSON.stringify(sanitizeCameraSettings(settings)));
}

export function cmToMeters(cm: number): number {
  return cm / CM_PER_METER;
}

export function isInteriorSpace(x: number, y: number, z: number): boolean {
  if (inVault(x, z, y)) return true;
  if (inGarage(x, z)) return true;
  if (inStorefront(x, z) && y < 4) return true;
  if (x > -16.2 && x < 16.2 && z > -53.8 && z < -25.4 && y > -1.2 && y < 5.6) return true;
  if (x > -16.2 && x < 16.2 && z > -53.8 && z < -26 && y >= 5.4 && y < 21.5) return true;
  if (x > -8.4 && x < 8.4 && z > -48.4 && z < -47.2 && y < -3) return true;
  return false;
}

function easeInOut(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return THREE.MathUtils.damp(current, target, lambda, dt);
}

export class BankdrillCameraSystem {
  camera: THREE.PerspectiveCamera;
  settings: BankdrillCameraSettings;
  state: BankdrillCameraState;
  yaw = 0;
  pitch = 0.16;
  ads = false;
  private current = new THREE.Vector3();
  private look = new THREE.Vector3();
  private desired = new THREE.Vector3();
  private pivot = new THREE.Vector3();
  private boom = new THREE.Vector3();
  private raycaster = new THREE.Raycaster();
  private sceneRoot: THREE.Object3D | null = null;
  private wasGrounded = true;
  private vehicleYawLag = 0;
  private blendActive = false;
  private blendT = 0;
  private blendDuration = 1.15;
  private blendFromPos = new THREE.Vector3();
  private blendFromQuat = new THREE.Quaternion();
  private blendFromFov = 58;
  private lookTarget = new THREE.Vector3();
  private tmp = new THREE.Vector3();
  private tmp2 = new THREE.Vector3();
  private offset = new THREE.Vector3();

  constructor(aspect: number, settings?: BankdrillCameraSettings) {
    this.camera = new THREE.PerspectiveCamera(90, aspect, 0.08, 500);
    this.settings = sanitizeCameraSettings(settings ?? loadCameraSettings());
    this.state = {
      yaw: 0,
      pitch: 0.16,
      shoulderSign: this.settings.shoulder === 'left' ? -1 : 1,
      preferredMode: 'standard',
      activeMode: 'standard',
      aiming: false,
      cinematicDriving: false,
      interiorBlend: 0,
      trauma: 0,
      landSpring: 0,
      collisionDistance: 3.5,
      snap: true,
    };
    this.current.set(0, 2, 6);
    this.look.set(0, 1.4, 0);
  }

  get shoulder(): number {
    return this.state.shoulderSign * 0.65;
  }

  applySettings(settings: BankdrillCameraSettings): void {
    this.settings = sanitizeCameraSettings(settings);
    this.state.shoulderSign = this.settings.shoulder === 'left' ? -1 : 1;
    if (!this.settings.firstPerson && this.state.preferredMode === 'firstPerson') {
      this.state.preferredMode = 'standard';
    }
  }

  setSceneRoot(root: THREE.Object3D | null): void {
    this.sceneRoot = root;
  }

  resetForSpawn(yaw = 0): void {
    this.yaw = yaw;
    this.pitch = 0.16;
    this.state.yaw = yaw;
    this.state.pitch = this.pitch;
    this.state.aiming = false;
    this.state.cinematicDriving = false;
    this.state.trauma = 0;
    this.state.landSpring = 0;
    this.state.preferredMode = 'standard';
    this.state.activeMode = 'standard';
    this.blendActive = false;
    this.vehicleYawLag = yaw;
    this.state.snap = true;
  }

  swapShoulder(): void {
    this.state.shoulderSign *= -1;
    this.settings.shoulder = this.state.shoulderSign < 0 ? 'left' : 'right';
  }

  cycleMode(): CameraModeId {
    const order = this.settings.firstPerson ? [...CYCLE_ORDER, 'firstPerson' as const] : CYCLE_ORDER;
    const idx = Math.max(0, order.indexOf(this.state.preferredMode));
    this.state.preferredMode = order[(idx + 1) % order.length];
    return this.state.preferredMode;
  }

  toggleCinematicDriving(): boolean {
    this.state.cinematicDriving = !this.state.cinematicDriving;
    return this.state.cinematicDriving;
  }

  addTrauma(amount: number): void {
    this.state.trauma = clamp(this.state.trauma + amount * this.settings.shakeIntensity, 0, 1);
  }

  addRecoil(amount: number): void {
    this.addTrauma(amount * 4.2);
    this.pitch = clamp(this.pitch - amount * 0.55, -0.92, 0.78);
  }

  beginBlendFrom(source: THREE.PerspectiveCamera, duration = 1.15): void {
    this.blendActive = true;
    this.blendT = 0;
    this.blendDuration = Math.max(0.2, duration);
    this.blendFromPos.copy(source.position);
    this.blendFromQuat.copy(source.quaternion);
    this.blendFromFov = source.fov;
  }

  hudLabel(): string {
    const mode = CAMERA_MODE_LABELS[this.state.activeMode];
    const shoulder = this.state.shoulderSign < 0 ? 'Left' : 'Right';
    if (this.state.activeMode === 'firstPerson') return mode;
    if (this.state.activeMode === 'vehicle' && this.state.cinematicDriving) return `${mode} · Cinematic Drive`;
    return `${mode} · ${shoulder} Shoulder`;
  }

  update(dt: number, target: THREE.Vector3, lookX: number, lookY: number, aiming: boolean, colliders: AABB[], ctx: CameraGameplayContext): void {
    const safeDt = Math.min(0.05, Math.max(0.0001, dt));
    this.ads = aiming;
    this.state.aiming = aiming;

    const invertX = this.settings.invertX ? -1 : 1;
    const invertY = this.settings.invertY ? -1 : 1;
    const sens = (aiming ? this.settings.aimSensitivity : this.settings.sensitivity) * 0.045;
    this.yaw -= lookX * sens * invertX;
    this.pitch += lookY * sens * 0.9 * invertY;
    this.pitch = clamp(this.pitch, -0.92, 0.78);

    if (ctx.inVehicle) {
      const follow = ctx.vehicleYaw;
      let delta = follow - this.vehicleYawLag;
      while (delta > Math.PI) delta -= Math.PI * 2;
      while (delta < -Math.PI) delta += Math.PI * 2;
      const lag = this.state.cinematicDriving ? 2.4 : 4.6;
      this.vehicleYawLag += delta * (1 - Math.exp(-lag * safeDt));
      if (Math.abs(lookX) < 0.04) this.yaw = damp(this.yaw, this.vehicleYawLag, this.state.cinematicDriving ? 2.2 : 3.8, safeDt);
    } else {
      this.vehicleYawLag = this.yaw;
    }

    if (!ctx.grounded) this.wasGrounded = false;
    if (ctx.grounded && !this.wasGrounded) this.state.landSpring = 0.16;
    this.wasGrounded = ctx.grounded;
    this.state.landSpring = damp(this.state.landSpring, 0, 7.5, safeDt);
    if (ctx.jumping) this.state.landSpring = Math.max(this.state.landSpring, 0.05);

    const interiorTarget = isInteriorSpace(target.x, target.y, target.z) ? 1 : 0;
    this.state.interiorBlend = damp(this.state.interiorBlend, interiorTarget, 3.4, safeDt);

    const mode = this.resolveMode(aiming, ctx);
    this.state.activeMode = mode;

    const framing = this.framingFor(mode, aiming, ctx);
    const height = framing.height + (ctx.crouching ? -0.28 : 0) + (ctx.climbing ? 0.12 : 0) - this.state.landSpring;
    this.pivot.set(target.x, target.y + ctx.characterHeight * 0.72 + height, target.z);

    if (mode === 'firstPerson') {
      this.desired.set(
        target.x - Math.sin(this.yaw) * 0.08,
        target.y + ctx.characterHeight * 0.92,
        target.z - Math.cos(this.yaw) * 0.08,
      );
      this.lookTarget.set(
        this.desired.x - Math.sin(this.yaw) * 4,
        this.desired.y - Math.sin(this.pitch) * 4,
        this.desired.z - Math.cos(this.yaw) * 4,
      );
    } else {
      const shoulder = framing.shoulder * this.state.shoulderSign;
      this.offset.set(
        Math.sin(this.yaw) * framing.distance + Math.cos(this.yaw) * shoulder,
        Math.sin(this.pitch) * framing.distance,
        Math.cos(this.yaw) * framing.distance - Math.sin(this.yaw) * shoulder,
      );
      this.desired.copy(this.pivot).add(this.offset);
      this.lookTarget.copy(this.pivot).add(
        this.tmp.set(-Math.sin(this.yaw), -Math.sin(this.pitch) * 0.18, -Math.cos(this.yaw)).multiplyScalar(mode === 'aim' ? 5.2 : 4.2),
      );
    }

    if (this.settings.collision && mode !== 'firstPerson') {
      this.resolveCollision(colliders);
    } else {
      this.state.collisionDistance = framing.distance;
    }

    const smooth = this.settings.smoothing * (mode === 'aim' ? 1.25 : 1) * (ctx.inVehicle ? 0.82 : 1);
    const accel = ctx.sprinting ? smooth * 1.15 : smooth;
    if (this.state.snap) {
      this.current.copy(this.desired);
      this.look.copy(this.lookTarget);
      this.state.snap = false;
    } else {
      this.current.x = damp(this.current.x, this.desired.x, accel, safeDt);
      this.current.y = damp(this.current.y, this.desired.y, accel * 0.92, safeDt);
      this.current.z = damp(this.current.z, this.desired.z, accel, safeDt);
      this.look.x = damp(this.look.x, this.lookTarget.x, smooth * 1.35, safeDt);
      this.look.y = damp(this.look.y, this.lookTarget.y, smooth * 1.35, safeDt);
      this.look.z = damp(this.look.z, this.lookTarget.z, smooth * 1.35, safeDt);
    }

    this.state.trauma = Math.max(0, this.state.trauma - safeDt * 1.35);
    const shake = this.state.trauma * this.state.trauma * 0.22 * this.settings.shakeIntensity;
    const shakeX = (Math.random() - 0.5) * shake;
    const shakeY = (Math.random() - 0.5) * shake;
    const shakeZ = (Math.random() - 0.5) * shake * 0.45;

    this.camera.fov = damp(this.camera.fov, framing.fov, 8.5, safeDt);
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(this.current).add(this.tmp.set(shakeX, shakeY, shakeZ));
    this.camera.lookAt(this.look);
    this.camera.rotation.z += shakeX * 0.35;

    if (this.blendActive) this.applyBlend(safeDt);

    this.state.yaw = this.yaw;
    this.state.pitch = this.pitch;
  }

  aimDirection(): THREE.Vector3 {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    return dir;
  }

  private resolveMode(aiming: boolean, ctx: CameraGameplayContext): CameraModeId {
    if (ctx.cinematic) return 'cinematic';
    if (ctx.inVehicle) return 'vehicle';
    if (aiming) return 'aim';
    if (this.settings.firstPerson && this.state.preferredMode === 'firstPerson') return 'firstPerson';
    if (this.state.interiorBlend > 0.55 && this.state.preferredMode === 'standard') return 'interior';
    return this.state.preferredMode;
  }

  private framingFor(
    mode: CameraModeId,
    aiming: boolean,
    ctx: CameraGameplayContext,
  ): { distance: number; fov: number; height: number; shoulder: number } {
    const userDist = cmToMeters(this.settings.distanceCm);
    const userHeight = cmToMeters(this.settings.heightCm);
    const interior = this.state.interiorBlend;
    let distance = userDist;
    let fov = this.settings.fov;
    let height = userHeight;
    let shoulder = 0.28;

    if (mode === 'close') {
      distance = 2.4;
      fov = 84;
      shoulder = 0.32;
    } else if (mode === 'shoulder') {
      distance = 2.5;
      fov = Math.min(this.settings.fov, 86);
      shoulder = 0.65;
    } else if (mode === 'exploration') {
      distance = 4.2;
      fov = 96;
      shoulder = 0.18;
    } else if (mode === 'interior') {
      distance = 2.25;
      fov = 82;
      height = userHeight * 0.82;
      shoulder = 0.42;
    } else if (mode === 'aim' || aiming) {
      distance = 1.8;
      fov = this.settings.aimFov;
      shoulder = 0.58;
      height = userHeight * 0.92;
    } else if (mode === 'vehicle') {
      const speed = Math.abs(ctx.vehicleSpeed);
      const speedT = clamp(speed / 28, 0, 1);
      if (this.state.cinematicDriving) {
        distance = 6.4 + speedT * 2.4;
        fov = 78 + speedT * 10;
        height = 0.42;
        shoulder = 0.12;
      } else {
        distance = 5.1 + speedT * 2.2;
        fov = 80 + speedT * 12;
        height = 0.85;
        shoulder = 0.2;
      }
    } else if (mode === 'firstPerson') {
      distance = 0.08;
      fov = aiming ? this.settings.aimFov : this.settings.fov;
      height = 0.1;
      shoulder = 0;
    } else {
      distance = userDist;
      fov = this.settings.fov;
      shoulder = 0.28;
    }

    if (mode !== 'vehicle' && mode !== 'firstPerson' && mode !== 'aim') {
      distance = THREE.MathUtils.lerp(distance, Math.min(distance, 2.35), interior * 0.72);
      fov = THREE.MathUtils.lerp(fov, Math.min(fov, 82), interior * 0.55);
    }

    if (ctx.sprinting && mode !== 'aim' && mode !== 'vehicle' && mode !== 'firstPerson') {
      distance += 0.35;
      fov += 5;
    } else if (ctx.running && mode === 'standard') {
      distance += 0.12;
      fov += 1.5;
    }

    if (ctx.combat && mode !== 'aim' && mode !== 'vehicle') fov -= 2;
    if (ctx.melee) distance = Math.max(1.6, distance - 0.25);

    fov = clamp(fov, 55, 110);
    return { distance, fov, height, shoulder };
  }

  private resolveCollision(colliders: AABB[]): void {
    this.boom.copy(this.desired).sub(this.pivot);
    const boomLen = Math.max(0.001, this.boom.length());
    this.boom.multiplyScalar(1 / boomLen);
    const radius = 0.18;
    const probes: Array<[number, number, number]> = [
      [0, 0, 0],
      [radius, 0, 0],
      [-radius, 0, 0],
      [0, radius, 0],
      [0, -radius * 0.6, 0],
      [0, 0, radius],
      [0, 0, -radius],
    ];
    let hit = boomLen;
    for (const [ox, oy, oz] of probes) {
      this.tmp.copy(this.pivot).add(this.tmp2.set(ox, oy, oz));
      const aabbHit = raycastColliders(this.tmp, this.boom, boomLen + 0.25, colliders);
      if (aabbHit < hit) hit = aabbHit;
    }
    if (this.sceneRoot) {
      this.raycaster.set(this.pivot, this.boom);
      this.raycaster.near = 0.05;
      this.raycaster.far = boomLen + 0.25;
      const meshes = this.raycaster.intersectObject(this.sceneRoot, true);
      for (const m of meshes) {
        if (!m.object.visible) continue;
        if (m.distance < hit) hit = m.distance;
        break;
      }
    }

    this.tmp.copy(this.desired);
    this.tmp2.set(0, 1, 0);
    const ceil = raycastColliders(this.tmp, this.tmp2, 1.4, colliders);
    if (ceil < 1.4) this.desired.y -= 1.4 - ceil;

    const minDist = 0.55;
    const pulled = Math.max(minDist, hit - 0.22);
    if (pulled < boomLen) {
      this.desired.copy(this.pivot).addScaledVector(this.boom, pulled);
      this.state.collisionDistance = damp(this.state.collisionDistance, pulled, 18, 0.016);
    } else {
      this.state.collisionDistance = damp(this.state.collisionDistance, boomLen, 6, 0.016);
    }
  }

  private applyBlend(dt: number): void {
    this.blendT += dt;
    const t = easeInOut(this.blendT / this.blendDuration);
    this.camera.position.lerpVectors(this.blendFromPos, this.camera.position, t);
    const endQuat = this.camera.quaternion.clone();
    this.camera.quaternion.copy(this.blendFromQuat).slerp(endQuat, t);
    this.camera.fov = THREE.MathUtils.lerp(this.blendFromFov, this.camera.fov, t);
    this.camera.updateProjectionMatrix();
    if (this.blendT >= this.blendDuration) this.blendActive = false;
  }
}
