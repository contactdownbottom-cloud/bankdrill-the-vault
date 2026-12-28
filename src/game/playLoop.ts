import * as THREE from 'three';
import { animateHumanoid, attachWeapon, createWeaponMesh, setMask } from '../characters/Humanoid';
import type { AudioEngine } from '../core/AudioEngine';
import type { InputManager, PlayerInput } from '../core/Input';
import { unlockAchievement, writeSave } from '../core/Save';
import { currencyForMissionRank, rankFromMissionScore, type MissionResult } from '../core/Progression';
import { WEAPONS, type AABB, type AnimState, type CoverPoint, type GameMode, type GameScreen, type Interactable, type MissionDef, type SaveData } from '../core/types';
import type { EffectsPool } from '../combat/Effects';
import type { MaterialLibrary } from '../gfx/Materials';
import type { RendererBackendInfo } from '../gfx/RendererBackend';
import type { Mission01GameMode } from '../missions/mission01/Mission01GameMode';
import type { Mission01Manager } from '../missions/mission01/Mission01Manager';
import type { IntruderActor } from '../missions/mission01/types';
import type { PhysicsWorld } from '../physics/PhysicsWorld';
import type { Minimap } from '../ui/Minimap';
import type { UI } from '../ui/UI';
import type { ArmoredVehicle } from '../vehicle/Vehicle';
import { groundHeight } from '../world/World';
import type { WeatherSystem } from '../world/Weather';
import type { WorldStreamingManager } from '../world/WorldStreamingManager';
import { nearBoundary } from '../world/layout';
import type { BankdrillCameraSystem, CameraGameplayContext } from './BankdrillCameraSystem';
import type { Actor, Enemy } from './actors';
import { finishReload, raySphere, wheelPick } from './combatMath';
import { toggleVehicle } from './vehicleControl';

export interface GamePlayHost {
  players: Actor[];
  partner: Actor | null;
  enemies: Enemy[];
  vehicle: ArmoredVehicle;
  cameras: BankdrillCameraSystem[];
  physics: PhysicsWorld;
  world: { colliders: AABB[]; covers: CoverPoint[]; interactables: Interactable[] };
  mats: MaterialLibrary;
  audio: AudioEngine;
  input: InputManager;
  ui: UI;
  minimap: Minimap;
  effects: EffectsPool;
  save: SaveData;
  mission: MissionDef | null;
  mission01: Mission01GameMode | null;
  mission01Manager: Mission01Manager | null;
  mode: GameMode;
  freeRoam: boolean;
  missionTimer: number;
  wave: number;
  score: number;
  rescued: number;
  goldRecovered: number;
  nodes: number;
  crates: number;
  patrolDone: boolean;
  extractHold: number;
  vaultOpen: boolean;
  hitMarker: number;
  fps: number;
  frameMs: number;
  weather: WeatherSystem;
  streaming: WorldStreamingManager;
  rendererInfo: RendererBackendInfo;
  lastCompletedMission: number;
  lastFailedMission: number;
  screen: GameScreen;
  moveForward: THREE.Vector3;
  moveRight: THREE.Vector3;
  moveWish: THREE.Vector3;
  shotOrigin: THREE.Vector3;
  shotDir: THREE.Vector3;
  shotEnd: THREE.Vector3;
  shotMuzzle: THREE.Vector3;
  sphereCenter: THREE.Vector3;
  shotPellet: THREE.Vector3;
  containActor: (pos: THREE.Vector3, radius: number) => void;
  spawnWave: () => void;
}

