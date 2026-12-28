import type { ButtonGlyphs } from '../core/Input';
import type { FreeRoamCharacterId, WeaponId } from '../core/types';
import { CIVILIAN_CAST, WEAPON_ASSETS, playableAsset } from '../characters/assets';

export interface HudState {
  health: number;
  maxHealth: number;
  armor: number;
  maxArmor: number;
  ability: number;
  abilityName: string;
  weapon: string;
  weaponId: WeaponId;
  mag: number;
  reserve: number;
  mission: string;
  objective: string;
  timer: number;
  prompt: string;
  fps: number;
  frameMs: number;
  weather: string;
  timeName: string;
  hit: boolean;
  ads: boolean;
  downed: boolean;
  score: number;
  currency: number;
  glyphs: ButtonGlyphs;
  cameraLabel: string;
  cameraLabelP2: string;
  backend: string;
  perf?: string;
  coop: boolean;
  character: FreeRoamCharacterId;
  partnerCharacter: FreeRoamCharacterId | null;
  p2?: {
    health: number;
    armor: number;
    weapon: string;
    mag: number;
    reserve: number;
    ability: number;
  };
}

export class HudView {
  private root: HTMLElement;
  private hud: HTMLElement;

  constructor(root: HTMLElement, hud: HTMLElement) {
    this.root = root;
    this.hud = hud;
  }

  private hudEls: Record<string, HTMLElement | null> | null = null;
  private hudCache = '';

  private hudEl(id: string): HTMLElement | null {
    if (!this.hudEls) {
      const ids = [
        'hud-hp', 'hud-armor', 'hud-ability', 'hud-hp-num', 'hud-armor-num', 'hud-ability-num', 'hud-ability-name',
        'hud-weapon', 'hud-ammo', 'hud-weapon-img', 'hud-mission', 'hud-objective', 'hud-timer', 'hud-fps',
        'hud-backend', 'hud-perf', 'hud-weather', 'hud-score', 'hud-cash', 'hud-downed', 'hud-prompt',
        'hud-prompt-text', 'hud-prompt-portrait', 'crosshair', 'hitmarker', 'hud-controls', 'hud-camera',
        'hud-camera-p2', 'hud-p2', 'coop-split', 'hud-p2-hp', 'hud-p2-ammo', 'hud-badge-partner', 'hud-name',
        'hud-partner-name', 'hud-partner-role',
      ];
      this.hudEls = {};
      for (const key of ids) this.hudEls[key] = this.root.querySelector(`#${key}`);
    }
    return this.hudEls[id] ?? null;
  }

