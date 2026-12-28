import './style.css';
import { Game } from './Game';

const canvas = document.querySelector<HTMLCanvasElement>('#game-canvas');
const ui = document.querySelector<HTMLElement>('#ui-root');
if (!canvas || !ui) {
  throw new Error('BANKDRILL failed to find canvas or UI root');
}

const game = new Game(canvas, ui);
const debugEnabled =
  import.meta.env.DEV || new URLSearchParams(window.location.search).get('debug') === '1';

if (debugEnabled) {
  (window as unknown as { bankdrill: Game }).bankdrill = game;
  (window as unknown as { bankdrillCamera: unknown }).bankdrillCamera = {
    settings: () => game.cameraSettings,
    p1: () => ({
      mode: game.cameras[0]?.state.activeMode,
      shoulder: game.cameras[0]?.state.shoulderSign,
      yaw: game.cameras[0]?.yaw,
      pitch: game.cameras[0]?.pitch,
      fov: game.cameras[0]?.camera.fov,
      label: game.cameras[0]?.hudLabel(),
    }),
    p2: () => ({
      mode: game.cameras[1]?.state.activeMode,
      shoulder: game.cameras[1]?.state.shoulderSign,
      yaw: game.cameras[1]?.yaw,
      pitch: game.cameras[1]?.pitch,
      fov: game.cameras[1]?.camera.fov,
      label: game.cameras[1]?.hudLabel(),
    }),
  };
  (window as unknown as { bankdrillMission01: unknown }).bankdrillMission01 = {
    start: async () => {
      await game.ensureMission01();
      game.ui.handlers.onStartMission(1);
    },
    skipToSelect: async () => {
      await game.ensureMission01();
      game.mission01?.debugSkipToSelect();
    },
    skipToGameplay: async () => {
      await game.ensureMission01();
      game.mission01?.debugSkipToGameplay({ character: game.save.selectedCharacter, mode: game.mode });
    },
    succeed: async () => {
      await game.ensureMission01();
      game.mission01?.debugSucceed();
    },
    fail: async () => {
      await game.ensureMission01();
      game.mission01?.debugFail();
    },
    state: () => ({
      phase: game.mission01?.phase ?? 'idle',
      step: game.mission01?.cinematic.step ?? 0,
      hud:
        game.mission01 &&
        game.mission01Manager &&
        (game.mission01.inGameplay || game.mission01.phase === 'success' || game.mission01.phase === 'failure')
          ? game.mission01Manager.hud()
          : null,
      debrief: game.mission01?.debrief ?? null,
      currency: game.save.currency,
      unlocked: game.save.campaignUnlocked,
      rank: game.save.missionRanks.m1 ?? null,
    }),
  };
  (window as unknown as { bankdrillUI: unknown }).bankdrillUI = {
    screen: () => game.screen,
    save: () => ({
      unlocked: game.save.campaignUnlocked,
      completed: game.save.campaignCompleted,
      currency: game.save.currency,
      character: game.save.selectedCharacter,
      ranks: game.save.missionRanks,
    }),
  };
  (window as unknown as { bankdrillDebug: unknown }).bankdrillDebug = {
    startFreeRoam: () => game.debugStartFreeRoam(),
    teleport: (x: number, y: number, z: number) => game.debugTeleport(x, y, z),
    enterVehicle: () => game.debugEnterVehicle(),
    drive: (throttle: number, steer: number, dt: number) => game.debugDrive(throttle, steer, dt),
    pose: () => game.debugPose(),
    perf: () => game.debugPerf(),
  };
  (window as unknown as { bankdrillRuntime: unknown }).bankdrillRuntime = {
    physics: () => ({
      backend: game.physics.backend,
      ready: game.physics.ready,
      colliders: game.physics.colliderCount,
    }),
    renderer: () => game.rendererInfo,
    assets: () => game.assets.results,
    mint: () => game.mintDressing,
  };
}