export function updatePlayer(game: GamePlayHost, actor: Actor, input: PlayerInput, cam: BankdrillCameraSystem, dt: number): void {
    actor.animTime += dt;
    actor.hitFlash = Math.max(0, actor.hitFlash - dt);
    actor.actionHold = Math.max(0, actor.actionHold - dt);
    actor.ability = Math.min(1, actor.ability + dt * 0.08);
    actor.abilityActive = Math.max(0, actor.abilityActive - dt);
    const weapon = actor.weapons[actor.slot];
    weapon.cooldown = Math.max(0, weapon.cooldown - dt);
    if (weapon.reloading > 0) {
      weapon.reloading -= dt;
      actor.anim = 'reload';
      if (weapon.reloading <= 0) finishReload(weapon);
    }

    if (actor.downed) {
      actor.anim = 'downed';
      actor.revive += dt * 0.08;
      tryRevive(game, actor, dt);
      syncActor(game, actor);
      updateActorCamera(game, actor, cam, input, dt, false);
      return;
    }

    if (input.vehicle) toggleVehicle(game, actor);
    if (actor.inVehicle) {
      actor.anim = 'drive';
      actor.pos.copy(game.vehicle.position);
      actor.rig.root.visible = false;
      if (game.partner && actor.index === 0) game.partner.rig.root.visible = false;
      if (input.cameraMode || input.cinematicDrive) cam.toggleCinematicDriving();
      updateActorCamera(game, actor, cam, input, dt, false);
      return;
    }
    actor.rig.root.visible = cam.state.activeMode !== 'firstPerson';

    if (input.cameraMode) cam.cycleMode();
    if (input.shoulder) cam.swapShoulder();
    if (input.wheel) {
      const pick = wheelPick(input);
      if (pick >= 0) switchWeapon(game, actor, pick);
    } else if (input.weaponSlot) switchWeapon(game, actor, input.weaponSlot - 1);
    else if (input.switchWeapon || input.scroll) switchWeapon(game, actor, (actor.slot + (input.scroll || 1) + actor.weapons.length) % actor.weapons.length);

    if (input.ability) activateAbility(game, actor);
    if (input.reload) startReload(game, actor);
    if (input.crouch) actor.crouch = !actor.crouch;
    actor.aiming = input.aim;
    actor.sprint = input.sprint && !actor.crouch && !actor.aiming;

    const speed = actor.sprint ? 8.4 : actor.crouch ? 2.4 : actor.aiming ? 3.2 : 5.1;
    const focusMul = actor.character === 'guardOne' && actor.abilityActive > 0 ? 1.15 : 1;
    const forward = game.moveForward.set(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw));
    const right = game.moveRight.set(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw));
    const wish = game.moveWish.set(0, 0, 0);
    wish.addScaledVector(forward, -input.moveY);
    wish.addScaledVector(right, input.moveX);
    if (wish.lengthSq() > 1) wish.normalize();
    actor.vel.x = wish.x * speed * focusMul;
    actor.vel.z = wish.z * speed * focusMul;
    if (wish.lengthSq() > 0.01) actor.yaw = Math.atan2(wish.x, wish.z);

    if (input.jump && actor.grounded) {
      actor.vel.y = nearMantle(game, actor) ? 6.4 : 7.2;
      actor.grounded = false;
      if (nearMantle(game, actor)) {
        actor.actionAnim = 'mantle';
        actor.actionHold = 0.45;
      }
    }
    actor.vel.y -= 18 * dt;
    const height = actor.crouch ? 1.2 : 1.75;
    game.physics.applyMotion(`player-${actor.index}`, actor.pos, actor.vel, dt, 0.38, height, game.world.colliders);
    game.containActor(actor.pos, 0.5);
    const gy = groundHeight(actor.pos.x, actor.pos.z, actor.pos.y);
    if (actor.pos.y <= gy) {
      actor.pos.y = gy;
      actor.vel.y = 0;
      actor.grounded = true;
    } else actor.grounded = false;

    if (actor.actionHold > 0) actor.anim = actor.actionAnim;
    else if (!actor.grounded && nearMantle(game, actor)) actor.anim = actor.actionAnim === 'mantle' ? 'mantle' : 'climb';
    else if (!actor.grounded) actor.anim = 'jump';
    else if (actor.hitFlash > 0) actor.anim = 'hit';
    else if (weapon.reloading > 0) actor.anim = 'reload';
    else if (input.fire) actor.anim = 'fire';
    else if (actor.crouch && actor.aiming && nearMantle(game, actor)) actor.anim = 'peek';
    else if (actor.aiming) actor.anim = 'aim';
    else if (actor.crouch && nearMantle(game, actor)) actor.anim = 'cover';
    else if (actor.crouch) actor.anim = 'crouch';
    else if (actor.sprint && wish.lengthSq() > 0.1) actor.anim = 'sprint';
    else if (wish.lengthSq() > 0.1) actor.anim = 'walk';
    else actor.anim = 'idle';

    if (wish.lengthSq() > 0.1 && actor.grounded) {
      actor.footTimer -= dt;
      if (actor.footTimer <= 0) {
        game.audio.footstep(actor.sprint);
        actor.footTimer = actor.sprint ? 0.28 : 0.42;
      }
    }

    if (input.melee) melee(game, actor);
    if (!input.fire) actor.fireHeld = false;
    if (input.fire && weapon.reloading <= 0) tryFire(game, actor, cam);
    if (input.interact) tryInteract(game, actor);

    syncActor(game, actor);
    if (cam.state.activeMode === 'firstPerson') actor.rig.root.visible = false;
    updateActorCamera(game, actor, cam, input, dt, actor.aiming);
  }

