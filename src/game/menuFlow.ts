import { maxArmor, maxHealth } from '../core/Progression';
import { writeSave } from '../core/Save';
import type { GameScreen, SaveData } from '../core/types';
import type { AudioEngine } from '../core/AudioEngine';
import type { InputManager } from '../core/Input';
import type { UI } from '../ui/UI';
import type { BankdrillCameraSettings, BankdrillCameraSystem } from './BankdrillCameraSystem';
import { saveCameraSettings } from './BankdrillCameraSystem';
import type { Actor } from './actors';
import type { WeatherSystem } from '../world/Weather';

export interface MenuHost {
  audio: AudioEngine;
  input: InputManager;
  ui: UI;
  save: SaveData;
  players: Actor[];
  partner: Actor | null;
  cameras: BankdrillCameraSystem[];
  cameraSettings: BankdrillCameraSettings;
  screen: GameScreen;
  inventoryFromPause: boolean;
  progressFromPause: boolean;
  settingsFromPause: boolean;
  cameraSettingsFromPause: boolean;
  inventoryReturn: 'title' | 'character' | 'pause';
  weather: WeatherSystem;
  applyGraphics: () => void;
}

export function openInventory(game: MenuHost): void {
  game.audio.ui();
  game.inventoryFromPause = game.players.length > 0 && (game.screen === 'playing' || game.screen === 'paused' || game.inventoryFromPause);
  game.inventoryReturn = game.inventoryFromPause ? 'pause' : game.screen === 'character' ? 'character' : 'title';
  if (game.screen === 'playing') {
    game.inventoryFromPause = true;
    game.inventoryReturn = 'pause';
  }
  game.screen = 'inventory';
  game.ui.mountInventory();
  game.ui.show('inventory');
  game.input.exitLock();
}

export function closeInventory(game: MenuHost): void {
  writeSave(game.save);
  applyLoadoutUpgrades(game);
  if (game.inventoryReturn === 'pause' && game.players.length > 0) {
    game.screen = 'paused';
    game.ui.show('pause');
    return;
  }
  if (game.inventoryReturn === 'character') {
    game.screen = 'character';
    game.ui.show('character');
    return;
  }
  game.screen = 'title';
  game.ui.refreshLists();
  game.ui.show('title');
}

export function applyLoadoutUpgrades(game: MenuHost): void {
  for (const actor of [...game.players, ...(game.partner ? [game.partner] : [])]) {
    const nextHealth = maxHealth(game.save);
    const nextArmor = maxArmor(game.save);
    actor.health += Math.max(0, nextHealth - actor.maxHealth);
    actor.armor += Math.max(0, nextArmor - actor.maxArmor);
    actor.maxHealth = nextHealth;
    actor.maxArmor = nextArmor;
  }
}

export function openProgress(game: MenuHost): void {
  game.audio.ui();
  game.progressFromPause = game.players.length > 0 && (game.screen === 'playing' || game.screen === 'paused' || game.progressFromPause);
  game.screen = 'progress';
  game.ui.refreshLists();
  game.ui.show('progress');
  game.input.exitLock();
}

export function closeProgress(game: MenuHost): void {
  if (game.progressFromPause && game.players.length > 0) {
    game.screen = 'paused';
    game.ui.show('pause');
    return;
  }
  game.screen = 'title';
  game.ui.show('title');
  game.ui.refreshLists();
}

export function openSettings(game: MenuHost): void {
  game.audio.ui();
  game.settingsFromPause = game.players.length > 0 && (game.screen === 'playing' || game.screen === 'paused' || game.screen === 'cameraSettings' || game.settingsFromPause);
  game.screen = 'settings';
  game.ui.show('settings');
  game.ui.mountCameraSettings(game.cameraSettings);
  game.input.exitLock();
}

export function openCameraSettings(game: MenuHost): void {
  game.audio.ui();
  game.cameraSettingsFromPause = game.players.length > 0 && (game.screen === 'playing' || game.screen === 'paused' || game.screen === 'settings' || game.cameraSettingsFromPause);
  game.screen = 'cameraSettings';
  game.ui.show('camera-settings');
  game.ui.mountCameraSettings(game.cameraSettings);
  game.input.exitLock();
}

export function closeCameraSettings(game: MenuHost): void {
  applyCameraSettings(game, game.ui.readCameraSettings() ?? game.cameraSettings, true);
  if (game.cameraSettingsFromPause && game.players.length > 0) {
    game.screen = 'paused';
    game.ui.show('pause');
    return;
  }
  if (game.settingsFromPause && game.players.length > 0) {
    game.screen = 'paused';
    game.ui.show('pause');
    return;
  }
  game.screen = 'title';
  game.ui.show('title');
}

export function applyCameraSettings(game: MenuHost, settings: BankdrillCameraSettings, persist: boolean): void {
  game.cameraSettings = settings;
  for (let i = 0; i < game.cameras.length; i++) game.cameras[i].applySettings({ ...settings });
  syncControlsFromCamera(game);
  game.input.settings = game.save.controls;
  if (persist) {
    saveCameraSettings(settings);
    writeSave(game.save);
  }
}

export function syncControlsFromCamera(game: MenuHost): void {
  game.save.controls.lookSensitivity = game.cameraSettings.sensitivity;
  game.save.controls.aimSensitivity = game.cameraSettings.aimSensitivity;
  game.save.controls.invertY = game.cameraSettings.invertY;
  game.save.controls.invertX = game.cameraSettings.invertX;
  game.save.controls.deadzone = game.cameraSettings.deadzone;
  game.save.controls.vibration = game.cameraSettings.vibration;
  game.save.controls.vibrationIntensity = game.cameraSettings.vibrationIntensity;
}

export function closeSettings(game: MenuHost): void {
  if (game.settingsFromPause && game.players.length > 0) {
    game.screen = 'paused';
    game.ui.show('pause');
    return;
  }
  game.screen = 'title';
  game.ui.show('title');
}

export function applySettings(game: MenuHost): void {
  game.ui.readSettings();
  const cam = game.ui.readCameraSettings();
  if (cam) applyCameraSettings(game, cam, true);
  game.input.settings = game.save.controls;
  game.audio.settings = game.save.audio;
  game.audio.applyVolumes();
  game.weather.setWeather(game.save.weather);
  game.weather.timeOfDay = game.save.timeOfDay;
  game.applyGraphics();
  writeSave(game.save);
}
