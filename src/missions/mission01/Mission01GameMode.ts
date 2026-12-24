import * as THREE from 'three';
import type { CharacterId, GameMode } from '../../core/types';
import { Mission01Cinematic } from './Mission01Cinematic';
import { Mission01Manager } from './Mission01Manager';
import { buildDebrief } from './Mission01Score';
import type { Mission01Debrief, Mission01Phase, Mission01StartChoice } from './types';

export interface Mission01Host {
  audioUnlock: () => void;
  playDispatch: () => void;
  playWhoosh: () => void;
  playGunfire: () => void;
  showCinematic: (step: number, title: string, caption: string, dispatch: boolean) => void;
  hideCinematic: () => void;
  showCharacterSelect: () => void;
  hideCharacterSelect: () => void;
  showPlaying: () => void;
  showSuccess: (debrief: Mission01Debrief) => void;
  showFailure: (debrief: Mission01Debrief) => void;
  toast: (text: string) => void;
  spawnPlayers: (character: CharacterId, mode: GameMode) => void;
  clearPlayers: () => void;
  setVehicleCinematic: (x: number, z: number, yaw: number) => void;
  muzzle: (pos: THREE.Vector3) => void;
  persistSuccess: (debrief: Mission01Debrief) => void;
  currency: () => number;
}

export class Mission01GameMode {
  phase: Mission01Phase = 'idle';
  manager: Mission01Manager;
  cinematic = new Mission01Cinematic();
  debrief: Mission01Debrief | null = null;
  lastChoice: Mission01StartChoice = { character: 'guardOne', mode: 'campaign' };
  private host: Mission01Host;
  private gunfireTimer = 0;
  private failureHold = 0;

  constructor(host: Mission01Host, manager: Mission01Manager) {
    this.host = host;
    this.manager = manager;
  }

  get active(): boolean {
    return this.phase !== 'idle';
  }

  get inCinematic(): boolean {
    return this.phase === 'cinematic' || this.phase === 'characterSelect';
  }

  get inGameplay(): boolean {
    return this.phase === 'gameplay';
  }

  start(defaultCharacter: CharacterId, defaultMode: GameMode): void {
    this.host.audioUnlock();
    this.lastChoice = { character: defaultCharacter, mode: defaultMode };
    this.debrief = null;
    this.failureHold = 0;
    this.host.clearPlayers();
    this.manager.prepareCinematic();
    this.manager.escape.group.visible = true;
    this.cinematic.start();
    this.phase = 'cinematic';
    this.host.setVehicleCinematic(6.5, 10, Math.PI);
    this.presentShot();
    this.host.playWhoosh();
  }

  skipCut(): void {
    if (this.phase !== 'cinematic') return;
    const done = this.cinematic.skipStep();
    this.host.playWhoosh();
    if (done) this.enterCharacterSelect();
    else this.presentShot();
  }

  skipAllCuts(): void {
    if (this.phase !== 'cinematic') return;
    this.cinematic.skipAll();
    this.enterCharacterSelect();
  }

  chooseOperative(choice: Mission01StartChoice): void {
    if (this.phase !== 'characterSelect') return;
    this.lastChoice = choice;
    this.phase = 'gameplay';
    this.host.hideCharacterSelect();
    this.host.hideCinematic();
    this.host.spawnPlayers(choice.character, choice.mode);
    this.manager.beginGameplay();
    this.host.showPlaying();
    this.host.toast('Mission countdown started — 05:00');
  }