export function updateActorCamera(game: GamePlayHost, actor: Actor, cam: BankdrillCameraSystem, input: PlayerInput, dt: number, aiming: boolean): void {
    const speed = Math.hypot(actor.vel.x, actor.vel.z);
    const ctx: CameraGameplayContext = {
      sprinting: actor.sprint,
      walking: speed > 0.4 && speed < 5.4 && !actor.sprint,
      running: speed >= 5.4 && !actor.sprint,
      crouching: actor.crouch,
      grounded: actor.grounded,
      jumping: !actor.grounded && actor.vel.y > 0.4,
      climbing: actor.anim === 'climb',
      melee: actor.anim === 'melee',
      combat: actor.anim === 'fire' || actor.anim === 'aim' || actor.anim === 'melee',
      inVehicle: actor.inVehicle,
      vehicleYaw: game.vehicle.yaw,
      vehicleSpeed: game.vehicle.speed,
      cinematic: false,
      characterHeight: actor.crouch ? 1.2 : 1.75,
    };
    const target = actor.inVehicle ? game.vehicle.position : actor.pos;
    cam.update(dt, target, input.lookX, input.lookY, aiming, game.world.colliders, ctx);
  }

export function switchWeapon(game: GamePlayHost, actor: Actor, slot: number): void {
    actor.slot = THREE.MathUtils.clamp(slot, 0, actor.weapons.length - 1);
    attachWeapon(actor.rig, createWeaponMesh(actor.weapons[actor.slot].id, game.mats));
  }

export function startReload(game: GamePlayHost, actor: Actor): void {
    const w = actor.weapons[actor.slot];
    const def = WEAPONS[w.id];
    if (w.reloading > 0 || w.mag >= def.magSize || w.reserve <= 0) return;
    w.reloading = def.reloadTime;
    game.audio.reload();
  }

export function tryFire(game: GamePlayHost, actor: Actor, cam: BankdrillCameraSystem): void {
    if (actor.character === 'civilianMan' || actor.character === 'civilianWoman') return;
    const w = actor.weapons[actor.slot];
    const def = WEAPONS[w.id];
    if (w.cooldown > 0 || w.mag <= 0) {
      if (w.mag <= 0) startReload(game, actor);
      return;
    }
    if (!def.automatic && actor.fireHeld) return;
    actor.fireHeld = true;
    w.mag -= 1;
    w.cooldown = 1 / def.fireRate;
    const spread = actor.aiming ? def.adsSpread : def.spread;
    const focus = actor.character === 'guardOne' && actor.abilityActive > 0 ? 0.45 : 1;
    const origin = game.shotOrigin.copy(cam.camera.position);
    const dir = game.shotDir.copy(cam.aimDirection());
    game.audio.gunshot(def.damage > 40 || def.pellets > 1);
    game.input.rumble(actor.index, 0.25, 0.5, 60);
    cam.addRecoil(def.recoil);
    cam.addTrauma(0.08);
    const muzzle = game.shotMuzzle.copy(actor.pos);
    muzzle.y += actor.crouch ? 1.1 : 1.45;
    game.effects.muzzle(muzzle);

    for (let p = 0; p < def.pellets; p++) {
      const shot = game.shotPellet.copy(dir);
      shot.x += (Math.random() - 0.5) * spread * focus;
      shot.y += (Math.random() - 0.5) * spread * focus;
      shot.z += (Math.random() - 0.5) * spread * focus;
      shot.normalize();
      hitscan(game, origin, shot, def.range, def.damage, actor);
    }
  }

export function hitscan(game: GamePlayHost, origin: THREE.Vector3, dir: THREE.Vector3, range: number, damage: number, source: Actor | null): void {
    let best = range;
    let hitEnemy: Enemy | null = null;
    let hitActor: Actor | null = null;
    for (const e of game.enemies) {
      if (!e.alive) continue;
      const t = raySphere(origin, dir, game.sphereCenter.copy(e.pos).setY(e.pos.y + 1.1), 0.55);
      if (t !== null && t < best) {
        best = t;
        hitEnemy = e;
        hitActor = null;
      }
    }
    let hitIntruder: IntruderActor | null = null;
    if (game.mission01?.inGameplay && game.mission01Manager) {
      for (const intruder of game.mission01Manager.combatTargets()) {
        const t = raySphere(origin, dir, game.sphereCenter.copy(intruder.pos).setY(intruder.pos.y + 1.1), 0.55);
        if (t !== null && t < best) {
          best = t;
          hitIntruder = intruder;
          hitEnemy = null;
          hitActor = null;
        }
      }
    }
    const victims = [...game.players, ...(game.partner ? [game.partner] : [])];
    if (!source) {
      for (const a of victims) {
        const t = raySphere(origin, dir, game.sphereCenter.copy(a.pos).setY(a.pos.y + 1.1), 0.5);
        if (t !== null && t < best) {
          best = t;
          hitActor = a;
          hitEnemy = null;
        }
      }
    }
    const end = game.shotEnd.copy(origin).addScaledVector(dir, best);
    game.effects.tracer(origin, end);
    if (hitIntruder && game.mission01Manager) {
      const bonus = source?.character === 'guardTwo' && source.abilityActive > 0 ? 1.35 : 1;
      const stopped = game.mission01Manager.intruders.damage(hitIntruder, damage * bonus);
      game.hitMarker = 0.12;
      game.audio.hit();
      game.effects.impact(end, dir.clone().negate());
      if (stopped) {
        game.mission01Manager.stopIntruder(hitIntruder);
        game.score += 400;
        game.ui.toast(`${hitIntruder.name} stopped · ${game.mission01Manager.intruders.stoppedCount}/4 Intruders Stopped`);
      }
    } else if (hitEnemy) {
      const bonus = source?.character === 'guardTwo' && source.abilityActive > 0 ? 1.35 : 1;
      hitEnemy.health -= damage * bonus;
      game.hitMarker = 0.12;
      game.audio.hit();
      game.effects.impact(end, dir.clone().negate());
      if (hitEnemy.health <= 0) killEnemy(game, hitEnemy);
    } else if (hitActor) {
      damageActor(game, hitActor, damage * 0.55);
      game.effects.impact(end, dir.clone().negate());
    } else if (best < range) {
      game.effects.impact(end, new THREE.Vector3(0, 1, 0));
    }
  }

