import * as THREE from 'three';
import type { AudioEngine } from '../../core/AudioEngine';
import type { AABB } from '../../core/types';
import type { MaterialLibrary } from '../../gfx/Materials';
import { CivilianRescue, EVAC_ZONE } from './CivilianRescue';
import { EscapeVehicle } from './EscapeVehicle';
import { IntruderAI } from './IntruderAI';
import { MissionCountdown } from './MissionCountdown';
import { SecurityObjectives } from './SecurityObjectives';
import { TreasureInventory } from './TreasureInventory';
import type { IntruderActor, Mission01Hud } from './types';

export class Mission01Manager {
  countdown = new MissionCountdown();
  intruders: IntruderAI;
  civilians: CivilianRescue;
  treasure: TreasureInventory;
  objectives = new SecurityObjectives();
  escape: EscapeVehicle;
  gameplayActive = false;
  bonusToastShown = false;
  private audio: AudioEngine;
  private markers = new THREE.Group();
  private scene: THREE.Scene;

  constructor(
    scene: THREE.Scene,
    mats: MaterialLibrary,
    colliders: AABB[],
    audio: AudioEngine,
  ) {
    this.scene = scene;
    this.audio = audio;
    this.intruders = new IntruderAI(scene, mats, colliders);
    this.civilians = new CivilianRescue(scene, mats, colliders);
    this.treasure = new TreasureInventory(scene, mats);
    this.escape = new EscapeVehicle(scene, mats);
    this.markers.name = 'mission01-markers';
    this.buildMarkers(mats);
    this.scene.add(this.markers);
    this.markers.visible = false;
    this.escape.group.visible = false;
  }

  prepareCinematic(): void {
    this.gameplayActive = false;
    this.countdown.stop();
    this.objectives.reset();
    this.intruders.spawnPlanning();
    this.civilians.reset();
    this.treasure.reset();
    for (const actor of this.intruders.intruders) {
      this.treasure.attachToIntruder(actor.id, actor.name, actor.pos);
    }
    this.escape.reset();
    this.markers.visible = false;
    this.bonusToastShown = false;
  }

  beginGameplay(): void {
    this.intruders.deployForGameplay();
    for (const actor of this.intruders.intruders) this.treasure.followCarrier(actor.id, actor.pos);
    this.countdown.start(300);
    this.gameplayActive = true;
    this.markers.visible = true;
  }

  updateCinematic(dt: number, step: number): void {
    this.intruders.updateCinematic(dt, step);
  }

  updateGameplay(
    dt: number,
    targets: { pos: THREE.Vector3 }[],
    escort: THREE.Vector3 | null,
    fire: (from: IntruderActor, target: THREE.Vector3) => void,
  ): { failed: boolean; success: boolean; toast?: string } {
    if (!this.gameplayActive) return { failed: false, success: false };
    const tick = this.countdown.update(dt);
    if (tick.warn === 'minute' || tick.warn === 'half' || tick.warn === 'tick') {
      this.audio.timerWarn(this.countdown.remaining <= 30);
    }
    const flee = this.countdown.remaining < 80 || this.intruders.alive().some((i) => i.carryingTreasure && this.countdown.remaining < 140);
    this.intruders.update(dt, targets, this.countdown.remaining, flee, fire);
    for (const actor of this.intruders.alive()) this.treasure.followCarrier(actor.id, actor.pos);
    const evacuated = this.civilians.update(dt, escort);
    this.escape.update(dt);

    let toast: string | undefined;
    if (evacuated > 0) toast = `Civilian evacuated · ${this.civilians.evacuated} / ${this.civilians.total}`;
    if (this.civilians.allSaved && !this.bonusToastShown) {
      this.bonusToastShown = true;
      toast = 'Bonus: every civilian saved';
    }

    if (this.countdown.expired && !this.intruders.allStopped) {
      this.escape.startGetaway();
      return { failed: true, success: false, toast };
    }
    if (this.isSuccess()) return { failed: false, success: true, toast };
    return { failed: false, success: false, toast };
  }

  isSuccess(): boolean {
    return this.intruders.allStopped && this.treasure.allRecovered && this.objectives.hqSecured;
  }

  combatTargets(): IntruderActor[] {
    return this.intruders.alive();
  }

  stopIntruder(actor: IntruderActor): void {
    this.treasure.dropFrom(actor.id, actor.pos);
  }