  updateCinematic(dt: number, aspect: number): THREE.PerspectiveCamera | null {
    if (this.phase === 'cinematic') {
      const result = this.cinematic.update(dt, aspect);
      this.manager.updateCinematic(dt, this.cinematic.step);
      this.animateSupport(dt);
      if (this.cinematic.step === 5) {
        const t = Math.min(1, this.cinematic.time / 6);
        this.host.setVehicleCinematic(6.5, 10 - t * 18, Math.PI);
      }
      if (this.cinematic.step === 6) {
        this.gunfireTimer -= dt;
        if (this.gunfireTimer <= 0) {
          this.gunfireTimer = 0.18;
          this.host.playGunfire();
          this.host.muzzle(new THREE.Vector3(-1.2, 1.4, -20));
          this.host.muzzle(new THREE.Vector3(1.6, 1.4, -21));
        }
      }
      if (result.advanced) {
        this.host.playWhoosh();
        if (result.finished) this.enterCharacterSelect();
        else this.presentShot();
      }
      return this.cinematic.camera;
    }
    if (this.phase === 'characterSelect') {
      this.cinematic.camera.aspect = aspect;
      this.cinematic.camera.updateProjectionMatrix();
      this.cinematic.camera.position.set(4.5, 2.6, -12);
      this.cinematic.camera.lookAt(0, 1.5, -22);
      return this.cinematic.camera;
    }
    if (this.phase === 'failure' && this.failureHold > 0) {
      this.failureHold -= dt;
      this.manager.escape.update(dt);
      this.cinematic.camera.aspect = aspect;
      this.cinematic.camera.updateProjectionMatrix();
      this.cinematic.camera.position.set(this.manager.escape.position.x + 8, 4, this.manager.escape.position.z + 10);
      this.cinematic.camera.lookAt(this.manager.escape.position);
      if (this.failureHold <= 0 && this.debrief) this.host.showFailure(this.debrief);
      return this.cinematic.camera;
    }
    return null;
  }

  evaluateEnd(result: { failed: boolean; success: boolean }): void {
    if (this.phase !== 'gameplay') return;
    if (result.success) this.finishSuccess();
    else if (result.failed) this.finishFailure();
  }

  retry(): void {
    this.start(this.lastChoice.character, this.lastChoice.mode);
  }

  abort(): void {
    this.phase = 'idle';
    this.manager.clearAll();
    this.host.hideCinematic();
    this.host.hideCharacterSelect();
  }

  debugSkipToSelect(): void {
    this.cinematic.skipAll();
    this.enterCharacterSelect();
  }

  debugSkipToGameplay(choice?: Mission01StartChoice): void {
    if (this.phase === 'cinematic') this.debugSkipToSelect();
    this.chooseOperative(choice ?? this.lastChoice);
  }

  debugSucceed(): void {
    if (this.phase !== 'gameplay') this.debugSkipToGameplay();
    this.manager.debugCompleteObjectives();
    this.finishSuccess();
  }

  debugFail(): void {
    if (this.phase !== 'gameplay') this.debugSkipToGameplay();
    this.manager.debugExpireTimer();
    this.finishFailure();
  }

  private enterCharacterSelect(): void {
    this.phase = 'characterSelect';
    this.host.hideCinematic();
    this.host.showCharacterSelect();
  }

  private presentShot(): void {
    const shot = this.cinematic.currentShot();
    this.host.showCinematic(shot.step, shot.title, shot.caption, shot.step === 4);
    if (shot.step === 4) this.host.playDispatch();
    if (shot.step === 1) this.host.playWhoosh();
  }

  private animateSupport(dt: number): void {
    void dt;
    if (this.cinematic.step >= 3) {
      for (const civ of this.manager.civilians.civilians) civ.rig.root.visible = true;
    }
  }

  private finishSuccess(): void {
    this.phase = 'success';
    this.manager.disposeGameplay();
    const debrief = buildDebrief({
      success: true,
      intrudersStopped: this.manager.intruders.stoppedCount,
      treasureRecovered: this.manager.treasure.recovered,
      treasureTotal: this.manager.treasure.total,
      hqSecured: this.manager.objectives.hqSecured,
      civiliansEvacuated: this.manager.civilians.evacuated,
      civilianTotal: this.manager.civilians.total,
      remainingTime: this.manager.countdown.remaining,
      currencyTotal: this.host.currency(),
    });
    this.debrief = debrief;
    this.host.persistSuccess(debrief);
    this.host.showSuccess(debrief);
  }

  private finishFailure(): void {
    this.phase = 'failure';
    this.manager.disposeGameplay();
    this.manager.escape.startGetaway();
    this.failureHold = 3.2;
    this.debrief = buildDebrief({
      success: false,
      intrudersStopped: this.manager.intruders.stoppedCount,
      treasureRecovered: this.manager.treasure.recovered,
      treasureTotal: this.manager.treasure.total,
      hqSecured: this.manager.objectives.hqSecured,
      civiliansEvacuated: this.manager.civilians.evacuated,
      civilianTotal: this.manager.civilians.total,
      remainingTime: 0,
      currencyTotal: this.host.currency(),
      reason: 'Escape timer reached 00:00 before the intruders were stopped.',
    });
  }
}