export function killEnemy(game: GamePlayHost, enemy: Enemy): void {
    enemy.alive = false;
    enemy.state = 'dead';
    enemy.rig.root.visible = false;
    game.score += enemy.kind === 'boss' ? 500 : 100;
  }

export function damageActor(game: GamePlayHost, actor: Actor, amount: number): void {
    if (actor.downed) return;
    const shield = actor.character === 'guardTwo' && actor.abilityActive > 0 ? 0.35 : 1;
    let dmg = amount * shield;
    if (actor.armor > 0) {
      const absorb = Math.min(actor.armor, dmg * 0.6);
      actor.armor -= absorb;
      dmg -= absorb;
    }
    actor.health -= dmg;
    actor.hitFlash = 0.2;
    actor.anim = 'hit';
    game.cameras[actor.index]?.addTrauma(0.28);
    game.input.rumble(actor.index, 0.6, 0.3, 120);
    if (actor.health <= 0) {
      actor.health = 0;
      actor.downed = true;
      actor.revive = 0;
    }
  }

export function melee(game: GamePlayHost, actor: Actor): void {
    actor.anim = 'melee';
    actor.actionAnim = 'melee';
    actor.actionHold = 0.48;
    game.cameras[actor.index]?.addTrauma(0.22);
    game.input.rumble(actor.index, 0.45, 0.35, 90);
    for (const e of game.enemies) {
      if (!e.alive) continue;
      if (e.pos.distanceTo(actor.pos) < 2.1) {
        e.health -= 45;
        if (e.health <= 0) killEnemy(game, e);
      }
    }
    if (game.mission01?.inGameplay && game.mission01Manager) {
      for (const intruder of game.mission01Manager.combatTargets()) {
        if (intruder.pos.distanceTo(actor.pos) < 2.1) {
          const stopped = game.mission01Manager.intruders.damage(intruder, 45);
          if (stopped) {
            game.mission01Manager.stopIntruder(intruder);
            game.score += 400;
          }
        }
      }
    }
  }

export function activateAbility(game: GamePlayHost, actor: Actor): void {
    if (actor.character !== 'guardOne' && actor.character !== 'guardTwo') return;
    if (actor.ability < 1) return;
    actor.ability = 0;
    if (actor.character === 'guardOne') {
      actor.abilityActive = 3.2;
      const dash = new THREE.Vector3(-Math.sin(actor.yaw), 0, -Math.cos(actor.yaw));
      const dashDt = 1 / 60;
      dash.multiplyScalar(4.5 / dashDt);
      game.physics.applyMotion(`player-${actor.index}`, actor.pos, dash, dashDt, 0.38, 1.75, game.world.colliders);
    } else {
      actor.abilityActive = 4.5;
    }
    game.ui.toast(actor.character === 'guardOne' ? 'Precision Focus / Tactical Dash' : 'Ballistic Shield / Heavy Suppression');
  }

export function holdAction(_game: GamePlayHost, actor: Actor, anim: AnimState, seconds = 0.7): void {
    actor.anim = anim;
    actor.actionAnim = anim;
    actor.actionHold = seconds;
  }

