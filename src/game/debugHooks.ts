import * as THREE from 'three';
import type { PlayerInput } from '../core/Input';
import type { Actor } from './actors';
import { updateActorCamera } from './playLoop';
import type { GamePlayHost } from './playLoop';
import { toggleVehicle } from './vehicleControl';

const IDLE_INPUT: PlayerInput = {
  moveX: 0, moveY: 0, lookX: 0, lookY: 0, sprint: false, jump: false, crouch: false, interact: false,
  reload: false, aim: false, fire: false, wheel: false, switchWeapon: false, melee: false, pause: false,
  vehicle: false, shoulder: false, cameraMode: false, cinematicDrive: false, inventory: false, ability: false, weaponSlot: 0, scroll: 0,
};

export interface DebugHost extends GamePlayHost {
  scene: THREE.Scene;
  renderer: THREE.WebGLRenderer;
  lightBudget: { activeCount: number };
  post: { enabled: boolean }[];
  startFreeRoam: () => void;
}

export function debugStartFreeRoam(game: DebugHost): void {
  game.startFreeRoam();
}

export function debugTeleport(game: DebugHost, x: number, y: number, z: number): void {
  const actor = game.players[0];
  if (!actor) return;
  actor.inVehicle = false;
  game.vehicle.occupied = false;
  actor.pos.set(x, y, z);
  actor.rig.root.visible = true;
  game.physics.place('player-0', actor.pos, 0.38, 1.75);
  game.cameras[0].resetForSpawn(0);
  updateActorCamera(game, actor, game.cameras[0], IDLE_INPUT, 0.016, false);
}

export function debugEnterVehicle(game: DebugHost): void {
  const actor = game.players[0];
  if (!actor) return;
  actor.pos.copy(game.vehicle.position);
  toggleVehicle(game, actor);
  game.cameras[0].resetForSpawn(game.vehicle.yaw);
  updateActorCamera(game, actor, game.cameras[0], IDLE_INPUT, 0.016, false);
}

export function debugDrive(game: DebugHost, throttle: number, steer: number, dt: number): void {
  if (!game.vehicle.occupied) debugEnterVehicle(game);
  game.vehicle.update(dt, throttle, steer, false, game.world.colliders, game.physics);
  const actor = game.players[0];
  if (!actor) return;
  actor.pos.copy(game.vehicle.position);
  actor.inVehicle = true;
  game.cameras[0].resetForSpawn(game.vehicle.yaw);
  updateActorCamera(game, actor, game.cameras[0], IDLE_INPUT, 0.016, false);
}

export function debugPerf(game: DebugHost): Record<string, unknown> {
  let point = 0;
  let pointActive = 0;
  let spot = 0;
  let dir = 0;
  game.scene.traverse((obj) => {
    if (obj instanceof THREE.PointLight) {
      point += 1;
      if (obj.visible && obj.intensity > 0.01) pointActive += 1;
    } else if (obj instanceof THREE.SpotLight) spot += 1;
    else if (obj instanceof THREE.DirectionalLight) dir += 1;
  });
  return {
    fps: game.fps,
    frameMs: game.frameMs,
    calls: game.renderer.info.render.calls,
    triangles: game.renderer.info.render.triangles,
    pixelRatio: game.renderer.getPixelRatio(),
    shadowMapSize: game.weather.sun.shadow.mapSize.x,
    shadowType: game.renderer.shadowMap.type,
    postEnabled: game.post[0]?.enabled ?? false,
    preset: game.save.graphics.preset,
    lights: { point, pointActive, spot, dir, budget: game.lightBudget.activeCount },
    streaming: { ...game.streaming.stats },
  };
}

export function debugPose(game: DebugHost): Record<string, unknown> {
  const actor: Actor | undefined = game.players[0];
  return {
    screen: game.screen,
    time: game.weather.timeName(),
    weather: game.weather.kind,
    exposure: game.renderer.toneMappingExposure,
    env: game.scene.environmentIntensity,
    player: actor ? { x: actor.pos.x, y: actor.pos.y, z: actor.pos.z, inVehicle: actor.inVehicle } : null,
    vehicle: { x: game.vehicle.position.x, z: game.vehicle.position.z, occupied: game.vehicle.occupied },
  };
}
