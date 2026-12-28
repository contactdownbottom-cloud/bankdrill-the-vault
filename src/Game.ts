import * as THREE from 'three';
import { AudioEngine } from './core/AudioEngine';
import { InputManager, type PlayerInput } from './core/Input';
import { loadSave, unlockAchievement, writeSave } from './core/Save';
import {
  MISSIONS,
  WEAPON_ORDER,
  WEAPONS,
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
  type BankdrillCameraSettings,
} from './game/BankdrillCameraSystem';
import { attachWeapon, createHumanoid, createWeaponMesh, type HumanoidRig } from './characters/Humanoid';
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
import { clampToMap, inGarage, inRiverChannel, inStorefront, RIVER_HALF, RIVER_X } from './world/layout';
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
import type { Actor, Enemy, WeaponState } from './game/actors';
import { ArmoryPreview } from './game/armoryPreview';
import { updateVehicle as updateVehicleControl } from './game/vehicleControl';
import {
  updatePlayer,
  updateActorCamera,
  hitscan,
  updatePartner,
  updateEnemies,
  updateMission,
  updateHud,
  syncActor,
} from './game/playLoop';
import { applyCameraSettings, applySettings, closeCameraSettings, closeInventory, closeProgress, closeSettings, openCameraSettings, openInventory, openProgress, openSettings, syncControlsFromCamera } from './game/menuFlow';
import { debugDrive, debugEnterVehicle, debugPerf, debugPose, debugStartFreeRoam, debugTeleport } from './game/debugHooks';
import {
  maxArmor,
  maxHealth,
  resetCampaignProgress,
} from './core/Progression';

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
  moveForward = new THREE.Vector3();
  moveRight = new THREE.Vector3();
  moveWish = new THREE.Vector3();
  shotOrigin = new THREE.Vector3();
  shotDir = new THREE.Vector3();
  shotEnd = new THREE.Vector3();
  shotMuzzle = new THREE.Vector3();
  sphereCenter = new THREE.Vector3();
  shotPellet = new THREE.Vector3();
  settingsFromPause = false;
  armoryPreview = new ArmoryPreview();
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
    syncControlsFromCamera(this);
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
      onSettings: () => openSettings(this),
      onCameraSettings: () => openCameraSettings(this),
      onCameraSettingsBack: () => closeCameraSettings(this),
      onCameraSettingsChange: (settings) => applyCameraSettings(this, settings, false),
      onSelectCharacter: (id) => {
        this.save.selectedCharacter = id;
        writeSave(this.save);
        this.ui.refreshLists();
        if (this.armoryPreview.open) this.armoryPreview.rebuild(this.save, this.mats);
      },
      onStartMission: (id) => this.startMission(id),
      onResume: () => this.resume(),
      onQuitToTitle: () => this.toTitle(),
      onSaveSettings: () => applySettings(this),
      onQualityPreset: (preset) => {
        this.save.graphics.preset = preset;
        this.adaptiveScale = 1;
        this.appliedQualityKey = '';
        this.applyGraphics();
        writeSave(this.save);
        this.ui.toast(`Graphics: ${preset}`);
      },
      onArmoryChange: () => writeSave(this.save),
      onArmoryPreview: (open) => this.armoryPreview.setOpen(open, this.ui.root, this.save, this.mats),
      onPreviewAction: (action) => {
        this.armoryPreview.action = action;
      },
      onSettingsBack: () => closeSettings(this),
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
      onOpenInventory: () => openInventory(this),
      onOpenProgress: () => openProgress(this),
      onInventoryBack: () => closeInventory(this),
      onProgressBack: () => closeProgress(this),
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

  startFreeRoam(): void {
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

  spawnWave(): void {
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

  applyGraphics(): void {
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
    this.armoryPreview.update(dt, this.ui.root, this.save, this.mats);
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
      openInventory(this);
      return;
    }

    for (let i = 0; i < this.players.length; i++) this.updatePlayer(this.players[i], inputs[i], this.cameras[i], dt);
    if (this.partner) this.updatePartner(this.partner, dt);
    this.updateEnemies(dt);
    updateVehicleControl(this, inputs[0], dt);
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
    updatePlayer(this, actor, input, cam, dt);
  }

  private updateActorCamera(actor: Actor, cam: BankdrillCameraSystem, input: PlayerInput, dt: number, aiming: boolean): void {
    updateActorCamera(this, actor, cam, input, dt, aiming);
  }

  private hitscan(origin: THREE.Vector3, dir: THREE.Vector3, range: number, damage: number, source: Actor | null): void {
    hitscan(this, origin, dir, range, damage, source);
  }

  private updatePartner(partner: Actor, dt: number): void {
    updatePartner(this, partner, dt);
  }

  private updateEnemies(dt: number): void {
    updateEnemies(this, dt);
  }

  private updateMission(dt: number): void {
    updateMission(this, dt);
  }

  private updateHud(): void {
    updateHud(this);
  }

  containActor(pos: THREE.Vector3, radius: number): void {
    clampToMap(pos, radius);
    if (pos.y > -2 && pos.y < 3 && inRiverChannel(pos.x, pos.z)) {
      pos.x = pos.x < RIVER_X ? RIVER_X - RIVER_HALF - 2.2 : RIVER_X + RIVER_HALF + 2.2;
    }
  }

  private syncActor(actor: Actor): void {
    syncActor(this, actor);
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
    debugStartFreeRoam(this);
  }

  debugTeleport(x: number, y: number, z: number): void {
    debugTeleport(this, x, y, z);
  }

  debugEnterVehicle(): void {
    debugEnterVehicle(this);
  }

  debugDrive(throttle: number, steer: number, dt: number): void {
    debugDrive(this, throttle, steer, dt);
  }

  debugPerf(): Record<string, unknown> {
    return debugPerf(this);
  }

  debugPose(): Record<string, unknown> {
    return debugPose(this);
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