  updateHud(state: HudState): void {
    const hpPct = state.maxHealth > 0 ? (state.health / state.maxHealth) * 100 : 0;
    const armorPct = state.maxArmor > 0 ? (state.armor / state.maxArmor) * 100 : 0;
    const stamp = `${state.health}|${state.armor}|${state.ability}|${state.weapon}|${state.mag}|${state.reserve}|${state.mission}|${state.objective}|${Math.floor(state.timer)}|${state.fps.toFixed(0)}|${state.prompt}|${state.hit}|${state.ads}|${state.score}|${state.cameraLabel}|${state.perf ?? ''}`;
    if (stamp === this.hudCache) return;
    this.hudCache = stamp;
    const hp = this.hudEl('hud-hp');
    const armor = this.hudEl('hud-armor');
    const ability = this.hudEl('hud-ability');
    if (hp) hp.style.width = `${Math.max(0, hpPct)}%`;
    if (armor) armor.style.width = `${Math.max(0, armorPct)}%`;
    if (ability) ability.style.width = `${Math.max(0, state.ability)}%`;
    const hpNum = this.hudEl('hud-hp-num');
    const armorNum = this.hudEl('hud-armor-num');
    const abilityNum = this.hudEl('hud-ability-num');
    if (hpNum) hpNum.textContent = `${Math.max(0, Math.round(state.health))} / ${state.maxHealth}`;
    if (armorNum) armorNum.textContent = `${Math.max(0, Math.round(state.armor))} / ${state.maxArmor}`;
    if (abilityNum) abilityNum.textContent = `${Math.round(state.ability)}%`;
    hp?.parentElement?.classList.toggle('low', hpPct < 30);
    const abilityName = this.hudEl('hud-ability-name');
    if (abilityName) abilityName.textContent = state.abilityName;
    const weapon = this.hudEl('hud-weapon');
    const ammo = this.hudEl('hud-ammo');
    if (weapon) weapon.textContent = state.weapon;
    if (ammo) ammo.textContent = state.weapon === 'Unarmed' ? '—' : `${state.mag} / ${state.reserve}`;
    const weaponImg = this.hudEl('hud-weapon-img') as HTMLImageElement | null;
    const weaponArt = state.weapon === 'Unarmed' ? undefined : WEAPON_ASSETS[state.weaponId];
    weaponImg?.classList.toggle('hidden', !weaponArt);
    if (weaponImg && weaponArt && weaponImg.getAttribute('src') !== weaponArt.src) {
      weaponImg.src = weaponArt.src;
      weaponImg.alt = weaponArt.label;
    }
    const mission = this.hudEl('hud-mission');
    const objective = this.hudEl('hud-objective');
    if (mission) mission.textContent = state.mission;
    if (objective) objective.textContent = state.objective;
    const m = Math.floor(state.timer / 60);
    const s = Math.floor(state.timer % 60);
    const timer = this.hudEl('hud-timer');
    if (timer) timer.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    const fps = this.hudEl('hud-fps');
    if (fps) fps.textContent = `${state.fps.toFixed(0)} FPS · ${state.frameMs.toFixed(1)} ms`;
    const backend = this.hudEl('hud-backend');
    if (backend) backend.textContent = state.backend;
    const perf = this.hudEl('hud-perf');
    if (perf) {
      perf.textContent = state.perf ?? '';
      perf.classList.toggle('hidden', !state.perf);
    }
    const weather = this.hudEl('hud-weather');
    if (weather) weather.textContent = `${state.weather} · ${state.timeName}`;
    this.hud.classList.toggle('coop', state.coop);
    const score = this.hudEl('hud-score');
    if (score) score.textContent = String(state.score);
    const cash = this.hudEl('hud-cash');
    if (cash) cash.textContent = `$${state.currency}`;
    this.hudEl('hud-downed')?.classList.toggle('hidden', !state.downed);
    const prompt = this.hudEl('hud-prompt');
    const promptText = this.hudEl('hud-prompt-text');
    const promptPortrait = this.hudEl('hud-prompt-portrait') as HTMLImageElement | null;
    if (promptText) promptText.textContent = state.prompt;
    prompt?.classList.toggle('hidden', !state.prompt);
    const rescueMatch = CIVILIAN_CAST.find((c) => state.prompt.includes(c.name));
    promptPortrait?.classList.toggle('hidden', !rescueMatch);
    if (promptPortrait && rescueMatch) {
      promptPortrait.src = rescueMatch.portrait;
      promptPortrait.alt = rescueMatch.name;
    }
    this.hudEl('crosshair')?.classList.toggle('ads', state.ads);
    this.hudEl('hitmarker')?.classList.toggle('show', state.hit);
    const controls = this.hudEl('hud-controls');
    if (controls) {
      controls.textContent =
        `${state.glyphs.aim} Aim  ${state.glyphs.fire} Fire  ${state.glyphs.interact} Interact  ${state.glyphs.jump} Jump  ${state.glyphs.crouch} Crouch  ${state.glyphs.wheel} Wheel  ${state.glyphs.cameraMode} Cam  ${state.glyphs.shoulder} Shoulder  ${state.glyphs.melee} Melee  ${state.glyphs.inventory} Inventory`;
    }
    const camChip = this.hudEl('hud-camera');
    if (camChip) camChip.textContent = state.cameraLabel;
    const camChipP2 = this.hudEl('hud-camera-p2');
    if (camChipP2) camChipP2.textContent = state.cameraLabelP2;
    const p2 = this.hudEl('hud-p2');
    const split = this.hudEl('coop-split');
    p2?.classList.toggle('hidden', !state.coop);
    split?.classList.toggle('hidden', !state.coop);
    if (state.coop && state.p2) {
      const p2Max = state.maxHealth;
      const p2hp = this.hudEl('hud-p2-hp');
      const p2ammo = this.hudEl('hud-p2-ammo');
      if (p2hp) p2hp.style.width = `${Math.max(0, (state.p2.health / p2Max) * 100)}%`;
      if (p2ammo) p2ammo.textContent = `${state.p2.weapon}  ${state.p2.mag}/${state.p2.reserve}`;
    }
    this.setHudPortrait('#hud-badge-p1', state.character);
    const partnerBadge = this.hudEl('hud-badge-partner');
    partnerBadge?.classList.toggle('hidden', !state.partnerCharacter);
    if (state.partnerCharacter) this.setHudPortrait('#hud-badge-partner', state.partnerCharacter);
    const name = this.hudEl('hud-name');
    if (name) name.textContent = playableAsset(state.character).name;
    const partnerName = this.hudEl('hud-partner-name');
    if (partnerName) partnerName.textContent = state.partnerCharacter ? playableAsset(state.partnerCharacter).name : '';
    const partnerRole = this.hudEl('hud-partner-role');
    if (partnerRole) partnerRole.textContent = state.coop ? 'Player 2' : 'AI Partner';
  }

  private setHudPortrait(selector: string, id: FreeRoamCharacterId): void {
    const host = this.root.querySelector(selector);
    if (!host) return;
    const img = host.querySelector('img');
    const source = host.querySelector('source');
    const asset = playableAsset(id);
    if (img && img.getAttribute('src') !== asset.portrait) {
      img.src = asset.portrait;
      img.alt = asset.name;
    }
    if (source) source.removeAttribute('srcset');
  }

}