export function tryInteract(game: GamePlayHost, actor: Actor): void {
    if (game.mission01?.inGameplay && game.mission01Manager) {
      const handled = game.mission01Manager.interact(actor.pos);
      if (handled) {
        game.ui.toast(handled);
        const rescue = /rescued|following|Civilian/i.test(handled);
        const hack = /Security|Vault|terminal|secured/i.test(handled);
        holdAction(game, actor, rescue ? 'rescue' : hack ? 'hack' : 'interact');
        return;
      }
    }
    let best = null as (typeof game.world.interactables)[0] | null;
    let bestD = 999;
    for (const it of game.world.interactables) {
      const d = Math.hypot(actor.pos.x - it.x, actor.pos.z - it.z) + Math.abs(actor.pos.y - it.y) * 0.6;
      if (d < it.radius && d < bestD) {
        best = it;
        bestD = d;
      }
    }
    if (!best) {
      if (actor.pos.distanceTo(game.vehicle.position) < 3.2) toggleVehicle(game, actor);
      return;
    }
    holdAction(game, actor, best.kind === 'civilian' || best.kind === 'vip' ? 'rescue' : best.kind === 'terminal' || best.kind === 'vault' ? 'hack' : 'interact');
    if (game.mission01?.inGameplay && best.kind !== 'elevator' && best.kind !== 'door' && best.kind !== 'vault') return;
    if (best.id.startsWith('m1-') && !game.mission01?.inGameplay) return;
    if (best.kind === 'elevator') {
      const floors = [0, 6, 12, 18, 42, -10];
      const idx = floors.findIndex((f) => Math.abs(actor.pos.y - f) < 1.2);
      const next = floors[(Math.max(0, idx) + 1) % floors.length];
      actor.pos.set(13.2, next === -10 ? -10 : next, next === -10 ? -30 : -46);
      game.physics.place(`player-${actor.index}`, actor.pos, 0.38, 1.75);
      game.ui.toast(next === -10 ? 'Vault Level' : `Floor ${next}`);
    } else if (best.id === 'stairs-vault') {
      actor.pos.set(0, -10, -28);
      game.physics.place(`player-${actor.index}`, actor.pos, 0.38, 1.75);
    } else if (best.id === 'stairs-up') {
      actor.pos.set(0, 0, -50);
      game.physics.place(`player-${actor.index}`, actor.pos, 0.38, 1.75);
    } else if (best.kind === 'vault') {
      game.vaultOpen = !game.vaultOpen;
    } else if (best.kind === 'civilian' || best.kind === 'vip') {
      if (!best.used) {
        best.used = true;
        game.rescued += 1;
        game.score += 150;
        game.ui.toast('Civilian secured');
      }
    } else if (best.kind === 'gold' || best.kind === 'crate') {
      if (!best.used) {
        best.used = true;
        if (best.kind === 'gold') game.goldRecovered += 1;
        else game.crates += 1;
        game.score += 120;
        game.ui.toast(best.label);
      }
    } else if (best.kind === 'terminal') {
      if (!best.used) {
        best.used = true;
        game.nodes += 1;
        game.score += 80;
        game.ui.toast('System restored');
      }
    } else if (best.kind === 'extract') {
      game.patrolDone = true;
    }
  }

export function updatePartner(game: GamePlayHost, partner: Actor, dt: number): void {
    const player = game.players[0];
    if (!player) return;
    partner.rig.root.visible = !player.inVehicle;
    if (player.downed && partner.pos.distanceTo(player.pos) < 2.2) {
      player.revive += dt * 0.45;
      partner.anim = 'revive';
      if (player.revive >= 1) {
        player.downed = false;
        player.health = Math.round(player.maxHealth * 0.45);
      }
    } else {
      const target = nearestCombatant(game, partner.pos) ?? player;
      const dest = 'pos' in target ? target.pos : player.pos;
      const to = dest.clone().sub(partner.pos);
      to.y = 0;
      const dist = to.length();
      if (player.pos.distanceTo(partner.pos) > 7 && dist > 10) {
        to.copy(player.pos).sub(partner.pos);
        to.y = 0;
      }
      if (to.length() > 2.2) {
        to.normalize();
        partner.yaw = Math.atan2(to.x, to.z);
        partner.anim = 'walk';
        const vel = to.multiplyScalar(4.4);
        vel.y = 0;
        game.physics.applyMotion('partner', partner.pos, vel, dt, 0.38, 1.75, game.world.colliders);
      } else partner.anim = 'aim';
      partner.pos.y = groundHeight(partner.pos.x, partner.pos.z, partner.pos.y);
      game.physics.place('partner', partner.pos, 0.38, 1.75);
      game.containActor(partner.pos, 0.5);
      const enemy = nearestCombatant(game, partner.pos);
      if (enemy && partner.pos.distanceTo(enemy.pos) < 28) {
        partner.anim = 'fire';
        const origin = partner.pos.clone().add(new THREE.Vector3(0, 1.4, 0));
        const dir = enemy.pos.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(origin).normalize();
        if (Math.random() < dt * 3.2) hitscan(game, origin, dir, 40, 16, partner);
      }
    }
    partner.animTime += dt;
    syncActor(game, partner);
  }

