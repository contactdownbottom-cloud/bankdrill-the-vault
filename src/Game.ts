import * as THREE from 'three';
import { AudioEngine } from './core/AudioEngine';
import { InputManager, type PlayerInput } from './core/Input';
import { loadSave, unlockAchievement, writeSave } from './core/Save';
import {
  MISSIONS,
  WEAPON_ORDER,
  WEAPONS,
  type AnimState,
  type CharacterId,
  type EnemyKind,
  type FreeRoamCharacterId,
  type GameMode,
  type GameScreen,
  type MissionDef,
  type SaveData,
  type WeaponId,
} from './core/types';
import {
  BankdrillCameraSystem,
  loadCameraSettings,
  saveCameraSettings,
  type BankdrillCameraSettings,
  type CameraGameplayContext,
} from './game/BankdrillCameraSystem';
import { animateHumanoid, attachWeapon, createHumanoid, createWeaponMesh, setMask, type HumanoidRig } from './characters/Humanoid';
import { EffectsPool } from './combat/Effects';
import { MaterialLibrary } from './gfx/Materials';
import type { PostFX } from './gfx/PostFX';
import { TextureLibrary } from './gfx/Textures';
import { UI } from './ui/UI';
import { ArmoredVehicle } from './vehicle/Vehicle';
import { AmbientLife } from './world/Ambient';
import { WeatherSystem } from './world/Weather';
import { WorldBuilder, groundHeight, type WorldData } from './world/World';
import { AssetLoader } from './assets/AssetLoader';
import { dressMintWorld, type MintDressingResult } from './world/MintWorld';
import { createGameRenderer, probeWebGPU, type RendererBackendInfo } from './gfx/RendererBackend';
import { PhysicsWorld } from './physics/PhysicsWorld';
import { clampToMap, inGarage, inRiverChannel, inStorefront, nearBoundary, PATROL_POINT, RIVER_HALF, RIVER_X } from './world/layout';
import { WorldStreamingManager } from './world/WorldStreamingManager';
import { inVault } from './world/World';
import { registerMintStreaming } from './world/MintWorld';
import {
  applySceneExposure,
  buildImageBasedLighting,
  createLightingRig,
  updateCharacterLights,
  type LightingRig,
} from './gfx/LightingRig';
import { LightBudget } from './gfx/LightBudget';
import { qualitySettings, normalizePreset } from './gfx/Quality';
import { disablePropShadows, freezeStaticTree, mergeStaticMeshes } from './gfx/StaticScene';
import { Minimap } from './ui/Minimap';
import type { Mission01GameMode, Mission01Host } from './missions/mission01/Mission01GameMode';
import type { Mission01Manager } from './missions/mission01/Mission01Manager';
import type { Mission01Debrief } from './missions/mission01/types';
import type { IntruderActor } from './missions/mission01/types';
import {
  currencyForMissionRank,
  maxArmor,
  maxHealth,
  rankFromMissionScore,
  resetCampaignProgress,
  type MissionResult,
} from './core/Progression';

interface WeaponState {
  id: WeaponId;
  mag: number;
  reserve: number;
  cooldown: number;
  reloading: number;
}

interface Actor {
  index: number;
  character: FreeRoamCharacterId;
  actionHold: number;
  actionAnim: AnimState;
  rig: HumanoidRig;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  yaw: number;
  health: number;
  maxHealth: number;
  armor: number;
  maxArmor: number;
  downed: boolean;
  revive: number;
  crouch: boolean;
  aiming: boolean;
  sprint: boolean;
  inVehicle: boolean;
  grounded: boolean;
  anim: AnimState;
  animTime: number;
  ability: number;
  abilityActive: number;
  weapons: WeaponState[];
  slot: number;
  fireHeld: boolean;
  hitFlash: number;
  footTimer: number;
}

interface Enemy {
  kind: EnemyKind;
  rig: HumanoidRig;
  pos: THREE.Vector3;
  health: number;
  yaw: number;
  fireCd: number;
  state: 'seek' | 'cover' | 'attack' | 'dead';
  cover: THREE.Vector3;
  alive: boolean;
}