  interact(pos: THREE.Vector3): string | null {
    const treasure = this.treasure.nearest(pos, 2.3);
    if (treasure && this.treasure.collect(treasure)) {
      this.audio.pickup();
      return `Treasure recovered · ${this.treasure.recovered} / ${this.treasure.total}`;
    }
    const civ = this.civilians.nearest(pos, 2.2);
    if (civ && !civ.evacuated) {
      const result = this.civilians.interact(civ);
      this.audio.radio();
      return result === 'rescued' ? `${civ.name} rescued — escort to the evacuation zone` : `${civ.name} is following`;
    }
    if (this.objectives.nearSecurity(pos)) {
      const threatsClear = !this.intruders.alive().some((i) => this.objectives.inSecurityArea(i.pos));
      if (!threatsClear) return 'Clear hostiles before securing the Security Area';
      if (this.objectives.trySecureSecurity(true)) {
        this.audio.pickup();
        return 'Security Area secured';
      }
      return 'Security Area already secure';
    }
    if (this.objectives.nearVault(pos)) {
      const threatsClear = !this.intruders.alive().some((i) => this.objectives.inVault(i.pos));
      if (!threatsClear) return 'Stop the vault threat before locking the terminal';
      if (this.objectives.trySecureVault(true)) {
        this.audio.pickup();
        return 'Underground Vault secured';
      }
      return 'Vault already locked down';
    }
    if (pos.distanceTo(EVAC_ZONE) < 5.2) return 'HQ Safe Evacuation Zone';
    return null;
  }

  prompt(pos: THREE.Vector3, interactGlyph: string): string {
    const treasure = this.treasure.nearest(pos, 2.3);
    if (treasure) return `${interactGlyph} Recover ${treasure.label}`;
    const civ = this.civilians.nearest(pos, 2.2);
    if (civ && !civ.evacuated) return `${interactGlyph} Rescue ${civ.name}`;
    if (this.objectives.nearSecurity(pos) && !this.objectives.securitySecured) return `${interactGlyph} Secure Security Console`;
    if (this.objectives.nearVault(pos) && !this.objectives.vaultSecured) return `${interactGlyph} Lock Vault Security Terminal`;
    return '';
  }

  hud(): Mission01Hud {
    const stopped = this.intruders.stoppedCount;
    let objective = 'Stop all four intruders';
    if (stopped >= 4 && !this.treasure.allRecovered) objective = 'Recover all stolen treasure';
    else if (stopped >= 4 && this.treasure.allRecovered && !this.objectives.securitySecured) objective = 'Secure the HQ Security Area';
    else if (this.objectives.securitySecured && !this.objectives.vaultSecured) objective = 'Secure the Underground Vault';
    else if (this.isSuccess()) objective = 'Headquarters secured';
    else if (this.countdown.remaining < 80) objective = 'Stop remaining intruders before they reach the getaway vehicle';

    return {
      timer: this.countdown.remaining,
      timerLabel: this.countdown.label(),
      urgency: this.countdown.urgency(),
      intrudersStopped: stopped,
      intruderTotal: 4,
      intruders: this.intruders.intruders.map((i) => ({
        id: i.id,
        name: i.name,
        role: i.role,
        health: i.health,
        maxHealth: i.maxHealth,
        status: i.status,
      })),
      civiliansRescued: this.civilians.evacuated,
      civilianTotal: this.civilians.total,
      civilians: this.civilians.civilians.map((c) => ({
        id: c.id,
        name: c.name,
        rescued: c.rescued,
        evacuated: c.evacuated,
      })),
      treasureRecovered: this.treasure.recovered,
      treasureTotal: this.treasure.total,
      securitySecured: this.objectives.securitySecured,
      vaultSecured: this.objectives.vaultSecured,
      hqSecured: this.objectives.hqSecured,
      objective,
      bonusCivilians: this.civilians.allSaved,
    };
  }

  debugCompleteObjectives(): void {
    this.intruders.forceStopAll();
    for (const actor of this.intruders.intruders) this.treasure.dropFrom(actor.id, actor.home);
    for (const item of this.treasure.items) this.treasure.collect(item);
    this.objectives.trySecureSecurity(true);
    this.objectives.trySecureVault(true);
    for (const civ of this.civilians.civilians) {
      civ.rescued = true;
      civ.evacuated = true;
      civ.following = false;
    }
    this.civilians.rescued = this.civilians.total;
    this.civilians.evacuated = this.civilians.total;
  }

  debugExpireTimer(): void {
    this.countdown.remaining = 0;
  }

  disposeGameplay(): void {
    this.gameplayActive = false;
    this.countdown.stop();
    this.markers.visible = false;
  }

  clearAll(): void {
    this.disposeGameplay();
    this.intruders.clear();
    this.civilians.clear();
    this.treasure.clear();
    this.escape.reset();
    this.escape.group.visible = false;
  }

  private buildMarkers(mats: MaterialLibrary): void {
    const evac = new THREE.Mesh(
      new THREE.RingGeometry(4.4, 5.2, 32),
      new THREE.MeshBasicMaterial({ color: 0x6dcaa0, side: THREE.DoubleSide, transparent: true, opacity: 0.7 }),
    );
    evac.rotation.x = -Math.PI / 2;
    evac.position.copy(EVAC_ZONE);
    evac.position.y = 0.08;
    const security = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.4, 0.4), mats.ledBlue);
    security.position.set(-12, -9.2, -40);
    const vault = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.4, 0.4), mats.gold);
    vault.position.set(0, -9.2, -52);
    this.markers.add(evac, security, vault);
  }
}