export function tryRevive(game: GamePlayHost, actor: Actor, dt: number): void {
    const helpers = [...game.players, ...(game.partner ? [game.partner] : [])].filter((a) => a !== actor && !a.downed);
    for (const h of helpers) {
      if (h.pos.distanceTo(actor.pos) < 2.2) {
        h.anim = 'revive';
        h.actionAnim = 'revive';
        h.actionHold = 0.2;
        actor.revive += dt * 0.4;
        if (actor.revive >= 1) {
          actor.downed = false;
          actor.health = Math.round(actor.maxHealth * 0.5);
        }
      }
    }
    if (actor.revive > 8) {
      actor.downed = false;
      actor.health = Math.round(actor.maxHealth * 0.4);
      const spawn = game.mission?.spawn ?? { x: 0, y: 0, z: 8 };
      actor.pos.set(spawn.x, spawn.y, spawn.z);
      game.physics.place(`player-${actor.index}`, actor.pos, 0.38, 1.75);
    }
  }

export function nearestEnemy(game: GamePlayHost, from: THREE.Vector3): Enemy | null {
    let best: Enemy | null = null;
    let d = 999;
    for (const e of game.enemies) {
      if (!e.alive) continue;
      const dist = e.pos.distanceTo(from);
      if (dist < d) {
        d = dist;
        best = e;
      }
    }
    return best;
  }

export function nearestCombatant(game: GamePlayHost, from: THREE.Vector3): { pos: THREE.Vector3 } | null {
    if (game.mission01?.inGameplay && game.mission01Manager) {
      let best: IntruderActor | null = null;
      let d = 999;
      for (const intruder of game.mission01Manager.combatTargets()) {
        const dist = intruder.pos.distanceTo(from);
        if (dist < d) {
          d = dist;
          best = intruder;
        }
      }
      if (best) return best;
    }
    return nearestEnemy(game, from);
  }

export function updateEnemies(game: GamePlayHost, dt: number): void {
    const targets = [...game.players, ...(game.partner ? [game.partner] : [])].filter((a) => !a.downed);
    if (!targets.length) return;
    for (const e of game.enemies) {
      if (!e.alive) continue;
      let target = targets[0];
      let best = target.pos.distanceTo(e.pos);
      for (const t of targets) {
        const d = t.pos.distanceTo(e.pos);
        if (d < best) {
          best = d;
          target = t;
        }
      }
      const see = best < (e.kind === 'sniper' ? 55 : 32);
      if (see) e.state = 'attack';
      else e.state = 'seek';
      const dest = e.state === 'attack' && best < 10 ? e.pos : target.pos;
      const dir = dest.clone().sub(e.pos);
      dir.y = 0;
      if (dir.length() > 1.6) {
        dir.normalize();
        const spd = e.kind === 'heavy' || e.kind === 'boss' ? 2.6 : e.kind === 'sniper' ? 2.2 : 3.5;
        e.yaw = Math.atan2(dir.x, dir.z);
        const vel = dir.multiplyScalar(spd);
        vel.y = 0;
        game.physics.applyMotion(`enemy-${game.enemies.indexOf(e)}`, e.pos, vel, dt, 0.4, 1.75, game.world.colliders);
      }
      e.pos.y = groundHeight(e.pos.x, e.pos.z, e.pos.y);
      game.physics.place(`enemy-${game.enemies.indexOf(e)}`, e.pos, 0.4, 1.75);
      game.containActor(e.pos, 0.5);
      e.fireCd -= dt;
      if (see && e.fireCd <= 0 && best < (e.kind === 'sniper' ? 60 : 28)) {
        e.fireCd = e.kind === 'sniper' ? 1.8 : e.kind === 'boss' ? 0.35 : 0.7;
        const origin = e.pos.clone().add(new THREE.Vector3(0, 1.4, 0));
        const aim = target.pos.clone().add(new THREE.Vector3(0, 1.2, 0)).sub(origin).normalize();
        aim.x += (Math.random() - 0.5) * 0.06;
        aim.z += (Math.random() - 0.5) * 0.06;
        const dmg = e.kind === 'boss' ? 16 : e.kind === 'sniper' ? 22 : e.kind === 'heavy' ? 12 : 9;
        hitscan(game, origin, aim, 70, dmg, null);
        game.audio.gunshot(e.kind === 'sniper' || e.kind === 'boss');
      }
      e.rig.root.position.copy(e.pos);
      e.rig.root.rotation.y = e.yaw;
      animateHumanoid(e.rig, see ? 'aim' : 'walk', performance.now() / 1000, 3, 0);
    }
  }

