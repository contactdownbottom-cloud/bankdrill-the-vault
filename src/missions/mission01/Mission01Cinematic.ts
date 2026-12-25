import * as THREE from 'three';
import type { Mission01CineShot } from './types';

export const MISSION01_SHOTS: Mission01CineShot[] = [
  {
    step: 1,
    title: 'Cinematic Intro',
    caption: 'Downtown Rochester. BANKDRILL Headquarters stands over Main Street as night rain hits the glass.',
    duration: 6.5,
    from: new THREE.Vector3(42, 38, 36),
    to: new THREE.Vector3(8, 16, 18),
    lookFrom: new THREE.Vector3(0, 10, -30),
    lookTo: new THREE.Vector3(0, 8, -36),
  },
  {
    step: 2,
    title: 'Four Intruders Planning',
    caption: 'Scout, Breacher, Hacker, and Enforcer brief the headquarters robbery outside the gold doors.',
    duration: 6,
    from: new THREE.Vector3(-8, 3.2, -10),
    to: new THREE.Vector3(-4.5, 2.4, -14),
    lookFrom: new THREE.Vector3(-0.6, 1.4, -19),
    lookTo: new THREE.Vector3(0, 1.5, -19),
  },
  {
    step: 3,
    title: 'Headquarters Robbery',
    caption: 'The crew breaches the lobby and splits toward the Security Area and the Underground Vault.',
    duration: 7,
    from: new THREE.Vector3(0, 3.4, -22),
    to: new THREE.Vector3(2, 2.2, -34),
    lookFrom: new THREE.Vector3(0, 1.6, -40),
    lookTo: new THREE.Vector3(-6, -6, -46),
  },
  {
    step: 4,
    title: 'Emergency Dispatch',
    caption: 'CODE RED — BANKDRILL HQ BREACH IN PROGRESS. All units respond.',
    duration: 5.5,
    from: new THREE.Vector3(12, 8, -8),
    to: new THREE.Vector3(6, 6, -16),
    lookFrom: new THREE.Vector3(0, 6, -28),
    lookTo: new THREE.Vector3(0, 4, -30),
  },
  {
    step: 5,
    title: 'Guards Responding',
    caption: 'Guard One and Guard Two roll the armored tactical vehicle toward headquarters.',
    duration: 6,
    from: new THREE.Vector3(14, 4.5, 16),
    to: new THREE.Vector3(8, 3.2, 2),
    lookFrom: new THREE.Vector3(6.5, 1.4, 4),
    lookTo: new THREE.Vector3(2, 1.6, -10),
  },
  {
    step: 6,
    title: 'Arrival and Gunfire',
    caption: 'The tactical SUV arrives at the HQ exterior. Muzzle flashes and sparks cut through the rain.',
    duration: 6,
    from: new THREE.Vector3(-6, 2.8, -8),
    to: new THREE.Vector3(3, 2.2, -14),
    lookFrom: new THREE.Vector3(0, 1.6, -24),
    lookTo: new THREE.Vector3(0, 1.8, -26),
  },
];

export class Mission01Cinematic {
  step = 1;
  time = 0;
  playing = false;
  camera = new THREE.PerspectiveCamera(58, 1, 0.08, 500);

  start(): void {
    this.step = 1;
    this.time = 0;
    this.playing = true;
  }

  skipStep(): boolean {
    if (this.step >= 6) {
      this.playing = false;
      this.step = 7;
      return true;
    }
    this.step += 1;
    this.time = 0;
    return false;
  }

  skipAll(): void {
    this.step = 7;
    this.playing = false;
  }

  update(dt: number, aspect: number): { advanced: boolean; finished: boolean; shot: Mission01CineShot } {
    const shot = MISSION01_SHOTS[Math.max(0, Math.min(5, this.step - 1))];
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    if (!this.playing) return { advanced: false, finished: true, shot };
    this.time += dt;
    const t = Math.min(1, this.time / shot.duration);
    const ease = t * t * (3 - 2 * t);
    this.camera.position.lerpVectors(shot.from, shot.to, ease);
    const look = shot.lookFrom.clone().lerp(shot.lookTo, ease);
    this.camera.lookAt(look);
    if (this.time >= shot.duration) {
      if (this.step >= 6) {
        this.playing = false;
        this.step = 7;
        return { advanced: true, finished: true, shot };
      }
      this.step += 1;
      this.time = 0;
      return { advanced: true, finished: false, shot: MISSION01_SHOTS[this.step - 1] };
    }
    return { advanced: false, finished: false, shot };
  }

  currentShot(): Mission01CineShot {
    return MISSION01_SHOTS[Math.max(0, Math.min(5, this.step - 1))];
  }
}