export class Game {
  canvas: HTMLCanvasElement;
  renderer: THREE.WebGLRenderer;
  rendererInfo: RendererBackendInfo;
  physics = new PhysicsWorld();
  assets = new AssetLoader();
  scene = new THREE.Scene();
  save: SaveData;
  input: InputManager;
  audio: AudioEngine;
  ui: UI;
  minimap: Minimap;
  tex: TextureLibrary;
  mats: MaterialLibrary;
  world: WorldData;
  weather: WeatherSystem;
  ambient: AmbientLife;
  effects: EffectsPool;
  vehicle: ArmoredVehicle;
  cameras: BankdrillCameraSystem[] = [];
  cameraSettings: BankdrillCameraSettings = loadCameraSettings();
  cameraSettingsFromPause = false;
  inventoryFromPause = false;
  progressFromPause = false;
  inventoryReturn: 'title' | 'character' | 'pause' = 'title';
  lastFailedMission = 1;
  lastCompletedMission = 1;
  post: PostFX[] = [];
  players: Actor[] = [];
  partner: Actor | null = null;
  enemies: Enemy[] = [];
  screen: GameScreen = 'title';
  mode: GameMode = 'campaign';
  mission: MissionDef | null = null;
  freeRoam = false;
  paused = false;
  fps = 60;
  frameMs = 16;
  fpsAccum = 0;
  fpsFrames = 0;
  score = 0;
  missionTimer = 0;
  wave = 0;
  rescued = 0;
  goldRecovered = 0;
  nodes = 0;
  crates = 0;
  patrolDone = false;
  extractHold = 0;
  vaultOpen = false;
  vaultAngle = 0;
  hitMarker = 0;
  envMap: THREE.Texture | null = null;
  pmrem: THREE.PMREMGenerator;
  lastTime = 0;
  lastFrame = performance.now();
  lighting!: LightingRig;
  streaming = new WorldStreamingManager();
  lightBudget = new LightBudget();
  cineLight!: THREE.PointLight;
  adaptiveScale = 1;
  hudAccum = 0;
  private focusScratch = new THREE.Vector3();
  private moveForward = new THREE.Vector3();
  private moveRight = new THREE.Vector3();
  private moveWish = new THREE.Vector3();
  private shotOrigin = new THREE.Vector3();
  private shotDir = new THREE.Vector3();
  private shotEnd = new THREE.Vector3();
  private shotMuzzle = new THREE.Vector3();
  private sphereCenter = new THREE.Vector3();
  private sphereOc = new THREE.Vector3();
  private shotPellet = new THREE.Vector3();
  settingsFromPause = false;
  armoryPreviewOpen = false;
  armoryPreviewAction: AnimState = 'idle';
  armoryPreviewTime = 0;
  armoryPreviewRig: HumanoidRig | null = null;
  armoryPreviewRenderer: THREE.WebGLRenderer | null = null;
  armoryPreviewScene = new THREE.Scene();
  armoryPreviewCamera = new THREE.PerspectiveCamera(32, 1, 0.1, 20);
  appliedQualityKey = '';
  mission01Manager: Mission01Manager | null = null;
  mission01: Mission01GameMode | null = null;
  private mission01Load: Promise<void> | null = null;
  private postLoad: Promise<void> | null = null;
  cineGuards: { rig: HumanoidRig; pos: THREE.Vector3 }[] = [];
  mintDressing: MintDressingResult | null = null;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.canvas = canvas;
    this.save = loadSave();
    const created = createGameRenderer(canvas);
    this.renderer = created.renderer;
    this.rendererInfo = created.info;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.34;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.25));
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    this.tex = new TextureLibrary();
    this.mats = new MaterialLibrary(this.tex);
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.buildEnvironment();

    const builder = new WorldBuilder(this.mats, this.tex);
    this.world = builder.build();
    for (const name of ['proc-city-buildings', 'proc-street-furniture', 'proc-traffic-lights', 'proc-parked-cars', 'chunk-skyline', 'chunk-boundary', 'chunk-underground', 'chunk-interiors', 'chunk-vault', 'chunk-garage', 'chunk-landmarks', 'chunk-river', 'chunk-terrain']) {
      const group = this.world.group.getObjectByName(name);
      if (group) disablePropShadows(group);
    }
    mergeStaticMeshes(this.world.group);
    freezeStaticTree(this.world.group);
    this.scene.add(this.world.group);

    this.weather = new WeatherSystem(this.scene, this.save.graphics.particleScale);
    this.weather.timeOfDay = this.save.timeOfDay;
    this.weather.setWeather(this.save.weather);
    this.ambient = new AmbientLife(this.mats);
    this.scene.add(this.ambient.group);
    this.effects = new EffectsPool(this.scene);
    this.vehicle = new ArmoredVehicle(this.mats, this.world.vehicleSpawn);
    this.scene.add(this.vehicle.group);
    this.lighting = createLightingRig(this.scene);
    this.cineLight = new THREE.PointLight(0xdde6f4, 10, 16, 2);
    this.cineLight.position.set(0, 3.2, -16);
    this.cineLight.userData.lightRole = 'cine';
    this.cineLight.userData.baseIntensity = 10;
    this.scene.add(this.cineLight);

    this.cameraSettings = loadCameraSettings();
    this.syncControlsFromCamera();
    this.input = new InputManager(canvas, this.save.controls);
    this.audio = new AudioEngine(this.save.audio);
    this.ui = new UI(uiRoot, this.save, {
      onNewCampaign: () => this.beginSelect('campaign', true),
      onContinue: () => this.continueCampaign(),
      onCoop: () => this.beginSelect('coop', false),
      onFreeRoam: () => this.openFreeRoamSelect(),
      onSelectFreeRoam: (id) => {
        this.save.freeRoamCharacter = id;
        writeSave(this.save);
      },
      onStartFreeRoam: () => this.startFreeRoam(),
      onSettings: () => this.openSettings(),
      onCameraSettings: () => this.openCameraSettings(),
      onCameraSettingsBack: () => this.closeCameraSettings(),
      onCameraSettingsChange: (settings) => this.applyCameraSettings(settings, false),
      onSelectCharacter: (id) => {
        this.save.selectedCharacter = id;
        writeSave(this.save);
        this.ui.refreshLists();
        if (this.armoryPreviewOpen) this.rebuildArmoryPreviewRig();
      },
      onStartMission: (id) => this.startMission(id),
      onResume: () => this.resume(),
      onQuitToTitle: () => this.toTitle(),
      onSaveSettings: () => this.applySettings(),
      onQualityPreset: (preset) => {
        this.save.graphics.preset = preset;
        this.adaptiveScale = 1;
        this.appliedQualityKey = '';
        this.applyGraphics();
        writeSave(this.save);
        this.ui.toast(`Graphics: ${preset}`);
      },
      onArmoryChange: () => writeSave(this.save),
      onArmoryPreview: (open) => this.setArmoryPreview(open),
      onPreviewAction: (action) => {
        this.armoryPreviewAction = action;
      },
      onSettingsBack: () => this.closeSettings(),
      onSkipCinematic: () => this.mission01?.skipCut(),
      onSkipAllCinematic: () => this.mission01?.skipAllCuts(),
      onMission01Confirm: (character, coop) => {
        this.save.selectedCharacter = character;
        this.mode = coop ? 'coop' : 'campaign';
        writeSave(this.save);
        this.mission01?.chooseOperative({ character, mode: this.mode });
      },
      onRetryMission: () => {
        if (this.lastFailedMission === 1) this.mission01?.retry();
        else this.startMission(this.lastFailedMission);
      },
      onLaunchMission02: () => this.startMission(2),
      onNextMission: () => this.startMission(Math.min(10, this.lastCompletedMission + 1)),
      onOpenInventory: () => this.openInventory(),
      onOpenProgress: () => this.openProgress(),
      onInventoryBack: () => this.closeInventory(),
      onProgressBack: () => this.closeProgress(),
    });
    this.minimap = new Minimap(uiRoot);

    this.cameras = [
      new BankdrillCameraSystem(window.innerWidth / window.innerHeight, this.cameraSettings),
      new BankdrillCameraSystem(window.innerWidth / window.innerHeight, { ...this.cameraSettings }),
    ];
    for (const cam of this.cameras) cam.setSceneRoot(this.world.group);
    this.applyGraphics();
    this.registerStreaming();
    this.ui.show('title');
    void this.ensureMission01();
    window.addEventListener('resize', this.onResize);
    canvas.addEventListener('click', () => {
      void this.audio.unlock();
      if (this.screen === 'playing') this.input.requestLock();
    });
    this.renderer.setAnimationLoop(() => this.frame());
    void this.bootRuntime();
  }

  async ensureMission01(): Promise<void> {
    if (this.mission01 && this.mission01Manager) return;
    if (!this.mission01Load) {
      this.mission01Load = Promise.all([
        import('./missions/mission01/Mission01GameMode'),
        import('./missions/mission01/Mission01Manager'),
      ]).then(([modeMod, managerMod]) => {
        this.mission01Manager = new managerMod.Mission01Manager(this.scene, this.mats, this.world.colliders, this.audio);
        this.mission01 = new modeMod.Mission01GameMode(this.createMission01Host(), this.mission01Manager);
      });
    }
    await this.mission01Load;
  }

  private async ensurePostFX(): Promise<void> {
    if (this.post.length === 2) return;
    if (!this.postLoad) {
      this.postLoad = import('./gfx/PostFX').then(({ PostFX }) => {
        if (this.post.length === 2) return;
        this.post = [
          new PostFX(this.renderer, this.scene, this.cameras[0].camera, window.innerWidth, window.innerHeight),
          new PostFX(this.renderer, this.scene, this.cameras[1].camera, window.innerWidth, window.innerHeight),
        ];
        const quality = qualitySettings(normalizePreset(this.save.graphics.preset), window.devicePixelRatio || 1, this.adaptiveScale);
        for (const p of this.post) p.enabled = quality.bloom;
      });
    }
    await this.postLoad;
  }

  private async bootRuntime(): Promise<void> {
    await this.physics.init(this.world.colliders);
    this.rendererInfo = await probeWebGPU(this.rendererInfo);
    await this.assets.preloadCatalog();
    try {
      this.mintDressing = await dressMintWorld(this.assets, this.world, this.vehicle);
    } catch {
      this.mintDressing = { loaded: [], failed: ['dressMintWorld'], suvApplied: false, vaultDoorApplied: false };
    }
    registerMintStreaming((id, x, z, radius) => {
      const prop = id.startsWith('mint-lamp') || id.startsWith('mint-hydrant') || id.startsWith('mint-bench') || id.startsWith('mint-cone') || id.startsWith('mint-barrier') || id.startsWith('mint-signal');
      this.streaming.registerNamed(this.world.group, id, x, z, radius, false, false, prop);
    }, this.world.group);
    mergeStaticMeshes(this.world.group);
    freezeStaticTree(this.world.group);
    this.lightBudget.collect(this.scene);
  }

  private buildEnvironment(): void {
    this.envMap = buildImageBasedLighting(this.renderer, this.pmrem);
    this.scene.environment = this.envMap;
    this.scene.environmentIntensity = 1.12;
  }

  private registerStreaming(): void {
    const root = this.world.group;
    this.streaming.registerNamed(root, 'chunk-terrain', 0, 0, 160);
    this.streaming.registerNamed(root, 'chunk-river', 58, 0, 90);
    this.streaming.registerNamed(root, 'proc-city-buildings', 0, 0, 150);
    this.streaming.registerNamed(root, 'proc-street-furniture', 0, 0, 150);
    this.streaming.registerNamed(root, 'chunk-garage', -70, 26, 28, true);
    this.streaming.registerNamed(root, 'chunk-boundary', 0, 0, 170);
    this.streaming.registerNamed(root, 'chunk-skyline', 0, 0, 140);
    this.streaming.registerNamed(root, 'chunk-underground', 10, -90, 50, true, true);
    this.streaming.registerNamed(root, 'chunk-vault', 0, -58, 42, true, true);
    this.streaming.registerNamed(root, 'chunk-interiors', -12, 16, 50, true);
    this.streaming.registerNamed(root, 'chunk-landmarks', 0, 0, 120);
    this.streaming.registerNamed(this.scene, 'chunk-ambient', 0, 0, 150);
    this.lightBudget.collect(this.scene);
  }

  private beginSelect(mode: GameMode, reset: boolean): void {
    void this.audio.unlock();
    this.audio.ui();
    this.mode = mode;
    this.save.lastMode = mode;
    if (reset) resetCampaignProgress(this.save);
    writeSave(this.save);
    this.screen = 'character';
    this.ui.refreshLists();
    this.ui.show('character');
  }

  private openFreeRoamSelect(): void {
    void this.audio.unlock();
    this.audio.ui();
    this.screen = 'character';
    this.ui.showRoamSelect();
  }

  private continueCampaign(): void {
    void this.audio.unlock();
    this.audio.ui();
    this.mode = this.save.lastMode;
    this.screen = 'character';
    this.ui.refreshLists();
    this.ui.show('character');
  }

  private startFreeRoam(): void {
    void this.audio.unlock();
    this.mission01?.abort();
    this.clearCineGuards();
    this.freeRoam = true;
    this.mission = null;
    this.mode = 'campaign';
    this.spawnSession({ x: 0, y: 0, z: 8 }, { x: 3, y: 0, z: 9 });
    this.screen = 'playing';
    this.ui.show('playing');
    this.input.requestLock();
  }

  private startMission(id: number): void {
    const def = MISSIONS.find((m) => m.id === id);
    if (!def) return;
    void this.audio.unlock();
    this.freeRoam = false;
    this.save.lastMissionId = id;
    if (id === 1) {
      this.startMission01();
      return;
    }
    this.mission01?.abort();
    this.clearCineGuards();
    this.mission = def;
    this.weather.setWeather(def.weather);
    this.weather.timeOfDay = def.timeOfDay;
    this.spawnSession(def.spawn, def.partnerSpawn);
    this.missionTimer = def.timeLimit;
    this.wave = 0;
    this.score = 0;
    this.rescued = 0;
    this.goldRecovered = 0;
    this.nodes = 0;
    this.crates = 0;
    this.patrolDone = false;
    this.extractHold = 0;
    this.resetInteractables();
    this.spawnWave();
    this.screen = 'playing';
    this.ui.show('playing');
    this.ui.toast(def.title);
    this.audio.alarm();
    this.input.requestLock();
  }

  private startMission01(): void {
    void this.startMission01Async();
  }

  private async startMission01Async(): Promise<void> {
    const def = MISSIONS.find((m) => m.id === 1);
    if (!def) return;
    await this.ensureMission01();
    if (!this.mission01) return;
    this.mission = def;
    this.weather.setWeather(def.weather);
    this.weather.timeOfDay = def.timeOfDay;
    this.missionTimer = def.timeLimit;
    this.score = 0;
    this.resetInteractables();
    this.spawnCineGuards();
    this.mission01.start(this.save.selectedCharacter, this.mode);
    this.screen = 'cinematic';
    this.input.exitLock();
  }

  private createMission01Host(): Mission01Host {
    return {
      audioUnlock: () => {
        void this.audio.unlock();
      },
      playDispatch: () => this.audio.dispatchAlarm(),
      playWhoosh: () => this.audio.cinematicWhoosh(),
      playGunfire: () => this.audio.gunshot(true),
      showCinematic: (step, title, caption, dispatch) => {
        this.screen = 'cinematic';
        this.ui.showCinematic(step, title, caption, dispatch);
      },
      hideCinematic: () => undefined,
      showCharacterSelect: () => {
        this.screen = 'missionSelect';
        this.ui.showMission01Select(this.save.selectedCharacter, this.mode === 'coop');
      },
      hideCharacterSelect: () => undefined,
      showPlaying: () => {
        this.clearCineGuards();
        this.screen = 'playing';
        this.ui.show('playing');
        if (this.mission01) {
          this.cameras[0].beginBlendFrom(this.mission01.cinematic.camera, 1.2);
          this.cameras[1].beginBlendFrom(this.mission01.cinematic.camera, 1.2);
        }
        this.input.requestLock();
      },
      showSuccess: (debrief) => {
        this.lastCompletedMission = 1;
        this.screen = 'missionComplete';
        this.ui.setMission01Debrief(debrief);
        this.ui.show('complete');
        this.input.exitLock();
        this.mission = null;
      },
      showFailure: (debrief) => {
        this.lastFailedMission = 1;
        this.screen = 'missionFailed';
        this.ui.setMission01Debrief(debrief);
        this.ui.show('failed');
        this.input.exitLock();
        this.mission = null;
      },
      toast: (text) => this.ui.toast(text),
      spawnPlayers: (character, mode) => {
        this.save.selectedCharacter = character;
        this.mode = mode;
        this.spawnSession({ x: 0, y: 0, z: -18 }, { x: 2.6, y: 0, z: -17.2 });
      },
      clearPlayers: () => this.clearActors(),
      setVehicleCinematic: (x, z, yaw) => {
        this.vehicle.position.set(x, groundHeight(x, z, 0), z);
        this.vehicle.yaw = yaw;
        this.vehicle.sync();
        this.placeCineGuards(x, z);
      },
      muzzle: (pos) => this.effects.muzzle(pos),
      persistSuccess: (debrief) => this.persistMission01(debrief),
      currency: () => this.save.currency,
    };
  }

  private persistMission01(debrief: Mission01Debrief): void {
    if (!this.save.campaignCompleted.includes(1)) this.save.campaignCompleted.push(1);
    this.save.campaignUnlocked = Math.max(this.save.campaignUnlocked, 2);
    this.save.scores.m1 = Math.max(this.save.scores.m1 ?? 0, debrief.score);
    this.save.currency += debrief.currencyAwarded;
    this.save.missionRanks.m1 = debrief.rank;
    this.save.lastMissionId = 1;
    unlockAchievement(this.save, 'mission-1');
    writeSave(this.save);
  }

  private spawnCineGuards(): void {
    this.clearCineGuards();
    for (const id of ['guardOne', 'guardTwo'] as const) {
      const rig = createHumanoid(id, this.mats, { maskOn: this.save.loadouts[id].maskOn });
      this.scene.add(rig.root);
      this.cineGuards.push({ rig, pos: new THREE.Vector3() });
    }
    this.placeCineGuards(6.5, 10);
  }

  private placeCineGuards(x: number, z: number): void {
    this.cineGuards.forEach((g, i) => {
      g.pos.set(x + (i === 0 ? -1.1 : 1.1), 0, z + 1.4);
      g.rig.root.position.copy(g.pos);
      g.rig.root.rotation.y = Math.PI;
      g.rig.root.visible = true;
    });
  }

  private clearCineGuards(): void {
    for (const g of this.cineGuards) this.scene.remove(g.rig.root);
    this.cineGuards = [];
  }

  private spawnSession(spawn: { x: number; y: number; z: number }, partner: { x: number; y: number; z: number }): void {
    this.clearActors();
    const p1Char: FreeRoamCharacterId = this.freeRoam ? this.save.freeRoamCharacter : this.save.selectedCharacter;
    const p2Char: CharacterId = this.save.selectedCharacter === 'guardOne' ? 'guardTwo' : 'guardOne';
    this.players = [this.makeActor(0, p1Char, spawn)];
    if (this.freeRoam) {
      this.partner = null;
    } else if (this.mode === 'coop') this.players.push(this.makeActor(1, p2Char, partner));
    else this.partner = this.makeActor(1, p2Char, partner);
    this.vehicle.position.copy(this.world.vehicleSpawn);
    this.vehicle.speed = 0;
    this.vehicle.occupied = false;
    this.vehicle.sync();
    this.physics.place('vehicle', this.vehicle.position, 1.35, 1.6);
    this.cameras[0].resetForSpawn(0);
    this.cameras[1].resetForSpawn(0);
    this.cameras[0].applySettings(this.cameraSettings);
    this.cameras[1].applySettings({ ...this.cameraSettings });
    const lead = this.players[0];
    if (lead) {
      this.updateActorCamera(lead, this.cameras[0], {
        moveX: 0, moveY: 0, lookX: 0, lookY: 0, sprint: false, jump: false, crouch: false, interact: false,
        reload: false, aim: false, fire: false, wheel: false, switchWeapon: false, melee: false, pause: false,
        vehicle: false, shoulder: false, cameraMode: false, cinematicDrive: false, inventory: false, ability: false, weaponSlot: 0, scroll: 0,
      }, 0.016, false);
    }
  }

  private makeActor(index: number, character: FreeRoamCharacterId, spawn: { x: number; y: number; z: number }): Actor {
    const guard = character === 'guardOne' || character === 'guardTwo';
    const load = guard ? this.save.loadouts[character] : this.freeRoamLoadout(character);
    const rig = createHumanoid(character, this.mats, { maskOn: load.maskOn });
    this.scene.add(rig.root);
    const primary = this.makeWeapon(load.primary);
    const secondary = this.makeWeapon(load.secondary);
    const extras = WEAPON_ORDER.filter((w) => w !== load.primary && w !== load.secondary).map((w) => this.makeWeapon(w));
    const actor: Actor = {
      index,
      character,
      actionHold: 0,
      actionAnim: 'idle',
      rig,
      pos: new THREE.Vector3(spawn.x, spawn.y, spawn.z),
      vel: new THREE.Vector3(),
      yaw: 0,
      health: maxHealth(this.save),
      maxHealth: maxHealth(this.save),
      armor: maxArmor(this.save),
      maxArmor: maxArmor(this.save),
      downed: false,
      revive: 0,
      crouch: false,
      aiming: false,
      sprint: false,
      inVehicle: false,
      grounded: true,
      anim: 'idle',
      animTime: 0,
      ability: 1,
      abilityActive: 0,
      weapons: [primary, secondary, ...extras],
      slot: 0,
      fireHeld: false,
      hitFlash: 0,
      footTimer: 0,
    };
    if (character !== 'civilianMan' && character !== 'civilianWoman') {
      attachWeapon(rig, createWeaponMesh(actor.weapons[0].id, this.mats));
    }
    this.syncActor(actor);
    return actor;
  }

  private freeRoamLoadout(character: FreeRoamCharacterId): { primary: WeaponId; secondary: WeaponId; maskOn: boolean } {
    if (character === 'breacher') return { primary: 'shotgun', secondary: 'pistol', maskOn: true };
    if (character === 'enforcer') return { primary: 'marksman', secondary: 'smg', maskOn: true };
    if (character === 'hacker') return { primary: 'smg', secondary: 'pistol', maskOn: true };
    if (character === 'scout') return { primary: 'pistol', secondary: 'smg', maskOn: true };
    return { primary: 'pistol', secondary: 'pistol', maskOn: false };
  }

  private makeWeapon(id: WeaponId): WeaponState {
    const def = WEAPONS[id];
    return { id, mag: def.magSize, reserve: def.reserve + this.save.upgrades.ammo * 20, cooldown: 0, reloading: 0 };
  }

  private clearActors(): void {
    for (const p of this.players) this.scene.remove(p.rig.root);
    if (this.partner) this.scene.remove(this.partner.rig.root);
    for (const e of this.enemies) this.scene.remove(e.rig.root);
    this.players = [];
    this.partner = null;
    this.enemies = [];
  }

  private resetInteractables(): void {
    for (const it of this.world.interactables) it.used = false;
  }

  private spawnWave(): void {
    if (!this.mission) return;
    this.wave += 1;
    const count = Math.min(8, 3 + this.wave + Math.floor(this.mission.id / 3));
    const kinds: EnemyKind[] = ['assault', 'assault', 'sniper', 'heavy', 'breacher', 'hacker'];
    for (let i = 0; i < count; i++) {
      const kind = this.mission.id === 10 && i === 0 && this.wave === this.mission.waves ? 'boss' : kinds[(i + this.wave) % kinds.length];
      this.spawnEnemy(kind, i);
    }
  }

  private spawnEnemy(kind: EnemyKind, i: number): void {
    const origin = this.mission?.defendPoint ?? this.mission?.spawn ?? { x: 0, y: 0, z: 0 };
    const ang = (i / 8) * Math.PI * 2 + this.wave;
    const radius = 10 + (i % 4) * 2;
    const pos = new THREE.Vector3(origin.x + Math.cos(ang) * radius, origin.y, origin.z + Math.sin(ang) * radius);
    pos.y = groundHeight(pos.x, pos.z, origin.y);
    const rig = createHumanoid('enemy', this.mats);
    this.scene.add(rig.root);
    attachWeapon(rig, createWeaponMesh(kind === 'sniper' ? 'marksman' : kind === 'heavy' || kind === 'boss' ? 'goldAK' : 'smg', this.mats));
    const hp = kind === 'boss' ? 420 : kind === 'heavy' ? 160 : kind === 'breacher' ? 130 : kind === 'sniper' ? 70 : 90;
    this.enemies.push({
      kind,
      rig,
      pos,
      health: hp,
      yaw: 0,
      fireCd: 0.6 + Math.random(),
      state: 'seek',
      cover: pos.clone(),
      alive: true,
    });
  }

  private openInventory(): void {
    this.audio.ui();
    this.inventoryFromPause = this.players.length > 0 && (this.screen === 'playing' || this.screen === 'paused' || this.inventoryFromPause);
    this.inventoryReturn = this.inventoryFromPause ? 'pause' : this.screen === 'character' ? 'character' : 'title';
    if (this.screen === 'playing') {
      this.inventoryFromPause = true;
      this.inventoryReturn = 'pause';
    }
    this.screen = 'inventory';
    this.ui.mountInventory();
    this.ui.show('inventory');
    this.input.exitLock();
  }

  private closeInventory(): void {
    writeSave(this.save);
    this.applyLoadoutUpgrades();
    if (this.inventoryReturn === 'pause' && this.players.length > 0) {
      this.screen = 'paused';
      this.ui.show('pause');
      return;
    }
    if (this.inventoryReturn === 'character') {
      this.screen = 'character';
      this.ui.show('character');
      return;
    }
    this.screen = 'title';
    this.ui.refreshLists();
    this.ui.show('title');
  }

  private applyLoadoutUpgrades(): void {
    for (const actor of [...this.players, ...(this.partner ? [this.partner] : [])]) {
      const nextHealth = maxHealth(this.save);
      const nextArmor = maxArmor(this.save);
      actor.health += Math.max(0, nextHealth - actor.maxHealth);
      actor.armor += Math.max(0, nextArmor - actor.maxArmor);
      actor.maxHealth = nextHealth;
      actor.maxArmor = nextArmor;
    }
  }

  private openProgress(): void {
    this.audio.ui();
    this.progressFromPause = this.players.length > 0 && (this.screen === 'playing' || this.screen === 'paused' || this.progressFromPause);
    this.screen = 'progress';
    this.ui.refreshLists();
    this.ui.show('progress');
    this.input.exitLock();
  }

  private closeProgress(): void {
    if (this.progressFromPause && this.players.length > 0) {
      this.screen = 'paused';
      this.ui.show('pause');
      return;
    }
    this.screen = 'title';
    this.ui.show('title');
    this.ui.refreshLists();
  }

  private openSettings(): void {
    this.audio.ui();
    this.settingsFromPause = this.players.length > 0 && (this.screen === 'playing' || this.screen === 'paused' || this.screen === 'cameraSettings' || this.settingsFromPause);
    this.screen = 'settings';
    this.ui.show('settings');
    this.ui.mountCameraSettings(this.cameraSettings);
    this.input.exitLock();
  }

  private openCameraSettings(): void {
    this.audio.ui();
    this.cameraSettingsFromPause = this.players.length > 0 && (this.screen === 'playing' || this.screen === 'paused' || this.screen === 'settings' || this.cameraSettingsFromPause);
    this.screen = 'cameraSettings';
    this.ui.show('camera-settings');
    this.ui.mountCameraSettings(this.cameraSettings);
    this.input.exitLock();
  }

  private closeCameraSettings(): void {
    this.applyCameraSettings(this.ui.readCameraSettings() ?? this.cameraSettings, true);
    if (this.cameraSettingsFromPause && this.players.length > 0) {
      this.screen = 'paused';
      this.ui.show('pause');
      return;
    }
    if (this.settingsFromPause && this.players.length > 0) {
      this.screen = 'paused';
      this.ui.show('pause');
      return;
    }
    this.screen = 'title';
    this.ui.show('title');
  }

  private applyCameraSettings(settings: BankdrillCameraSettings, persist: boolean): void {
    this.cameraSettings = settings;
    for (let i = 0; i < this.cameras.length; i++) this.cameras[i].applySettings({ ...settings });
    this.syncControlsFromCamera();
    this.input.settings = this.save.controls;
    if (persist) {
      saveCameraSettings(settings);
      writeSave(this.save);
    }
  }

  private syncControlsFromCamera(): void {
    this.save.controls.lookSensitivity = this.cameraSettings.sensitivity;
    this.save.controls.aimSensitivity = this.cameraSettings.aimSensitivity;
    this.save.controls.invertY = this.cameraSettings.invertY;
    this.save.controls.invertX = this.cameraSettings.invertX;
    this.save.controls.deadzone = this.cameraSettings.deadzone;
    this.save.controls.vibration = this.cameraSettings.vibration;
    this.save.controls.vibrationIntensity = this.cameraSettings.vibrationIntensity;
  }

  private closeSettings(): void {
    if (this.settingsFromPause && this.players.length > 0) {
      this.screen = 'paused';
      this.ui.show('pause');
      return;
    }
    this.screen = 'title';
    this.ui.show('title');
  }

  private applySettings(): void {
    this.ui.readSettings();
    const cam = this.ui.readCameraSettings();
    if (cam) this.applyCameraSettings(cam, true);
    this.input.settings = this.save.controls;
    this.audio.settings = this.save.audio;
    this.audio.applyVolumes();
    this.weather.setWeather(this.save.weather);
    this.weather.timeOfDay = this.save.timeOfDay;
    this.applyGraphics();
    writeSave(this.save);
  }

  private applyGraphics(): void {
    const preset = normalizePreset(this.save.graphics.preset);
    this.save.graphics.preset = preset;
    const quality = qualitySettings(preset, window.devicePixelRatio || 1, this.adaptiveScale);
    const key = `${quality.preset}:${quality.pixelRatio.toFixed(2)}:${quality.shadowMapSize}:${quality.bloom}:${this.adaptiveScale.toFixed(2)}`;
    if (key === this.appliedQualityKey) return;
    this.appliedQualityKey = key;
    this.renderer.setPixelRatio(quality.pixelRatio);
    this.renderer.shadowMap.enabled = quality.shadows;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.weather.setShadowSize(quality.shadowMapSize);
    this.weather.setShadowExtent(quality.shadowExtent);
    this.weather.sun.castShadow = quality.shadows;
    if (quality.bloom) void this.ensurePostFX();
    for (const p of this.post) p.enabled = quality.bloom;
    this.lightBudget.maxActive = quality.maxPointLights;
    this.streaming.applyBudget({
      viewDistance: quality.buildingDistance,
      propDistance: quality.propDistance,
      shadowDistance: quality.shadowExtent,
    });
    this.save.graphics.pixelRatio = quality.pixelRatio;
    this.save.graphics.shadowMapSize = quality.shadowMapSize;
    this.save.graphics.bloom = quality.bloom;
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  private resume(): void {
    this.screen = 'playing';
    this.paused = false;
    this.ui.show('playing');
    this.input.requestLock();
  }

  private toTitle(): void {
    this.clearActors();
    this.mission01?.abort();
    this.clearCineGuards();
    this.ui.updateMission01Hud(null);
    this.screen = 'title';
    this.paused = false;
    this.settingsFromPause = false;
    this.inventoryFromPause = false;
    this.progressFromPause = false;
    this.mission = null;
    this.ui.refreshLists();
    this.ui.show('title');
    this.input.exitLock();
    writeSave(this.save);
  }

  private frame(): void {
    const now = performance.now();
    const elapsed = Math.min(1, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    const dt = Math.min(0.1, elapsed);
    this.frameMs = elapsed * 1000;
    this.fpsAccum += elapsed;
    this.fpsFrames += 1;
    if (this.fpsAccum >= 0.5) {
      this.fps = this.fpsFrames / this.fpsAccum;
      this.fpsAccum = 0;
      this.fpsFrames = 0;
      const preset = normalizePreset(this.save.graphics.preset);
      if (preset !== 'high') {
        const prev = this.adaptiveScale;
        if (this.fps < 42) this.adaptiveScale = Math.max(0.75, this.adaptiveScale - 0.08);
        if (this.fps > 56) this.adaptiveScale = Math.min(1, this.adaptiveScale + 0.04);
        if (Math.abs(this.adaptiveScale - prev) > 0.03) this.applyGraphics();
      } else if (this.adaptiveScale !== 1) {
        this.adaptiveScale = 1;
        this.applyGraphics();
      }
    }

    const focus = this.players[0]?.pos ?? this.focusScratch.set(0, 0, 0);
    this.weather.update(dt, focus, this.save.graphics.rain, () => this.audio.thunder());
    this.world.update(dt, now / 1000, this.weather.timeName() === 'Night');
    this.ambient.update(dt, this.players[0]?.pos, this.vehicle.occupied ? this.vehicle.position : undefined);
    const streamFocus = this.players[0]?.inVehicle ? this.vehicle.position : (this.players[0]?.pos ?? focus);
    this.streaming.update(streamFocus, this.renderer);
    this.effects.update(dt);
    this.audio.update(dt);
    this.audio.setCombat(this.enemies.some((e) => e.alive) ? 0.8 : 0.1);
    const rotor = this.world.helicopter.getObjectByName('rotor');
    if (rotor) rotor.rotation.y += dt * 8;
    this.animateVault(dt);
    this.physics.step();
    this.vehicle.setHeadlights(this.weather.timeOfDay > 0.75 || this.weather.timeOfDay < 0.25);

    const lead = this.players[0];
    const partnerActor = this.players[1] ?? this.partner;
    const indoors = Boolean(
      lead && (inVault(lead.pos.x, lead.pos.z, lead.pos.y) || inGarage(lead.pos.x, lead.pos.z) || inStorefront(lead.pos.x, lead.pos.z) || (lead.pos.x > -16 && lead.pos.x < 16 && lead.pos.z > -54 && lead.pos.z < -25)),
    );
    updateCharacterLights(
      this.lighting,
      lead && !lead.inVehicle ? lead.pos : lead?.inVehicle ? this.vehicle.position : null,
      partnerActor && !partnerActor.inVehicle ? partnerActor.pos : null,
      this.cameras[0]?.yaw ?? 0,
      this.weather.isNight(),
      indoors,
    );
    applySceneExposure(this.renderer, this.scene, this.weather.isNight(), indoors);
    this.cineLight.intensity = this.mission01?.inCinematic ? 10 : 0;
    this.lightBudget.update(streamFocus, Boolean(this.mission01?.inCinematic));
    this.updateArmoryPreview(dt);
    if (this.screen === 'playing') this.save.playTime += dt;
    if (this.screen === 'playing' && this.mission01?.phase !== 'failure') this.updatePlay(dt, elapsed);
    else if (this.mission01 && (this.mission01.inCinematic || this.mission01.phase === 'failure')) {
      this.mission01.updateCinematic(Math.min(0.25, elapsed), window.innerWidth / window.innerHeight);
    } else if (this.players.length > 0 && (this.screen === 'paused' || this.screen === 'settings' || this.screen === 'cameraSettings' || this.screen === 'inventory' || this.screen === 'progress')) {
      this.previewCameras(dt);
    } else this.updateMenuCamera(dt);

    this.render();
    this.input.endFrame();
  }

  private previewCameras(dt: number): void {
    for (let i = 0; i < this.players.length; i++) {
      const actor = this.players[i];
      const cam = this.cameras[i];
      if (!actor || !cam) continue;
      this.updateActorCamera(actor, cam, {
        moveX: 0, moveY: 0, lookX: 0, lookY: 0, sprint: false, jump: false, crouch: false, interact: false,
        reload: false, aim: actor.aiming, fire: false, wheel: false, switchWeapon: false, melee: false, pause: false,
        vehicle: false, shoulder: false, cameraMode: false, cinematicDrive: false, inventory: false, ability: false, weaponSlot: 0, scroll: 0,
      }, dt, actor.aiming);
    }
  }

  private updateMenuCamera(dt: number): void {
    this.lastTime += dt;
    const cam = this.cameras[0].camera;
    const t = this.lastTime * 0.12;
    cam.position.set(Math.sin(t) * 22, 6.8 + Math.sin(t * 0.65) * 1.1, 15 + Math.cos(t) * 8);
    cam.lookAt(0, 7.2, -32);
    cam.fov = 54;
    cam.aspect = window.innerWidth / window.innerHeight;
    cam.updateProjectionMatrix();
  }

  private updatePlay(dt: number, elapsed = dt): void {
    const coop = this.mode === 'coop';
    const inputs = this.players.map((p) => this.input.sample(p.index, coop));
    if (inputs.some((i) => i.pause)) {
      this.screen = 'paused';
      this.ui.show('pause');
      this.input.exitLock();
      return;
    }
    if (inputs.some((i) => i.inventory)) {
      this.openInventory();
      return;
    }

    for (let i = 0; i < this.players.length; i++) this.updatePlayer(this.players[i], inputs[i], this.cameras[i], dt);
    if (this.partner) this.updatePartner(this.partner, dt);
    this.updateEnemies(dt);
    this.updateVehicle(inputs[0], dt);
    if (this.mission01?.inGameplay) this.updateMission01(elapsed);
    else this.updateMission(elapsed);
    this.hudAccum += dt;
    if (this.hudAccum >= 0.066) {
      this.hudAccum = 0;
      this.updateHud();
    }
  }

  private updateMission01(dt: number): void {
    if (!this.mission01 || !this.mission01Manager) return;
    this.hitMarker = Math.max(0, this.hitMarker - dt);
    const targets = [...this.players, ...(this.partner ? [this.partner] : [])].filter((a) => !a.downed);
    const escort = this.players[0]?.pos ?? null;
    const result = this.mission01Manager.updateGameplay(dt, targets, escort, (from, target) => {
      const origin = from.pos.clone().add(new THREE.Vector3(0, 1.4, 0));
      const aim = target.clone().add(new THREE.Vector3(0, 1.2, 0)).sub(origin).normalize();
      this.hitscan(origin, aim, 70, from.id === 'enforcer' ? 12 : 9, null);
      this.audio.gunshot(from.id === 'enforcer');
      this.effects.muzzle(origin);
      this.cameras[0]?.addTrauma(0.06);
    });
    if (result.toast) this.ui.toast(result.toast);
    this.missionTimer = this.mission01Manager.countdown.remaining;
    this.mission01.evaluateEnd(result);
    if (this.players.every((p) => p.downed) && (!this.partner || this.partner.downed) && this.mission01.inGameplay) {
      this.mission01.debugFail();
    }
  }

  private updatePlayer(actor: Actor, input: PlayerInput, cam: BankdrillCameraSystem, dt: number): void {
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
      if (weapon.reloading <= 0) this.finishReload(weapon);
    }

    if (actor.downed) {
      actor.anim = 'downed';
      actor.revive += dt * 0.08;
      this.tryRevive(actor, dt);
      this.syncActor(actor);
      this.updateActorCamera(actor, cam, input, dt, false);
      return;
    }

    if (input.vehicle) this.toggleVehicle(actor);
    if (actor.inVehicle) {
      actor.anim = 'drive';
      actor.pos.copy(this.vehicle.position);
      actor.rig.root.visible = false;
      if (this.partner && actor.index === 0) this.partner.rig.root.visible = false;
      if (input.cameraMode || input.cinematicDrive) cam.toggleCinematicDriving();
      this.updateActorCamera(actor, cam, input, dt, false);
      return;
    }
    actor.rig.root.visible = cam.state.activeMode !== 'firstPerson';

    if (input.cameraMode) cam.cycleMode();
    if (input.shoulder) cam.swapShoulder();
    if (input.wheel) {
      const pick = this.wheelPick(input);
      if (pick >= 0) this.switchWeapon(actor, pick);
    } else if (input.weaponSlot) this.switchWeapon(actor, input.weaponSlot - 1);
    else if (input.switchWeapon || input.scroll) this.switchWeapon(actor, (actor.slot + (input.scroll || 1) + actor.weapons.length) % actor.weapons.length);

    if (input.ability) this.activateAbility(actor);
    if (input.reload) this.startReload(actor);
    if (input.crouch) actor.crouch = !actor.crouch;
    actor.aiming = input.aim;
    actor.sprint = input.sprint && !actor.crouch && !actor.aiming;

    const speed = actor.sprint ? 8.4 : actor.crouch ? 2.4 : actor.aiming ? 3.2 : 5.1;
    const focusMul = actor.character === 'guardOne' && actor.abilityActive > 0 ? 1.15 : 1;
    const forward = this.moveForward.set(-Math.sin(cam.yaw), 0, -Math.cos(cam.yaw));
    const right = this.moveRight.set(Math.cos(cam.yaw), 0, -Math.sin(cam.yaw));
    const wish = this.moveWish.set(0, 0, 0);
    wish.addScaledVector(forward, -input.moveY);
    wish.addScaledVector(right, input.moveX);
    if (wish.lengthSq() > 1) wish.normalize();
    actor.vel.x = wish.x * speed * focusMul;
    actor.vel.z = wish.z * speed * focusMul;
    if (wish.lengthSq() > 0.01) actor.yaw = Math.atan2(wish.x, wish.z);

    if (input.jump && actor.grounded) {
      actor.vel.y = this.nearMantle(actor) ? 6.4 : 7.2;
      actor.grounded = false;
      if (this.nearMantle(actor)) {
        actor.actionAnim = 'mantle';
        actor.actionHold = 0.45;
      }
    }
    actor.vel.y -= 18 * dt;
    const height = actor.crouch ? 1.2 : 1.75;
    this.physics.applyMotion(`player-${actor.index}`, actor.pos, actor.vel, dt, 0.38, height, this.world.colliders);
    this.containActor(actor.pos, 0.5);
    const gy = groundHeight(actor.pos.x, actor.pos.z, actor.pos.y);
    if (actor.pos.y <= gy) {
      actor.pos.y = gy;
      actor.vel.y = 0;
      actor.grounded = true;
    } else actor.grounded = false;

    if (actor.actionHold > 0) actor.anim = actor.actionAnim;
    else if (!actor.grounded && this.nearMantle(actor)) actor.anim = actor.actionAnim === 'mantle' ? 'mantle' : 'climb';
    else if (!actor.grounded) actor.anim = 'jump';
    else if (actor.hitFlash > 0) actor.anim = 'hit';
    else if (weapon.reloading > 0) actor.anim = 'reload';
    else if (input.fire) actor.anim = 'fire';
    else if (actor.crouch && actor.aiming && this.nearMantle(actor)) actor.anim = 'peek';
    else if (actor.aiming) actor.anim = 'aim';
    else if (actor.crouch && this.nearMantle(actor)) actor.anim = 'cover';
    else if (actor.crouch) actor.anim = 'crouch';
    else if (actor.sprint && wish.lengthSq() > 0.1) actor.anim = 'sprint';
    else if (wish.lengthSq() > 0.1) actor.anim = 'walk';
    else actor.anim = 'idle';

    if (wish.lengthSq() > 0.1 && actor.grounded) {
      actor.footTimer -= dt;
      if (actor.footTimer <= 0) {
        this.audio.footstep(actor.sprint);
        actor.footTimer = actor.sprint ? 0.28 : 0.42;
      }
    }

    if (input.melee) this.melee(actor);
    if (!input.fire) actor.fireHeld = false;
    if (input.fire && weapon.reloading <= 0) this.tryFire(actor, cam);
    if (input.interact) this.tryInteract(actor);

    this.syncActor(actor);
    if (cam.state.activeMode === 'firstPerson') actor.rig.root.visible = false;
    this.updateActorCamera(actor, cam, input, dt, actor.aiming);
  }

  private updateActorCamera(actor: Actor, cam: BankdrillCameraSystem, input: PlayerInput, dt: number, aiming: boolean): void {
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
      vehicleYaw: this.vehicle.yaw,
      vehicleSpeed: this.vehicle.speed,
      cinematic: false,
      characterHeight: actor.crouch ? 1.2 : 1.75,
    };
    const target = actor.inVehicle ? this.vehicle.position : actor.pos;
    cam.update(dt, target, input.lookX, input.lookY, aiming, this.world.colliders, ctx);
  }

  private wheelPick(input: PlayerInput): number {
    if (Math.abs(input.moveX) + Math.abs(input.moveY) < 0.4 && !input.fire) return -1;
    const ang = Math.atan2(input.moveX, -input.moveY);
    const idx = Math.round(((ang + Math.PI) / (Math.PI * 2)) * 5) % 5;
    return idx;
  }

  private switchWeapon(actor: Actor, slot: number): void {
    actor.slot = THREE.MathUtils.clamp(slot, 0, actor.weapons.length - 1);
    attachWeapon(actor.rig, createWeaponMesh(actor.weapons[actor.slot].id, this.mats));
  }

  private startReload(actor: Actor): void {
    const w = actor.weapons[actor.slot];
    const def = WEAPONS[w.id];
    if (w.reloading > 0 || w.mag >= def.magSize || w.reserve <= 0) return;
    w.reloading = def.reloadTime;
    this.audio.reload();
  }

  private finishReload(w: WeaponState): void {
    const def = WEAPONS[w.id];
    const need = def.magSize - w.mag;
    const take = Math.min(need, w.reserve);
    w.mag += take;
    w.reserve -= take;
  }

  private tryFire(actor: Actor, cam: BankdrillCameraSystem): void {
    if (actor.character === 'civilianMan' || actor.character === 'civilianWoman') return;
    const w = actor.weapons[actor.slot];
    const def = WEAPONS[w.id];
    if (w.cooldown > 0 || w.mag <= 0) {
      if (w.mag <= 0) this.startReload(actor);
      return;
    }
    if (!def.automatic && actor.fireHeld) return;
    actor.fireHeld = true;
    w.mag -= 1;
    w.cooldown = 1 / def.fireRate;
    const spread = actor.aiming ? def.adsSpread : def.spread;
    const focus = actor.character === 'guardOne' && actor.abilityActive > 0 ? 0.45 : 1;
    const origin = this.shotOrigin.copy(cam.camera.position);
    const dir = this.shotDir.copy(cam.aimDirection());
    this.audio.gunshot(def.damage > 40 || def.pellets > 1);
    this.input.rumble(actor.index, 0.25, 0.5, 60);
    cam.addRecoil(def.recoil);
    cam.addTrauma(0.08);
    const muzzle = this.shotMuzzle.copy(actor.pos);
    muzzle.y += actor.crouch ? 1.1 : 1.45;
    this.effects.muzzle(muzzle);

    for (let p = 0; p < def.pellets; p++) {
      const shot = this.shotPellet.copy(dir);
      shot.x += (Math.random() - 0.5) * spread * focus;
      shot.y += (Math.random() - 0.5) * spread * focus;
      shot.z += (Math.random() - 0.5) * spread * focus;
      shot.normalize();
      this.hitscan(origin, shot, def.range, def.damage, actor);
    }
  }

  private hitscan(origin: THREE.Vector3, dir: THREE.Vector3, range: number, damage: number, source: Actor | null): void {
    let best = range;
    let hitEnemy: Enemy | null = null;
    let hitActor: Actor | null = null;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const t = this.raySphere(origin, dir, this.sphereCenter.copy(e.pos).setY(e.pos.y + 1.1), 0.55);
      if (t !== null && t < best) {
        best = t;
        hitEnemy = e;
        hitActor = null;
      }
    }
    let hitIntruder: IntruderActor | null = null;
    if (this.mission01?.inGameplay && this.mission01Manager) {
      for (const intruder of this.mission01Manager.combatTargets()) {
        const t = this.raySphere(origin, dir, this.sphereCenter.copy(intruder.pos).setY(intruder.pos.y + 1.1), 0.55);
        if (t !== null && t < best) {
          best = t;
          hitIntruder = intruder;
          hitEnemy = null;
          hitActor = null;
        }
      }
    }
    const victims = [...this.players, ...(this.partner ? [this.partner] : [])];
    if (!source) {
      for (const a of victims) {
        const t = this.raySphere(origin, dir, this.sphereCenter.copy(a.pos).setY(a.pos.y + 1.1), 0.5);
        if (t !== null && t < best) {
          best = t;
          hitActor = a;
          hitEnemy = null;
        }
      }
    }
    const end = this.shotEnd.copy(origin).addScaledVector(dir, best);
    this.effects.tracer(origin, end);
    if (hitIntruder && this.mission01Manager) {
      const bonus = source?.character === 'guardTwo' && source.abilityActive > 0 ? 1.35 : 1;
      const stopped = this.mission01Manager.intruders.damage(hitIntruder, damage * bonus);
      this.hitMarker = 0.12;
      this.audio.hit();
      this.effects.impact(end, dir.clone().negate());
      if (stopped) {
        this.mission01Manager.stopIntruder(hitIntruder);
        this.score += 400;
        this.ui.toast(`${hitIntruder.name} stopped · ${this.mission01Manager.intruders.stoppedCount}/4 Intruders Stopped`);
      }
    } else if (hitEnemy) {
      const bonus = source?.character === 'guardTwo' && source.abilityActive > 0 ? 1.35 : 1;
      hitEnemy.health -= damage * bonus;
      this.hitMarker = 0.12;
      this.audio.hit();
      this.effects.impact(end, dir.clone().negate());
      if (hitEnemy.health <= 0) this.killEnemy(hitEnemy);
    } else if (hitActor) {
      this.damageActor(hitActor, damage * 0.55);
      this.effects.impact(end, dir.clone().negate());
    } else if (best < range) {
      this.effects.impact(end, new THREE.Vector3(0, 1, 0));
    }
  }

  private raySphere(origin: THREE.Vector3, dir: THREE.Vector3, center: THREE.Vector3, radius: number): number | null {
    const oc = this.sphereOc.copy(origin).sub(center);
    const b = oc.dot(dir);
    const c = oc.dot(oc) - radius * radius;
    const disc = b * b - c;
    if (disc < 0) return null;
    const t = -b - Math.sqrt(disc);
    return t > 0 ? t : null;
  }

  private killEnemy(enemy: Enemy): void {
    enemy.alive = false;
    enemy.state = 'dead';
    enemy.rig.root.visible = false;
    this.score += enemy.kind === 'boss' ? 500 : 100;
  }

  private damageActor(actor: Actor, amount: number): void {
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
    this.cameras[actor.index]?.addTrauma(0.28);
    this.input.rumble(actor.index, 0.6, 0.3, 120);
    if (actor.health <= 0) {
      actor.health = 0;
      actor.downed = true;
      actor.revive = 0;
    }
  }

  private melee(actor: Actor): void {
    actor.anim = 'melee';
    actor.actionAnim = 'melee';
    actor.actionHold = 0.48;
    this.cameras[actor.index]?.addTrauma(0.22);
    this.input.rumble(actor.index, 0.45, 0.35, 90);
    for (const e of this.enemies) {
      if (!e.alive) continue;
      if (e.pos.distanceTo(actor.pos) < 2.1) {
        e.health -= 45;
        if (e.health <= 0) this.killEnemy(e);
      }
    }
    if (this.mission01?.inGameplay && this.mission01Manager) {
      for (const intruder of this.mission01Manager.combatTargets()) {
        if (intruder.pos.distanceTo(actor.pos) < 2.1) {
          const stopped = this.mission01Manager.intruders.damage(intruder, 45);
          if (stopped) {
            this.mission01Manager.stopIntruder(intruder);
            this.score += 400;
          }
        }
      }
    }
  }

  private activateAbility(actor: Actor): void {
    if (actor.character !== 'guardOne' && actor.character !== 'guardTwo') return;
    if (actor.ability < 1) return;
    actor.ability = 0;
    if (actor.character === 'guardOne') {
      actor.abilityActive = 3.2;
      const dash = new THREE.Vector3(-Math.sin(actor.yaw), 0, -Math.cos(actor.yaw));
      const dashDt = 1 / 60;
      dash.multiplyScalar(4.5 / dashDt);
      this.physics.applyMotion(`player-${actor.index}`, actor.pos, dash, dashDt, 0.38, 1.75, this.world.colliders);
    } else {
      actor.abilityActive = 4.5;
    }
    this.ui.toast(actor.character === 'guardOne' ? 'Precision Focus / Tactical Dash' : 'Ballistic Shield / Heavy Suppression');
  }

  private holdAction(actor: Actor, anim: AnimState, seconds = 0.7): void {
    actor.anim = anim;
    actor.actionAnim = anim;
    actor.actionHold = seconds;
  }

  private tryInteract(actor: Actor): void {
    if (this.mission01?.inGameplay && this.mission01Manager) {
      const handled = this.mission01Manager.interact(actor.pos);
      if (handled) {
        this.ui.toast(handled);
        const rescue = /rescued|following|Civilian/i.test(handled);
        const hack = /Security|Vault|terminal|secured/i.test(handled);
        this.holdAction(actor, rescue ? 'rescue' : hack ? 'hack' : 'interact');
        return;
      }
    }
    let best = null as (typeof this.world.interactables)[0] | null;
    let bestD = 999;
    for (const it of this.world.interactables) {
      const d = Math.hypot(actor.pos.x - it.x, actor.pos.z - it.z) + Math.abs(actor.pos.y - it.y) * 0.6;
      if (d < it.radius && d < bestD) {
        best = it;
        bestD = d;
      }
    }
    if (!best) {
      if (actor.pos.distanceTo(this.vehicle.position) < 3.2) this.toggleVehicle(actor);
      return;
    }
    this.holdAction(actor, best.kind === 'civilian' || best.kind === 'vip' ? 'rescue' : best.kind === 'terminal' || best.kind === 'vault' ? 'hack' : 'interact');
    if (this.mission01?.inGameplay && best.kind !== 'elevator' && best.kind !== 'door' && best.kind !== 'vault') return;
    if (best.id.startsWith('m1-') && !this.mission01?.inGameplay) return;
    if (best.kind === 'elevator') {
      const floors = [0, 6, 12, 18, 42, -10];
      const idx = floors.findIndex((f) => Math.abs(actor.pos.y - f) < 1.2);
      const next = floors[(Math.max(0, idx) + 1) % floors.length];
      actor.pos.set(13.2, next === -10 ? -10 : next, next === -10 ? -30 : -46);
      this.physics.place(`player-${actor.index}`, actor.pos, 0.38, 1.75);
      this.ui.toast(next === -10 ? 'Vault Level' : `Floor ${next}`);
    } else if (best.id === 'stairs-vault') {
      actor.pos.set(0, -10, -28);
      this.physics.place(`player-${actor.index}`, actor.pos, 0.38, 1.75);
    } else if (best.id === 'stairs-up') {
      actor.pos.set(0, 0, -50);
      this.physics.place(`player-${actor.index}`, actor.pos, 0.38, 1.75);
    } else if (best.kind === 'vault') {
      this.vaultOpen = !this.vaultOpen;
    } else if (best.kind === 'civilian' || best.kind === 'vip') {
      if (!best.used) {
        best.used = true;
        this.rescued += 1;
        this.score += 150;
        this.ui.toast('Civilian secured');
      }
    } else if (best.kind === 'gold' || best.kind === 'crate') {
      if (!best.used) {
        best.used = true;
        if (best.kind === 'gold') this.goldRecovered += 1;
        else this.crates += 1;
        this.score += 120;
        this.ui.toast(best.label);
      }
    } else if (best.kind === 'terminal') {
      if (!best.used) {
        best.used = true;
        this.nodes += 1;
        this.score += 80;
        this.ui.toast('System restored');
      }
    } else if (best.kind === 'extract') {
      this.patrolDone = true;
    }
  }

  private toggleVehicle(actor: Actor): void {
    if (actor.inVehicle) {
      actor.inVehicle = false;
      this.vehicle.occupied = false;
      const exitX = this.vehicle.position.x + 2.2;
      const exitZ = this.vehicle.position.z;
      actor.pos.set(exitX, groundHeight(exitX, exitZ, this.vehicle.position.y), exitZ);
      this.physics.place(`player-${actor.index}`, actor.pos, 0.38, 1.75);
      actor.rig.root.visible = true;
      this.cameras[actor.index]?.beginBlendFrom(this.cameras[actor.index].camera, 0.55);
      return;
    }
    if (actor.pos.distanceTo(this.vehicle.position) < 3.4 && !this.vehicle.occupied) {
      actor.inVehicle = true;
      this.vehicle.occupied = true;
      this.cameras[actor.index]?.beginBlendFrom(this.cameras[actor.index].camera, 0.55);
    }
  }

  private updateVehicle(input: PlayerInput, dt: number): void {
    if (!this.vehicle.occupied) return;
    const throttle = -input.moveY;
    const steer = input.moveX;
    const prevSpeed = this.vehicle.speed;
    this.vehicle.update(dt, throttle, steer, input.crouch, this.world.colliders, this.physics);
    if (Math.abs(prevSpeed) - Math.abs(this.vehicle.speed) > 4.5) {
      for (const cam of this.cameras) cam.addTrauma(0.35);
    }
    this.audio.engine(Math.abs(this.vehicle.speed) / 20);
    if (this.mission?.vehiclePatrol && this.vehicle.position.distanceTo(new THREE.Vector3(PATROL_POINT.x, PATROL_POINT.y, PATROL_POINT.z)) < 12) {
      this.patrolDone = true;
    }
  }

  private updatePartner(partner: Actor, dt: number): void {
    const player = this.players[0];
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
      const target = this.nearestCombatant(partner.pos) ?? player;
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
        this.physics.applyMotion('partner', partner.pos, vel, dt, 0.38, 1.75, this.world.colliders);
      } else partner.anim = 'aim';
      partner.pos.y = groundHeight(partner.pos.x, partner.pos.z, partner.pos.y);
      this.physics.place('partner', partner.pos, 0.38, 1.75);
      this.containActor(partner.pos, 0.5);
      const enemy = this.nearestCombatant(partner.pos);
      if (enemy && partner.pos.distanceTo(enemy.pos) < 28) {
        partner.anim = 'fire';
        const origin = partner.pos.clone().add(new THREE.Vector3(0, 1.4, 0));
        const dir = enemy.pos.clone().add(new THREE.Vector3(0, 1.1, 0)).sub(origin).normalize();
        if (Math.random() < dt * 3.2) this.hitscan(origin, dir, 40, 16, partner);
      }
    }
    partner.animTime += dt;
    this.syncActor(partner);
  }

  private tryRevive(actor: Actor, dt: number): void {
    const helpers = [...this.players, ...(this.partner ? [this.partner] : [])].filter((a) => a !== actor && !a.downed);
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
      const spawn = this.mission?.spawn ?? { x: 0, y: 0, z: 8 };
      actor.pos.set(spawn.x, spawn.y, spawn.z);
      this.physics.place(`player-${actor.index}`, actor.pos, 0.38, 1.75);
    }
  }

  private nearestEnemy(from: THREE.Vector3): Enemy | null {
    let best: Enemy | null = null;
    let d = 999;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      const dist = e.pos.distanceTo(from);
      if (dist < d) {
        d = dist;
        best = e;
      }
    }
    return best;
  }

  private nearestCombatant(from: THREE.Vector3): { pos: THREE.Vector3 } | null {
    if (this.mission01?.inGameplay && this.mission01Manager) {
      let best: IntruderActor | null = null;
      let d = 999;
      for (const intruder of this.mission01Manager.combatTargets()) {
        const dist = intruder.pos.distanceTo(from);
        if (dist < d) {
          d = dist;
          best = intruder;
        }
      }
      if (best) return best;
    }
    return this.nearestEnemy(from);
  }

  private updateEnemies(dt: number): void {
    const targets = [...this.players, ...(this.partner ? [this.partner] : [])].filter((a) => !a.downed);
    if (!targets.length) return;
    for (const e of this.enemies) {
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
        this.physics.applyMotion(`enemy-${this.enemies.indexOf(e)}`, e.pos, vel, dt, 0.4, 1.75, this.world.colliders);
      }
      e.pos.y = groundHeight(e.pos.x, e.pos.z, e.pos.y);
      this.physics.place(`enemy-${this.enemies.indexOf(e)}`, e.pos, 0.4, 1.75);
      this.containActor(e.pos, 0.5);
      e.fireCd -= dt;
      if (see && e.fireCd <= 0 && best < (e.kind === 'sniper' ? 60 : 28)) {
        e.fireCd = e.kind === 'sniper' ? 1.8 : e.kind === 'boss' ? 0.35 : 0.7;
        const origin = e.pos.clone().add(new THREE.Vector3(0, 1.4, 0));
        const aim = target.pos.clone().add(new THREE.Vector3(0, 1.2, 0)).sub(origin).normalize();
        aim.x += (Math.random() - 0.5) * 0.06;
        aim.z += (Math.random() - 0.5) * 0.06;
        const dmg = e.kind === 'boss' ? 16 : e.kind === 'sniper' ? 22 : e.kind === 'heavy' ? 12 : 9;
        this.hitscan(origin, aim, 70, dmg, null);
        this.audio.gunshot(e.kind === 'sniper' || e.kind === 'boss');
      }
      e.rig.root.position.copy(e.pos);
      e.rig.root.rotation.y = e.yaw;
      animateHumanoid(e.rig, see ? 'aim' : 'walk', performance.now() / 1000, 3, 0);
    }
  }

  private updateMission(dt: number): void {
    this.hitMarker = Math.max(0, this.hitMarker - dt);
    if (this.freeRoam || !this.mission) return;
    this.missionTimer -= dt;
    const alive = this.enemies.filter((e) => e.alive).length;
    if (alive === 0 && this.wave < this.mission.waves) this.spawnWave();

    if (this.mission.id === 4 && this.rescued > 0) this.extractHold += dt;

    const wavesDone = this.wave >= this.mission.waves && alive === 0;
    const rescueOk = this.rescued >= this.mission.rescueCivilians;
    const goldOk = this.goldRecovered >= this.mission.recoverGold;
    const nodesOk = this.mission.id !== 3 && this.mission.id !== 7 ? true : this.nodes >= 3;
    const cratesOk = this.mission.id !== 6 ? true : this.crates >= 3;
    const patrolOk = !this.mission.vehiclePatrol || this.patrolDone;
    const extractOk = this.mission.id !== 4 || this.extractHold >= 30;

    if (wavesDone && rescueOk && goldOk && nodesOk && cratesOk && patrolOk && extractOk) this.completeMission();
    if (this.missionTimer <= 0) this.failMission('The countdown expired.');
    if (this.players.every((p) => p.downed) && (!this.partner || this.partner.downed)) this.failMission('The defense team is down.');
  }

  private completeMission(): void {
    if (!this.mission) return;
    const id = this.mission.id;
    if (!this.save.campaignCompleted.includes(id)) this.save.campaignCompleted.push(id);
    this.save.campaignUnlocked = Math.max(this.save.campaignUnlocked, Math.min(10, id + 1));
    const finalScore = this.score + Math.floor(this.missionTimer);
    const rank = rankFromMissionScore(finalScore, this.missionTimer, this.mission.timeLimit);
    const awarded = currencyForMissionRank(rank, finalScore);
    this.save.scores[this.mission.key] = Math.max(this.save.scores[this.mission.key] ?? 0, finalScore);
    this.save.missionRanks[this.mission.key] = rank;
    this.save.currency += awarded;
    this.save.lastMissionId = id;
    this.lastCompletedMission = id;
    unlockAchievement(this.save, `mission-${id}`);
    const campaignDone = this.save.campaignCompleted.length >= 10;
    if (campaignDone) unlockAchievement(this.save, 'vault-legend');
    writeSave(this.save);
    const result: MissionResult = {
      success: true,
      missionId: id,
      title: this.mission.title,
      location: this.mission.location,
      score: finalScore,
      rank,
      currencyAwarded: awarded,
      currencyTotal: this.save.currency,
      remainingTime: this.missionTimer,
      rescued: this.rescued,
      goldRecovered: this.goldRecovered,
      wavesCleared: this.wave,
      waveTotal: this.mission.waves,
      lines: [
        { label: 'Combat Score', value: this.score },
        { label: 'Time Bonus', value: Math.floor(this.missionTimer) },
        { label: 'Civilian Rescues', value: this.rescued * 150 },
        { label: 'Treasure / Objective', value: (this.goldRecovered + this.nodes + this.crates) * 120 },
      ],
      unlockedNext: id < 10 ? id + 1 : null,
      campaignComplete: campaignDone,
    };
    this.mission = null;
    this.input.exitLock();
    if (campaignDone) {
      this.screen = 'campaignComplete';
      this.ui.setCampaignComplete();
      this.ui.show('campaign-complete');
      return;
    }
    this.screen = 'missionComplete';
    this.ui.setMissionResult(result);
    this.ui.show('complete');
  }

  private failMission(reason: string): void {
    this.lastFailedMission = this.mission?.id ?? 1;
    this.screen = 'missionFailed';
    this.ui.setFailed(reason);
    this.ui.show('failed');
    this.input.exitLock();
    this.mission = null;
  }

  private updateHud(): void {
    const p = this.players[0];
    if (!p) return;
    const w = p.weapons[p.slot];
    const prompt = this.currentPrompt(p);
    this.ui.setWheel(this.input.sample(0, this.mode === 'coop').wheel, w.id);
    this.ui.updateHud({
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
      mission: this.freeRoam ? 'Free Roam — Rochester HQ' : this.mission?.title ?? 'Standby',
      objective: this.currentObjective(),
      timer: this.freeRoam ? 0 : Math.max(0, this.missionTimer),
      prompt,
      fps: this.fps,
      frameMs: this.fps > 0 ? 1000 / this.fps : this.frameMs,
      weather: this.weather.kind,
      timeName: this.weather.timeName(),
      hit: this.hitMarker > 0,
      ads: p.aiming,
      downed: p.downed,
      score: this.score,
      currency: this.save.currency,
      glyphs: this.input.glyphs(0),
      cameraLabel: this.cameras[0]?.hudLabel() ?? 'Standard Third-Person · Right Shoulder',
      cameraLabelP2: this.cameras[1]?.hudLabel() ?? '',
      backend: `${this.physics.backend === 'rapier' ? 'Rapier' : 'AABB'} · ${this.rendererInfo.backend === 'webgl2' ? 'WebGL 2' : 'WebGL'}`,
      perf: this.save.graphics.showPerf
        ? `${this.streaming.stats.activeChunks}/${this.streaming.stats.totalChunks} chunks · ${this.streaming.stats.drawCalls} draws`
        : '',
      coop: this.mode === 'coop',
      character: p.character,
      partnerCharacter: this.freeRoam ? null : ((this.players[1] ?? this.partner)?.character ?? (p.character === 'guardOne' ? 'guardTwo' : 'guardOne')),
      p2: this.players[1]
        ? {
            health: this.players[1].health,
            armor: this.players[1].armor,
            weapon: WEAPONS[this.players[1].weapons[this.players[1].slot].id].name,
            mag: this.players[1].weapons[this.players[1].slot].mag,
            reserve: this.players[1].weapons[this.players[1].slot].reserve,
            ability: this.players[1].ability * 100,
          }
        : undefined,
    });
    this.ui.updateMission01Hud(this.mission01?.inGameplay && this.mission01Manager ? this.mission01Manager.hud() : null);
    const objectives = this.mission01?.inGameplay && this.mission01Manager
      ? [
          { x: 0, z: -40, label: 'HQ' },
          { x: -12, z: -40, label: 'Security' },
          { x: 0, z: -58, label: 'Vault' },
          { x: 0, z: -16, label: 'Evac' },
          ...this.mission01Manager.intruders.intruders
            .filter((i) => i.alive)
            .map((i) => ({ x: i.pos.x, z: i.pos.z, label: i.name })),
        ]
      : [];
    this.minimap.draw(
      { x: p.inVehicle ? this.vehicle.position.x : p.pos.x, z: p.inVehicle ? this.vehicle.position.z : p.pos.z, yaw: p.inVehicle ? this.vehicle.yaw : p.yaw },
      p.pos.y,
      objectives,
      nearBoundary(p.pos.x, p.pos.z),
    );
  }

  private containActor(pos: THREE.Vector3, radius: number): void {
    clampToMap(pos, radius);
    if (pos.y > -2 && pos.y < 3 && inRiverChannel(pos.x, pos.z)) {
      pos.x = pos.x < RIVER_X ? RIVER_X - RIVER_HALF - 2.2 : RIVER_X + RIVER_HALF + 2.2;
    }
  }

  private currentObjective(): string {
    if (this.freeRoam) return 'Explore HQ, vault, rooftop, streets, and the armored SUV.';
    if (this.mission01?.inGameplay && this.mission01Manager) return this.mission01Manager.hud().objective;
    if (!this.mission) return '';
    const alive = this.enemies.filter((e) => e.alive).length;
    return `${this.mission.objectives[0]} · Wave ${this.wave}/${this.mission.waves} · Hostiles ${alive}`;
  }

  private currentPrompt(actor: Actor): string {
    if (actor.inVehicle) return `${this.input.glyphs(actor.index).vehicle} Exit vehicle`;
    if (actor.pos.distanceTo(this.vehicle.position) < 3.4) return `${this.input.glyphs(actor.index).vehicle} Enter armored SUV`;
    if (this.mission01?.inGameplay && this.mission01Manager) {
      const m1 = this.mission01Manager.prompt(actor.pos, this.input.glyphs(actor.index).interact);
      if (m1) return m1;
    }
    for (const it of this.world.interactables) {
      const d = Math.hypot(actor.pos.x - it.x, actor.pos.z - it.z);
      if (d < it.radius && Math.abs(actor.pos.y - it.y) < 2.4 && !it.used) {
        return `${this.input.glyphs(actor.index).interact} ${it.label}`;
      }
    }
    if (actor.downed) return 'Downed — wait for revive';
    return '';
  }

  private nearMantle(actor: Actor): boolean {
    return this.world.covers.some((c) => Math.hypot(actor.pos.x - c.x, actor.pos.z - c.z) < 1.1);
  }

  private setArmoryPreview(open: boolean): void {
    this.armoryPreviewOpen = open;
    const canvas = this.ui.root.querySelector('#armory-action-canvas') as HTMLCanvasElement | null;
    canvas?.classList.toggle('hidden', !open);
    if (!open) return;
    this.armoryPreviewAction = 'idle';
    this.ensureArmoryPreview();
    this.rebuildArmoryPreviewRig();
  }

  private ensureArmoryPreview(): void {
    const canvas = this.ui.root.querySelector('#armory-action-canvas') as HTMLCanvasElement | null;
    if (!canvas) return;
    if (!this.armoryPreviewRenderer) {
      this.armoryPreviewRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
      this.armoryPreviewRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      this.armoryPreviewRenderer.outputColorSpace = THREE.SRGBColorSpace;
      this.armoryPreviewScene.background = new THREE.Color(0x0b0d12);
      const hemi = new THREE.HemisphereLight(0xdde6f4, 0x2a2418, 1.45);
      const key = new THREE.DirectionalLight(0xffe2b8, 2.1);
      key.position.set(2.2, 3.4, 2.8);
      const fill = new THREE.DirectionalLight(0x8aa4c8, 0.85);
      fill.position.set(-2.4, 1.6, 1.2);
      const rim = new THREE.DirectionalLight(0xffffff, 0.55);
      rim.position.set(0, 2.2, -2.4);
      this.armoryPreviewScene.add(hemi, key, fill, rim);
      const floor = new THREE.Mesh(
        new THREE.CircleGeometry(1.35, 32),
        new THREE.MeshStandardMaterial({ color: 0x141820, roughness: 0.92, metalness: 0.04 }),
      );
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = 0.001;
      this.armoryPreviewScene.add(floor);
      this.armoryPreviewCamera.position.set(0.55, 1.14, 4.05);
      this.armoryPreviewCamera.lookAt(0, 0.94, 0);
    }
    const width = Math.max(280, canvas.clientWidth || 420);
    const height = Math.max(240, canvas.clientHeight || 300);
    this.armoryPreviewRenderer.setSize(width, height, false);
    this.armoryPreviewCamera.aspect = width / height;
    this.armoryPreviewCamera.updateProjectionMatrix();
  }

  private rebuildArmoryPreviewRig(): void {
    if (this.armoryPreviewRig) {
      this.armoryPreviewScene.remove(this.armoryPreviewRig.root);
      this.armoryPreviewRig = null;
    }
    const id = this.save.selectedCharacter;
    const rig = createHumanoid(id, this.mats, { maskOn: this.save.loadouts[id].maskOn });
    const weapon = this.save.loadouts[id].primary;
    attachWeapon(rig, createWeaponMesh(weapon, this.mats));
    rig.root.rotation.y = 0;
    this.armoryPreviewScene.add(rig.root);
    this.armoryPreviewRig = rig;
  }

  private updateArmoryPreview(dt: number): void {
    const armory = this.ui.root.querySelector('#screen-armory');
    if (!this.armoryPreviewOpen || !armory || armory.classList.contains('hidden')) return;
    this.ensureArmoryPreview();
    if (!this.armoryPreviewRig || this.armoryPreviewRig.root.userData.kind !== this.save.selectedCharacter) {
      this.rebuildArmoryPreviewRig();
    }
    if (!this.armoryPreviewRig || !this.armoryPreviewRenderer) return;
    this.armoryPreviewTime += dt;
    animateHumanoid(this.armoryPreviewRig, this.armoryPreviewAction, this.armoryPreviewTime, 0, -0.08);
    this.armoryPreviewRig.root.rotation.y = 0;
    if (this.armoryPreviewAction === 'downed') {
      this.armoryPreviewCamera.position.set(2.35, 1.42, 1.55);
      this.armoryPreviewCamera.lookAt(0, 0.32, 0);
    } else if (this.armoryPreviewAction === 'mantle' || this.armoryPreviewAction === 'climb') {
      this.armoryPreviewCamera.position.set(0.28, 1.28, 4.2);
      this.armoryPreviewCamera.lookAt(0, 1.08, 0);
    } else {
      this.armoryPreviewCamera.position.set(0.22, 1.16, 3.85);
      this.armoryPreviewCamera.lookAt(0, 0.96, 0);
    }
    this.armoryPreviewRenderer.render(this.armoryPreviewScene, this.armoryPreviewCamera);
  }

  private syncActor(actor: Actor): void {
    actor.rig.root.position.copy(actor.pos);
    actor.rig.root.rotation.y = actor.yaw;
    if (actor.character === 'guardOne' || actor.character === 'guardTwo') {
      setMask(actor.rig, this.save.loadouts[actor.character].maskOn, actor.character);
    }
    animateHumanoid(actor.rig, actor.anim, actor.animTime, actor.vel.length(), actor.aiming ? -0.1 : 0);
  }

  private animateVault(dt: number): void {
    const target = this.vaultOpen ? Math.PI * 0.55 : 0;
    this.vaultAngle = THREE.MathUtils.damp(this.vaultAngle, target, 2.2, dt);
    this.world.vaultDoor.rotation.y = this.vaultAngle;
    this.world.vaultDoor.position.x = this.vaultOpen ? 2.4 : 0;
  }

  private render(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const cineCam =
      this.mission01 && (this.mission01.inCinematic || this.mission01.phase === 'failure')
        ? this.mission01.phase === 'characterSelect' || this.mission01.phase === 'failure'
          ? this.mission01.updateCinematic(0, w / h)
          : this.mission01.cinematic.camera
        : null;
    const inGameView = this.players.length > 0 && (this.screen === 'playing' || this.screen === 'paused' || this.screen === 'settings' || this.screen === 'cameraSettings' || this.screen === 'inventory' || this.screen === 'progress');
    if (inGameView && this.mode === 'coop' && this.players.length > 1) {
      this.renderer.setScissorTest(true);
      this.renderer.setViewport(0, 0, w / 2, h);
      this.renderer.setScissor(0, 0, w / 2, h);
      this.cameras[0].camera.aspect = w / 2 / h;
      this.cameras[0].camera.updateProjectionMatrix();
      this.drawCamera(this.cameras[0].camera, 0);
      this.renderer.setViewport(w / 2, 0, w / 2, h);
      this.renderer.setScissor(w / 2, 0, w / 2, h);
      this.cameras[1].camera.aspect = w / 2 / h;
      this.cameras[1].camera.updateProjectionMatrix();
      this.drawCamera(this.cameras[1].camera, 1);
      this.renderer.setScissorTest(false);
    } else {
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, w, h);
      const cam = cineCam ?? this.cameras[0].camera;
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      this.drawCamera(cam, 0);
    }
  }

  private drawCamera(camera: THREE.Camera, index: number): void {
    const post = this.post[index];
    if (post?.enabled && (this.players.length > 0 || this.mission01?.active) && this.mode !== 'coop') {
      post.setCamera(camera);
      post.render();
    } else {
      this.renderer.render(this.scene, camera);
    }
  }

  debugStartFreeRoam(): void {
    this.startFreeRoam();
  }

  debugTeleport(x: number, y: number, z: number): void {
    const actor = this.players[0];
    if (!actor) return;
    actor.inVehicle = false;
    this.vehicle.occupied = false;
    actor.pos.set(x, y, z);
    actor.rig.root.visible = true;
    this.physics.place('player-0', actor.pos, 0.38, 1.75);
    this.cameras[0].resetForSpawn(0);
    this.updateActorCamera(actor, this.cameras[0], {
      moveX: 0, moveY: 0, lookX: 0, lookY: 0, sprint: false, jump: false, crouch: false, interact: false,
      reload: false, aim: false, fire: false, wheel: false, switchWeapon: false, melee: false, pause: false,
      vehicle: false, shoulder: false, cameraMode: false, cinematicDrive: false, inventory: false, ability: false, weaponSlot: 0, scroll: 0,
    }, 0.016, false);
  }

  debugEnterVehicle(): void {
    const actor = this.players[0];
    if (!actor) return;
    actor.pos.copy(this.vehicle.position);
    this.toggleVehicle(actor);
    this.cameras[0].resetForSpawn(this.vehicle.yaw);
    this.updateActorCamera(actor, this.cameras[0], {
      moveX: 0, moveY: 0, lookX: 0, lookY: 0, sprint: false, jump: false, crouch: false, interact: false,
      reload: false, aim: false, fire: false, wheel: false, switchWeapon: false, melee: false, pause: false,
      vehicle: false, shoulder: false, cameraMode: false, cinematicDrive: false, inventory: false, ability: false, weaponSlot: 0, scroll: 0,
    }, 0.016, false);
  }

  debugDrive(throttle: number, steer: number, dt: number): void {
    if (!this.vehicle.occupied) this.debugEnterVehicle();
    this.vehicle.update(dt, throttle, steer, false, this.world.colliders, this.physics);
    const actor = this.players[0];
    if (!actor) return;
    actor.pos.copy(this.vehicle.position);
    actor.inVehicle = true;
    this.cameras[0].resetForSpawn(this.vehicle.yaw);
    this.updateActorCamera(actor, this.cameras[0], {
      moveX: 0, moveY: 0, lookX: 0, lookY: 0, sprint: false, jump: false, crouch: false, interact: false,
      reload: false, aim: false, fire: false, wheel: false, switchWeapon: false, melee: false, pause: false,
      vehicle: false, shoulder: false, cameraMode: false, cinematicDrive: false, inventory: false, ability: false, weaponSlot: 0, scroll: 0,
    }, 0.016, false);
  }

  debugPerf(): Record<string, unknown> {
    let point = 0;
    let pointActive = 0;
    let spot = 0;
    let dir = 0;
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.PointLight) {
        point += 1;
        if (obj.visible && obj.intensity > 0.01) pointActive += 1;
      } else if (obj instanceof THREE.SpotLight) spot += 1;
      else if (obj instanceof THREE.DirectionalLight) dir += 1;
    });
    return {
      fps: this.fps,
      frameMs: this.frameMs,
      calls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      pixelRatio: this.renderer.getPixelRatio(),
      shadowMapSize: this.weather.sun.shadow.mapSize.x,
      shadowType: this.renderer.shadowMap.type,
      postEnabled: this.post[0]?.enabled ?? false,
      preset: this.save.graphics.preset,
      lights: { point, pointActive, spot, dir, budget: this.lightBudget.activeCount },
      streaming: { ...this.streaming.stats },
    };
  }

  debugPose(): Record<string, unknown> {
    const actor = this.players[0];
    return {
      screen: this.screen,
      time: this.weather.timeName(),
      weather: this.weather.kind,
      exposure: this.renderer.toneMappingExposure,
      env: this.scene.environmentIntensity,
      player: actor ? { x: actor.pos.x, y: actor.pos.y, z: actor.pos.z, inVehicle: actor.inVehicle } : null,
      vehicle: { x: this.vehicle.position.x, z: this.vehicle.position.z, occupied: this.vehicle.occupied },
    };
  }

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    for (const c of this.cameras) {
      c.camera.aspect = w / h;
      c.camera.updateProjectionMatrix();
    }
    for (const p of this.post) p.setSize(w, h);
  };
}