export function updateMission(game: GamePlayHost, dt: number): void {
    game.hitMarker = Math.max(0, game.hitMarker - dt);
    if (game.freeRoam || !game.mission) return;
    game.missionTimer -= dt;
    const alive = game.enemies.filter((e) => e.alive).length;
    if (alive === 0 && game.wave < game.mission.waves) game.spawnWave();

    if (game.mission.id === 4 && game.rescued > 0) game.extractHold += dt;

    const wavesDone = game.wave >= game.mission.waves && alive === 0;
    const rescueOk = game.rescued >= game.mission.rescueCivilians;
    const goldOk = game.goldRecovered >= game.mission.recoverGold;
    const nodesOk = game.mission.id !== 3 && game.mission.id !== 7 ? true : game.nodes >= 3;
    const cratesOk = game.mission.id !== 6 ? true : game.crates >= 3;
    const patrolOk = !game.mission.vehiclePatrol || game.patrolDone;
    const extractOk = game.mission.id !== 4 || game.extractHold >= 30;

    if (wavesDone && rescueOk && goldOk && nodesOk && cratesOk && patrolOk && extractOk) completeMission(game, );
    if (game.missionTimer <= 0) failMission(game, 'The countdown expired.');
    if (game.players.every((p) => p.downed) && (!game.partner || game.partner.downed)) failMission(game, 'The defense team is down.');
  }

export function completeMission(game: GamePlayHost): void {
    if (!game.mission) return;
    const id = game.mission.id;
    if (!game.save.campaignCompleted.includes(id)) game.save.campaignCompleted.push(id);
    game.save.campaignUnlocked = Math.max(game.save.campaignUnlocked, Math.min(10, id + 1));
    const finalScore = game.score + Math.floor(game.missionTimer);
    const rank = rankFromMissionScore(finalScore, game.missionTimer, game.mission.timeLimit);
    const awarded = currencyForMissionRank(rank, finalScore);
    game.save.scores[game.mission.key] = Math.max(game.save.scores[game.mission.key] ?? 0, finalScore);
    game.save.missionRanks[game.mission.key] = rank;
    game.save.currency += awarded;
    game.save.lastMissionId = id;
    game.lastCompletedMission = id;
    unlockAchievement(game.save, `mission-${id}`);
    const campaignDone = game.save.campaignCompleted.length >= 10;
    if (campaignDone) unlockAchievement(game.save, 'vault-legend');
    writeSave(game.save);
    const result: MissionResult = {
      success: true,
      missionId: id,
      title: game.mission.title,
      location: game.mission.location,
      score: finalScore,
      rank,
      currencyAwarded: awarded,
      currencyTotal: game.save.currency,
      remainingTime: game.missionTimer,
      rescued: game.rescued,
      goldRecovered: game.goldRecovered,
      wavesCleared: game.wave,
      waveTotal: game.mission.waves,
      lines: [
        { label: 'Combat Score', value: game.score },
        { label: 'Time Bonus', value: Math.floor(game.missionTimer) },
        { label: 'Civilian Rescues', value: game.rescued * 150 },
        { label: 'Treasure / Objective', value: (game.goldRecovered + game.nodes + game.crates) * 120 },
      ],
      unlockedNext: id < 10 ? id + 1 : null,
      campaignComplete: campaignDone,
    };
    game.mission = null;
    game.input.exitLock();
    if (campaignDone) {
      game.screen = 'campaignComplete';
      game.ui.setCampaignComplete();
      game.ui.show('campaign-complete');
      return;
    }
    game.screen = 'missionComplete';
    game.ui.setMissionResult(result);
    game.ui.show('complete');
  }

export function failMission(game: GamePlayHost, reason: string): void {
    game.lastFailedMission = game.mission?.id ?? 1;
    game.screen = 'missionFailed';
    game.ui.setFailed(reason);
    game.ui.show('failed');
    game.input.exitLock();
    game.mission = null;
  }

export function updateHud(game: GamePlayHost): void {
    const p = game.players[0];
    if (!p) return;
    const w = p.weapons[p.slot];
    const prompt = currentPrompt(game, p);
    game.ui.setWheel(game.input.sample(0, game.mode === 'coop').wheel, w.id);
    game.ui.updateHud({
      health: p.health,
      maxHealth: p.maxHealth,
      armor: p.armor,
      maxArmor: p.maxArmor,
      ability: p.ability * 100,
      abilityName: p.character === 'guardOne' ? 'Precision Focus' : p.character === 'guardTwo' ? 'Shield Overdrive' : 'Free Roam',
      weapon: p.character === 'civilianMan' || p.character === 'civilianWoman' ? 'Unarmed' : WEAPONS[w.id].name,
      weaponId: w.id,
      mag: w.mag,
      reserve: w.reserve,
      mission: game.freeRoam ? 'Free Roam — Rochester HQ' : game.mission?.title ?? 'Standby',
      objective: currentObjective(game, ),
      timer: game.freeRoam ? 0 : Math.max(0, game.missionTimer),
      prompt,
      fps: game.fps,
      frameMs: game.fps > 0 ? 1000 / game.fps : game.frameMs,
      weather: game.weather.kind,
      timeName: game.weather.timeName(),
      hit: game.hitMarker > 0,
      ads: p.aiming,
      downed: p.downed,
      score: game.score,
      currency: game.save.currency,
      glyphs: game.input.glyphs(0),
      cameraLabel: game.cameras[0]?.hudLabel() ?? 'Standard Third-Person · Right Shoulder',
      cameraLabelP2: game.cameras[1]?.hudLabel() ?? '',
      backend: `${game.physics.backend === 'rapier' ? 'Rapier' : 'AABB'} · ${game.rendererInfo.backend === 'webgl2' ? 'WebGL 2' : 'WebGL'}`,
      perf: game.save.graphics.showPerf
        ? `${game.streaming.stats.activeChunks}/${game.streaming.stats.totalChunks} chunks · ${game.streaming.stats.drawCalls} draws`
        : '',
      coop: game.mode === 'coop',
      character: p.character,
      partnerCharacter: game.freeRoam ? null : ((game.players[1] ?? game.partner)?.character ?? (p.character === 'guardOne' ? 'guardTwo' : 'guardOne')),
      p2: game.players[1]
        ? {
            health: game.players[1].health,
            armor: game.players[1].armor,
            weapon: WEAPONS[game.players[1].weapons[game.players[1].slot].id].name,
            mag: game.players[1].weapons[game.players[1].slot].mag,
            reserve: game.players[1].weapons[game.players[1].slot].reserve,
            ability: game.players[1].ability * 100,
          }
        : undefined,
    });
    game.ui.updateMission01Hud(game.mission01?.inGameplay && game.mission01Manager ? game.mission01Manager.hud() : null);
    const objectives = game.mission01?.inGameplay && game.mission01Manager
      ? [
          { x: 0, z: -40, label: 'HQ' },
          { x: -12, z: -40, label: 'Security' },
          { x: 0, z: -58, label: 'Vault' },
          { x: 0, z: -16, label: 'Evac' },
          ...game.mission01Manager.intruders.intruders
            .filter((i) => i.alive)
            .map((i) => ({ x: i.pos.x, z: i.pos.z, label: i.name })),
        ]
      : [];
    game.minimap.draw(
      { x: p.inVehicle ? game.vehicle.position.x : p.pos.x, z: p.inVehicle ? game.vehicle.position.z : p.pos.z, yaw: p.inVehicle ? game.vehicle.yaw : p.yaw },
      p.pos.y,
      objectives,
      nearBoundary(p.pos.x, p.pos.z),
    );
  }

export function currentObjective(game: GamePlayHost): string {
    if (game.freeRoam) return 'Explore HQ, vault, rooftop, streets, and the armored SUV.';
    if (game.mission01?.inGameplay && game.mission01Manager) return game.mission01Manager.hud().objective;
    if (!game.mission) return '';
    const alive = game.enemies.filter((e) => e.alive).length;
    return `${game.mission.objectives[0]} · Wave ${game.wave}/${game.mission.waves} · Hostiles ${alive}`;
  }

export function currentPrompt(game: GamePlayHost, actor: Actor): string {
    if (actor.inVehicle) return `${game.input.glyphs(actor.index).vehicle} Exit vehicle`;
    if (actor.pos.distanceTo(game.vehicle.position) < 3.4) return `${game.input.glyphs(actor.index).vehicle} Enter armored SUV`;
    if (game.mission01?.inGameplay && game.mission01Manager) {
      const m1 = game.mission01Manager.prompt(actor.pos, game.input.glyphs(actor.index).interact);
      if (m1) return m1;
    }
    for (const it of game.world.interactables) {
      const d = Math.hypot(actor.pos.x - it.x, actor.pos.z - it.z);
      if (d < it.radius && Math.abs(actor.pos.y - it.y) < 2.4 && !it.used) {
        return `${game.input.glyphs(actor.index).interact} ${it.label}`;
      }
    }
    if (actor.downed) return 'Downed — wait for revive';
    return '';
  }

export function nearMantle(game: GamePlayHost, actor: Actor): boolean {
    return game.world.covers.some((c) => Math.hypot(actor.pos.x - c.x, actor.pos.z - c.z) < 1.1);
  }

export function syncActor(game: GamePlayHost, actor: Actor): void {
    actor.rig.root.position.copy(actor.pos);
    actor.rig.root.rotation.y = actor.yaw;
    if (actor.character === 'guardOne' || actor.character === 'guardTwo') {
      setMask(actor.rig, game.save.loadouts[actor.character].maskOn, actor.character);
    }
    animateHumanoid(actor.rig, actor.anim, actor.animTime, actor.vel.length(), actor.aiming ? -0.1 : 0);
  }
