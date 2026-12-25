import {
  MISSIONS,
  WEAPON_ORDER,
  WEAPONS,
  type CharacterId,
  type GameMode,
  type GraphicsPreset,
  type SaveData,
  type WeaponId,
  type WeatherKind,
} from '../core/types';
import type { ButtonGlyphs } from '../core/Input';
import { CHARACTER_ASSETS, characterPicture } from '../characters/assets';
import { CameraSettingsMenu } from './CameraSettingsMenu';
import { loadCameraSettings, type BankdrillCameraSettings } from '../game/BankdrillCameraSystem';

export interface HudState {
  health: number;
  armor: number;
  ability: number;
  abilityName: string;
  weapon: string;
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
  glyphs: ButtonGlyphs;
  cameraLabel: string;
  cameraLabelP2: string;
  coop: boolean;
  character: CharacterId;
  partnerCharacter: CharacterId;
  p2?: {
    health: number;
    armor: number;
    weapon: string;
    mag: number;
    reserve: number;
    ability: number;
  };
}

type UiHandler = {
  onNewCampaign: () => void;
  onContinue: () => void;
  onCoop: () => void;
  onFreeRoam: () => void;
  onSettings: () => void;
  onCameraSettings?: () => void;
  onCameraSettingsBack?: () => void;
  onCameraSettingsChange?: (settings: BankdrillCameraSettings) => void;
  onSelectCharacter: (id: CharacterId) => void;
  onStartMission: (id: number) => void;
  onResume: () => void;
  onQuitToTitle: () => void;
  onSaveSettings: () => void;
  onArmoryChange: () => void;
  onSettingsBack: () => void;
  onCycleElevator?: (floor: number) => void;
  onSkipCinematic?: () => void;
  onSkipAllCinematic?: () => void;
  onMission01Confirm?: (character: CharacterId, coop: boolean) => void;
  onRetryMission?: () => void;
  onLaunchMission02?: () => void;
};

export class UI {
  root: HTMLElement;
  save: SaveData;
  handlers: UiHandler;
  private hud!: HTMLElement;
  private screens: Record<string, HTMLElement> = {};
  private m1Character: CharacterId = 'guardOne';
  private m1Coop = false;
  cameraMenu: CameraSettingsMenu | null = null;
  private cameraSettings: BankdrillCameraSettings = loadCameraSettings();

  constructor(root: HTMLElement, save: SaveData, handlers: UiHandler) {
    this.root = root;
    this.save = save;
    this.handlers = handlers;
    this.mount();
  }

  private mount(): void {
    this.root.innerHTML = `
      <div class="screen" id="screen-title">
        <div class="panel">
          <div class="title-layout">
            <div>
              <div class="brand">Rochester, NY · Headquarters Defense</div>
              <h1>BANKDRILL</h1>
              <h2>THE VAULT</h2>
              <p class="sub">Third-person urban action across downtown Rochester and the underground vault complex.</p>
              <div class="menu-col">
                <button class="menu-btn" data-act="continue">Continue Campaign</button>
                <button class="menu-btn" data-act="new">New Campaign</button>
                <button class="menu-btn" data-act="coop">Local 2-Player Co-op</button>
                <button class="menu-btn" data-act="roam">Free Roam Headquarters</button>
                <button class="menu-btn" data-act="settings">Settings</button>
                <button class="menu-btn" data-act="camera-settings">Camera Settings</button>
              </div>
            </div>
            <div class="title-heroes">
              ${characterPicture('guardOne', 'full', 'title-hero')}
              ${characterPicture('guardTwo', 'full', 'title-hero')}
            </div>
          </div>
        </div>
      </div>
      <div class="screen hidden" id="screen-character">
        <div class="panel">
          <div class="brand">Select Operative</div>
          <h2>Playable Guards</h2>
          <div class="row">
            <div class="card" data-char="guardOne">
              <div class="card-art">${characterPicture('guardOne', 'full', 'card-hero')}</div>
              <h3>Guard One</h3>
              <p class="muted">Athletic operative. Precision Focus and Tactical Dash. Optional balaclava. Pistol and SMG specialist.</p>
            </div>
            <div class="card" data-char="guardTwo">
              <div class="card-art">${characterPicture('guardTwo', 'full', 'card-hero')}</div>
              <h3>Guard Two</h3>
              <p class="muted">Heavy armored operative. Ballistic Shield Overdrive and Heavy Suppression. Signature gold AK-47.</p>
            </div>
          </div>
          <div class="row" style="margin-top:16px">
            <button class="menu-btn" data-act="to-armory">Armory / Loadout</button>
            <button class="menu-btn" data-act="to-briefing">Mission Select</button>
            <button class="menu-btn" data-act="char-back">Back</button>
          </div>
        </div>
      </div>
      <div class="screen hidden" id="screen-armory">
        <div class="panel">
          <div class="brand">Armory</div>
          <h2>Loadout & Appearance</h2>
          <div class="armory-hero" id="armory-hero"></div>
          <div class="settings-grid" id="armory-grid"></div>
          <button class="menu-btn" data-act="armory-back">Back</button>
        </div>
      </div>
      <div class="screen hidden" id="screen-briefing">
        <div class="panel">
          <div class="brand">Vault Defense Campaign</div>
          <h2>Mission Select</h2>
          <div class="menu-col" id="mission-list"></div>
          <p class="muted" id="briefing-text"></p>
          <button class="menu-btn" data-act="brief-back">Back</button>
        </div>
      </div>
      <div class="screen hidden" id="screen-settings">
        <div class="panel">
          <div class="brand">Systems</div>
          <h2>Settings</h2>
          <div class="settings-grid" id="settings-grid"></div>
          <div id="settings-camera-host"></div>
          <button class="menu-btn" data-act="camera-settings">Open Camera Settings</button>
          <button class="menu-btn" data-act="settings-back">Save & Back</button>
        </div>
      </div>
      <div class="screen hidden" id="screen-camera-settings">
        <div class="panel">
          <div id="camera-settings-host"></div>
          <button class="menu-btn" data-act="camera-settings-back">Save & Back</button>
        </div>
      </div>
      <div class="screen hidden" id="screen-pause">
        <div class="panel">
          <h2>Paused</h2>
          <div class="menu-col">
            <button class="menu-btn" data-act="resume">Resume</button>
            <button class="menu-btn" data-act="settings">Settings</button>
            <button class="menu-btn" data-act="camera-settings">Camera Settings</button>
            <button class="menu-btn" data-act="quit">Return to Title</button>
          </div>
        </div>
      </div>
      <div class="screen hidden" id="screen-complete">
        <div class="panel">
          <div class="brand">Mission Debrief</div>
          <h2>Mission Complete</h2>
          <p class="muted" id="complete-text"></p>
          <div id="debrief-body"></div>
          <div class="row" style="margin-top:16px">
            <button class="menu-btn hidden" id="btn-mission-02" data-act="mission-02">Launch Mission 02</button>
            <button class="menu-btn" data-act="quit">Return to HQ / Menu</button>
          </div>
        </div>
      </div>
      <div class="screen hidden" id="screen-failed">
        <div class="panel">
          <h2>Mission Failed</h2>
          <p class="muted" id="failed-text"></p>
          <div class="row">
            <button class="menu-btn hidden" id="btn-retry-m1" data-act="retry-mission">Retry Mission 01</button>
            <button class="menu-btn" data-act="quit">Main Menu</button>
          </div>
        </div>
      </div>
      <div class="cinematic hidden" id="cinematic-overlay">
        <div class="letterbox top"></div>
        <div class="letterbox bottom"></div>
        <div class="cine-copy">
          <div class="brand" id="cine-step">Step 1 / 9</div>
          <h2 id="cine-title">Cinematic Intro</h2>
          <p class="sub" id="cine-caption"></p>
        </div>
        <div class="dispatch hidden" id="dispatch-alert">
          <div class="brand">Emergency Dispatch</div>
          <h2>CODE RED — BANKDRILL HQ BREACH IN PROGRESS</h2>
        </div>
        <div class="cine-actions interactive">
          <button class="menu-btn" data-act="skip-cut">Skip / Next Cut</button>
          <button class="menu-btn" data-act="skip-all">Skip Intro</button>
        </div>
      </div>
      <div class="screen hidden" id="screen-m1-select">
        <div class="panel">
          <div class="brand">Step 7 / 9 · Character Selection</div>
          <h2>Choose Your Guard</h2>
          <p class="sub">Select Guard One or Guard Two, then drop straight into the headquarters fight.</p>
          <div class="row">
            <div class="card selected" data-m1-char="guardOne">
              <div class="card-art">${characterPicture('guardOne', 'full', 'card-hero')}</div>
              <h3>Guard One</h3>
              <p class="muted">Athletic operative. Precision Focus and Tactical Dash.</p>
            </div>
            <div class="card" data-m1-char="guardTwo">
              <div class="card-art">${characterPicture('guardTwo', 'full', 'card-hero')}</div>
              <h3>Guard Two</h3>
              <p class="muted">Heavy armored operative. Ballistic Shield and gold AK-47.</p>
            </div>
          </div>
          <div class="row" style="margin-top:16px">
            <button class="menu-btn active" data-m1-mode="solo">Single-Player</button>
            <button class="menu-btn" data-m1-mode="coop">2-Player Co-op</button>
          </div>
          <button class="menu-btn" data-act="m1-confirm" style="margin-top:16px">Activate Player Control</button>
        </div>
      </div>
      <div class="hud hidden" id="hud">
        <div class="hud-tl">
          <div class="hud-badges">
            <div class="hud-badge" id="hud-badge-p1">
              ${characterPicture('guardOne', 'portrait', 'hud-portrait')}
              <div>
                <div class="stat-label">Operative</div>
                <div class="stat-value" id="hud-name">Guard One</div>
              </div>
            </div>
            <div class="hud-badge partner" id="hud-badge-partner">
              ${characterPicture('guardTwo', 'portrait', 'hud-portrait')}
              <div>
                <div class="stat-label" id="hud-partner-role">Partner</div>
                <div class="stat-value" id="hud-partner-name">Guard Two</div>
              </div>
            </div>
          </div>
          <div class="stat-label">Health</div>
          <div class="bar hp"><span id="hud-hp"></span></div>
          <div class="stat-label">Armor</div>
          <div class="bar armor"><span id="hud-armor"></span></div>
          <div class="stat-label" id="hud-ability-name">Ability</div>
          <div class="bar ability"><span id="hud-ability"></span></div>
        </div>
        <div class="hud-tr">
          <div class="fps" id="hud-fps">60 FPS</div>
          <div class="stat-label" id="hud-weather">Rain · Night</div>
          <div class="stat-value" id="hud-score">0</div>
          <div class="camera-chip" id="hud-camera">Standard Third-Person · Right Shoulder</div>
          <button class="menu-btn hud-settings-btn interactive" data-act="camera-settings" type="button">Camera</button>
        </div>
        <div class="hud-tc">
          <div class="objective">
            <div class="stat-label" id="hud-mission">Mission</div>
            <div id="hud-objective">Defend the vault</div>
            <div class="muted" id="hud-timer">00:00</div>
          </div>
        </div>
        <div class="hud-m1 hidden" id="hud-m1">
          <div class="stat-label">Intruders Stopped</div>
          <div class="stat-value" id="hud-m1-intruders">0 / 4</div>
          <div id="hud-m1-tracker"></div>
          <div class="stat-label">Civilians Rescued</div>
          <div class="stat-value" id="hud-m1-civs">0 / 4</div>
          <div class="stat-label">Treasure Recovered</div>
          <div class="stat-value" id="hud-m1-treasure">0 / 8</div>
          <div class="muted" id="hud-m1-hq">Security Area · Vault</div>
        </div>
        <div class="hud-bl">
          <div class="stat-label" id="hud-weapon">Gold AK-47</div>
          <div class="stat-value" id="hud-ammo">30 / 180</div>
          <div class="muted" id="hud-controls"></div>
        </div>
        <div class="hud-br">
          <div class="stat-label">Downtown Rochester</div>
          <div class="stat-value zone-name" id="hud-zone">Main Street</div>
          <canvas id="minimap" width="196" height="196"></canvas>
        </div>
        <div class="bounds-warn hidden" id="hud-bounds">Downtown boundary — turn back</div>
        <div class="hud-bc"><div class="prompt hidden" id="hud-prompt"></div></div>
        <div class="crosshair" id="crosshair"></div>
        <div class="hitmarker" id="hitmarker"></div>
        <div class="wheel hidden" id="weapon-wheel"></div>
        <div class="hud-tr hidden" id="hud-p2" style="top:auto;bottom:0;right:0">
          <div class="stat-label">Player 2</div>
          <div class="bar hp"><span id="hud-p2-hp"></span></div>
          <div class="stat-value" id="hud-p2-ammo">15 / 90</div>
          <div class="camera-chip" id="hud-camera-p2">Standard Third-Person · Right Shoulder</div>
        </div>
        <div class="coop-split hidden" id="coop-split"></div>
        <div class="toast hidden" id="toast"></div>
      </div>
    `;

    this.hud = this.root.querySelector('#hud')!;
    for (const id of ['title', 'character', 'armory', 'briefing', 'settings', 'camera-settings', 'pause', 'complete', 'failed', 'm1-select']) {
      this.screens[id] = this.root.querySelector(`#screen-${id}`)!;
    }
    this.m1Character = 'guardOne';
    this.m1Coop = false;

    this.root.querySelectorAll('[data-act]').forEach((el) => {
      el.addEventListener('click', () => this.handle((el as HTMLElement).dataset.act || ''));
    });
    this.root.querySelectorAll('[data-char]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = (el as HTMLElement).dataset.char as CharacterId;
        this.handlers.onSelectCharacter(id);
        this.root.querySelectorAll('[data-char]').forEach((c) => c.classList.remove('selected'));
        el.classList.add('selected');
      });
    });
    this.root.querySelectorAll('[data-m1-char]').forEach((el) => {
      el.addEventListener('click', () => {
        this.m1Character = ((el as HTMLElement).dataset.m1Char as CharacterId) || 'guardOne';
        this.root.querySelectorAll('[data-m1-char]').forEach((c) => c.classList.remove('selected'));
        el.classList.add('selected');
      });
    });
    this.root.querySelectorAll('[data-m1-mode]').forEach((el) => {
      el.addEventListener('click', () => {
        this.m1Coop = (el as HTMLElement).dataset.m1Mode === 'coop';
        this.root.querySelectorAll('[data-m1-mode]').forEach((c) => c.classList.remove('active'));
        el.classList.add('active');
      });
    });
    this.buildMissions();
    this.buildSettings();
    this.buildArmory();
    this.buildWheel();
  }

  show(screen: string | null): void {
    Object.values(this.screens).forEach((s) => s.classList.add('hidden'));
    this.hud.classList.add('hidden');
    this.root.querySelector('#cinematic-overlay')?.classList.add('hidden');
    if (screen === 'playing') {
      this.hud.classList.remove('hidden');
      return;
    }
    if (screen === 'cinematic') {
      this.root.querySelector('#cinematic-overlay')?.classList.remove('hidden');
      return;
    }
    if (screen && this.screens[screen]) this.screens[screen].classList.remove('hidden');
  }

  showCinematic(step: number, title: string, caption: string, dispatch: boolean): void {
    this.show('cinematic');
    (this.root.querySelector('#cine-step') as HTMLElement).textContent = `Step ${step} / 9`;
    (this.root.querySelector('#cine-title') as HTMLElement).textContent = title;
    (this.root.querySelector('#cine-caption') as HTMLElement).textContent = caption;
    this.root.querySelector('#cinematic-overlay')?.setAttribute('data-cine-step', String(step));
    this.root.querySelector('#dispatch-alert')?.classList.toggle('hidden', !dispatch);
  }

  showMission01Select(character: CharacterId, coop: boolean): void {
    this.m1Character = character;
    this.m1Coop = coop;
    this.show('m1-select');
    this.root.querySelectorAll('[data-m1-char]').forEach((c) => {
      c.classList.toggle('selected', (c as HTMLElement).dataset.m1Char === character);
    });
    this.root.querySelectorAll('[data-m1-mode]').forEach((c) => {
      const mode = (c as HTMLElement).dataset.m1Mode;
      c.classList.toggle('active', coop ? mode === 'coop' : mode === 'solo');
    });
  }

  toast(text: string): void {
    const el = this.root.querySelector('#toast')!;
    el.textContent = text;
    el.classList.remove('hidden');
    window.setTimeout(() => el.classList.add('hidden'), 2200);
  }

  setComplete(text: string): void {
    (this.root.querySelector('#complete-text') as HTMLElement).textContent = text;
    (this.root.querySelector('#debrief-body') as HTMLElement).innerHTML = '';
    this.root.querySelector('#btn-mission-02')?.classList.add('hidden');
  }

  setFailed(text: string): void {
    (this.root.querySelector('#failed-text') as HTMLElement).textContent = text;
    this.root.querySelector('#btn-retry-m1')?.classList.add('hidden');
  }

  setMission01Debrief(debrief: {
    success: boolean;
    score: number;
    lines: { label: string; value: number }[];
    currencyAwarded: number;
    currencyTotal: number;
    civiliansRescued: number;
    civilianTotal: number;
    treasureRecovered: number;
    treasureTotal: number;
    rank: string;
    bonusCivilians: boolean;
    bonusSpeed: boolean;
    unlockedMission02: boolean;
    reason?: string;
  }): void {
    if (debrief.success) {
      (this.root.querySelector('#complete-text') as HTMLElement).textContent =
        `Headquarters secured. Rank ${debrief.rank}. Currency +$${debrief.currencyAwarded}.`;
      (this.root.querySelector('#debrief-body') as HTMLElement).innerHTML = `
        <div class="debrief-grid">
          <div><div class="stat-label">Mission Score</div><div class="stat-value" id="debrief-score">${debrief.score}</div></div>
          <div><div class="stat-label">Mission Rank</div><div class="stat-value" id="debrief-rank">${debrief.rank}</div></div>
          <div><div class="stat-label">Player Currency</div><div class="stat-value" id="debrief-cash">$${debrief.currencyTotal}</div></div>
          <div><div class="stat-label">Rescued Civilians</div><div class="stat-value" id="debrief-civs">${debrief.civiliansRescued} / ${debrief.civilianTotal}</div></div>
          <div><div class="stat-label">Recovered Treasure</div><div class="stat-value" id="debrief-treasure">${debrief.treasureRecovered} / ${debrief.treasureTotal}</div></div>
        </div>
        <ul class="debrief-lines">
          ${debrief.lines.map((line) => `<li><span>${line.label}</span><strong>${line.value}</strong></li>`).join('')}
        </ul>
        <p class="muted">Bonus — Save every civilian: ${debrief.bonusCivilians ? 'Awarded' : 'Missed'} · Complete within 5 minutes: ${debrief.bonusSpeed ? 'Awarded' : 'Missed'}</p>
        <p class="muted">${debrief.unlockedMission02 ? 'Mission 02 unlocked.' : ''}</p>
      `;
      this.root.querySelector('#btn-mission-02')?.classList.toggle('hidden', !debrief.unlockedMission02);
    } else {
      (this.root.querySelector('#failed-text') as HTMLElement).textContent =
        debrief.reason ?? 'The intruders escaped with the headquarters haul.';
      this.root.querySelector('#btn-retry-m1')?.classList.remove('hidden');
    }
  }

  updateMission01Hud(hud: {
    timerLabel: string;
    urgency: 'normal' | 'warn' | 'critical';
    intrudersStopped: number;
    intruderTotal: number;
    intruders: { name: string; health: number; maxHealth: number; status: string }[];
    civiliansRescued: number;
    civilianTotal: number;
    treasureRecovered: number;
    treasureTotal: number;
    securitySecured: boolean;
    vaultSecured: boolean;
    objective: string;
  } | null): void {
    const panel = this.root.querySelector('#hud-m1') as HTMLElement;
    panel.classList.toggle('hidden', !hud);
    if (!hud) return;
    (this.root.querySelector('#hud-objective') as HTMLElement).textContent = hud.objective;
    const timer = this.root.querySelector('#hud-timer') as HTMLElement;
    timer.textContent = hud.timerLabel;
    timer.classList.toggle('timer-warn', hud.urgency === 'warn');
    timer.classList.toggle('timer-critical', hud.urgency === 'critical');
    (this.root.querySelector('#hud-m1-intruders') as HTMLElement).textContent = `${hud.intrudersStopped} / ${hud.intruderTotal} Intruders Stopped`;
    (this.root.querySelector('#hud-m1-civs') as HTMLElement).textContent = `${hud.civiliansRescued} / ${hud.civilianTotal}`;
    (this.root.querySelector('#hud-m1-treasure') as HTMLElement).textContent = `${hud.treasureRecovered} / ${hud.treasureTotal}`;
    (this.root.querySelector('#hud-m1-hq') as HTMLElement).textContent =
      `Security ${hud.securitySecured ? 'SECURED' : 'OPEN'} · Vault ${hud.vaultSecured ? 'SECURED' : 'OPEN'}`;
    (this.root.querySelector('#hud-m1-tracker') as HTMLElement).innerHTML = hud.intruders
      .map((i) => {
        const pct = Math.max(0, (i.health / i.maxHealth) * 100);
        return `<div class="intruder-row"><span>${i.name}</span><span>${i.status}</span><div class="bar hp"><span style="width:${pct}%"></span></div></div>`;
      })
      .join('');
  }

  updateHud(state: HudState): void {
    (this.root.querySelector('#hud-hp') as HTMLElement).style.width = `${Math.max(0, state.health)}%`;
    (this.root.querySelector('#hud-armor') as HTMLElement).style.width = `${Math.max(0, state.armor)}%`;
    (this.root.querySelector('#hud-ability') as HTMLElement).style.width = `${Math.max(0, state.ability)}%`;
    (this.root.querySelector('#hud-ability-name') as HTMLElement).textContent = state.abilityName;
    (this.root.querySelector('#hud-weapon') as HTMLElement).textContent = state.weapon;
    (this.root.querySelector('#hud-ammo') as HTMLElement).textContent = `${state.mag} / ${state.reserve}`;
    (this.root.querySelector('#hud-mission') as HTMLElement).textContent = state.mission;
    (this.root.querySelector('#hud-objective') as HTMLElement).textContent = state.objective;
    const m = Math.floor(state.timer / 60);
    const s = Math.floor(state.timer % 60);
    (this.root.querySelector('#hud-timer') as HTMLElement).textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    (this.root.querySelector('#hud-fps') as HTMLElement).textContent = `${state.fps.toFixed(0)} FPS · ${state.frameMs.toFixed(1)} ms`;
    (this.root.querySelector('#hud-weather') as HTMLElement).textContent = `${state.weather} · ${state.timeName}`;
    (this.root.querySelector('#hud-score') as HTMLElement).textContent = String(state.score);
    const prompt = this.root.querySelector('#hud-prompt') as HTMLElement;
    prompt.textContent = state.prompt;
    prompt.classList.toggle('hidden', !state.prompt);
    const cross = this.root.querySelector('#crosshair') as HTMLElement;
    cross.classList.toggle('ads', state.ads);
    const hit = this.root.querySelector('#hitmarker') as HTMLElement;
    hit.classList.toggle('show', state.hit);
    (this.root.querySelector('#hud-controls') as HTMLElement).textContent =
      `${state.glyphs.aim} Aim  ${state.glyphs.fire} Fire  ${state.glyphs.interact} Interact  ${state.glyphs.jump} Jump  ${state.glyphs.crouch} Crouch  ${state.glyphs.wheel} Wheel  ${state.glyphs.cameraMode} Cam  ${state.glyphs.shoulder} Shoulder  ${state.glyphs.melee} Melee`;
    const camChip = this.root.querySelector('#hud-camera');
    if (camChip) camChip.textContent = state.cameraLabel;
    const camChipP2 = this.root.querySelector('#hud-camera-p2');
    if (camChipP2) camChipP2.textContent = state.cameraLabelP2;
    const p2 = this.root.querySelector('#hud-p2') as HTMLElement;
    const split = this.root.querySelector('#coop-split') as HTMLElement;
    p2.classList.toggle('hidden', !state.coop);
    split.classList.toggle('hidden', !state.coop);
    if (state.coop && state.p2) {
      (this.root.querySelector('#hud-p2-hp') as HTMLElement).style.width = `${state.p2.health}%`;
      (this.root.querySelector('#hud-p2-ammo') as HTMLElement).textContent = `${state.p2.weapon}  ${state.p2.mag}/${state.p2.reserve}`;
    }
    this.setHudPortrait('#hud-badge-p1', state.character);
    this.setHudPortrait('#hud-badge-partner', state.partnerCharacter);
    const name = this.root.querySelector('#hud-name');
    if (name) name.textContent = CHARACTER_ASSETS[state.character].name;
    const partnerName = this.root.querySelector('#hud-partner-name');
    if (partnerName) partnerName.textContent = CHARACTER_ASSETS[state.partnerCharacter].name;
    const partnerRole = this.root.querySelector('#hud-partner-role');
    if (partnerRole) partnerRole.textContent = state.coop ? 'Player 2' : 'AI Partner';
  }

  private setHudPortrait(selector: string, id: CharacterId): void {
    const host = this.root.querySelector(selector);
    if (!host) return;
    const img = host.querySelector('img');
    const source = host.querySelector('source');
    const asset = CHARACTER_ASSETS[id];
    if (img && img.getAttribute('src') !== asset.portraitPng) {
      img.src = asset.portraitPng;
      img.alt = asset.name;
    }
    if (source && source.getAttribute('srcset') !== asset.portraitWebp) {
      source.setAttribute('srcset', asset.portraitWebp);
    }
  }

  setWheel(visible: boolean, active: WeaponId): void {
    const wheel = this.root.querySelector('#weapon-wheel') as HTMLElement;
    wheel.classList.toggle('hidden', !visible);
    wheel.querySelectorAll('.wheel-item').forEach((el) => {
      el.classList.toggle('active', (el as HTMLElement).dataset.w === active);
    });
  }

  refreshLists(): void {
    this.buildMissions();
    this.buildArmory();
    this.buildSettings();
    this.mountCameraSettings(this.cameraSettings);
  }

  mountCameraSettings(settings: BankdrillCameraSettings): void {
    this.cameraSettings = settings;
    const dedicated = this.root.querySelector('#camera-settings-host') as HTMLElement | null;
    const embedded = this.root.querySelector('#settings-camera-host') as HTMLElement | null;
    const host = dedicated ?? embedded;
    if (!host) return;
    this.cameraMenu = new CameraSettingsMenu(settings, {
      onChange: (next) => {
        this.cameraSettings = next;
        this.handlers.onCameraSettingsChange?.(next);
      },
      onReset: (next) => {
        this.cameraSettings = next;
        this.handlers.onCameraSettingsChange?.(next);
      },
    });
    this.cameraMenu.mount(host);
    if (dedicated && embedded && host !== embedded) {
      embedded.innerHTML = '<p class="muted">Camera controls live in Camera Settings. Open that panel for live sliders, shoulder preference, and BANKDRILL defaults.</p>';
    }
  }

  readCameraSettings(): BankdrillCameraSettings | null {
    return this.cameraMenu?.persist() ?? this.cameraSettings;
  }

  private handle(act: string): void {
    if (act === 'continue') this.handlers.onContinue();
    if (act === 'new') this.handlers.onNewCampaign();
    if (act === 'coop') this.handlers.onCoop();
    if (act === 'roam') this.handlers.onFreeRoam();
    if (act === 'settings') this.handlers.onSettings();
    if (act === 'camera-settings') this.handlers.onCameraSettings?.();
    if (act === 'camera-settings-back') {
      this.cameraMenu?.persist();
      this.handlers.onCameraSettingsBack?.();
    }
    if (act === 'to-armory') {
      this.buildArmory();
      this.show('armory');
    }
    if (act === 'to-briefing') this.show('briefing');
    if (act === 'armory-back') this.show('character');
    if (act === 'brief-back') this.show('character');
    if (act === 'char-back') this.handlers.onQuitToTitle();
    if (act === 'resume') this.handlers.onResume();
    if (act === 'quit') this.handlers.onQuitToTitle();
    if (act === 'settings-back') {
      this.cameraMenu?.persist();
      this.handlers.onSaveSettings();
      this.handlers.onSettingsBack();
    }
    if (act === 'skip-cut') this.handlers.onSkipCinematic?.();
    if (act === 'skip-all') this.handlers.onSkipAllCinematic?.();
    if (act === 'm1-confirm') this.handlers.onMission01Confirm?.(this.m1Character, this.m1Coop);
    if (act === 'retry-mission') this.handlers.onRetryMission?.();
    if (act === 'mission-02') this.handlers.onLaunchMission02?.();
  }

  private buildMissions(): void {
    const list = this.root.querySelector('#mission-list')!;
    list.innerHTML = '';
    for (const m of MISSIONS) {
      const btn = document.createElement('button');
      btn.className = 'menu-btn';
      const locked = m.id > this.save.campaignUnlocked;
      btn.textContent = `${m.id}. ${m.title}${locked ? '  [LOCKED]' : ''}${this.save.campaignCompleted.includes(m.id) ? '  ✓' : ''}`;
      btn.disabled = locked;
      btn.addEventListener('click', () => {
        (this.root.querySelector('#briefing-text') as HTMLElement).textContent = `${m.location} — ${m.briefing}`;
        if (!locked) this.handlers.onStartMission(m.id);
      });
      list.appendChild(btn);
    }
  }

  private buildArmory(): void {
    const grid = this.root.querySelector('#armory-grid')!;
    const id = this.save.selectedCharacter;
    const load = this.save.loadouts[id];
    const hero = this.root.querySelector('#armory-hero');
    if (hero) {
      hero.innerHTML = `
        ${characterPicture(id, 'full', 'armory-full')}
        <div class="armory-copy">
          ${characterPicture(id, 'portrait', 'armory-portrait')}
          <h3>${CHARACTER_ASSETS[id].name}</h3>
          <p class="muted">${id === 'guardOne' ? 'Official Guard One render. Optional balaclava remains available in the loadout.' : 'Official Guard Two render. Heavy tactical kit with the signature gold AK-47.'}</p>
        </div>
      `;
    }
    grid.innerHTML = `
      <label>Primary</label>
      <select id="arm-primary">${WEAPON_ORDER.map((w) => `<option value="${w}" ${load.primary === w ? 'selected' : ''}>${WEAPONS[w].name}</option>`).join('')}</select>
      <label>Secondary</label>
      <select id="arm-secondary">${WEAPON_ORDER.map((w) => `<option value="${w}" ${load.secondary === w ? 'selected' : ''}>${WEAPONS[w].name}</option>`).join('')}</select>
      <label>Balaclava</label>
      <input id="arm-mask" type="checkbox" ${load.maskOn ? 'checked' : ''} />
    `;
    const apply = () => {
      load.primary = (grid.querySelector('#arm-primary') as HTMLSelectElement).value as WeaponId;
      load.secondary = (grid.querySelector('#arm-secondary') as HTMLSelectElement).value as WeaponId;
      load.maskOn = (grid.querySelector('#arm-mask') as HTMLInputElement).checked;
      this.handlers.onArmoryChange();
    };
    grid.querySelectorAll('select,input').forEach((el) => el.addEventListener('change', apply));
  }

  private buildSettings(): void {
    const grid = this.root.querySelector('#settings-grid')!;
    const g = this.save.graphics;
    const c = this.save.controls;
    const a = this.save.audio;
    grid.innerHTML = `
      <label>Graphics</label>
      <select id="set-preset">
        ${(['ultra', 'high', 'medium', 'auto'] as GraphicsPreset[]).map((p) => `<option value="${p}" ${g.preset === p ? 'selected' : ''}>${p}</option>`).join('')}
      </select>
      <label>Look Sensitivity</label>
      <input id="set-look" type="range" min="0.3" max="2.2" step="0.05" value="${c.lookSensitivity}" />
      <label>Aim Sensitivity</label>
      <input id="set-aim" type="range" min="0.2" max="1.6" step="0.05" value="${c.aimSensitivity}" />
      <label>Deadzone</label>
      <input id="set-dead" type="range" min="0.05" max="0.4" step="0.01" value="${c.deadzone}" />
      <label>Invert Y</label>
      <input id="set-inv" type="checkbox" ${c.invertY ? 'checked' : ''} />
      <label>Vibration</label>
      <input id="set-vib" type="checkbox" ${c.vibration ? 'checked' : ''} />
      <label>Master Volume</label>
      <input id="set-master" type="range" min="0" max="1" step="0.01" value="${a.master}" />
      <label>SFX Volume</label>
      <input id="set-sfx" type="range" min="0" max="1" step="0.01" value="${a.sfx}" />
      <label>Music Volume</label>
      <input id="set-music" type="range" min="0" max="1" step="0.01" value="${a.music}" />
      <label>Weather</label>
      <select id="set-weather">
        ${(['clear', 'rain', 'storm', 'fog'] as WeatherKind[]).map((w) => `<option value="${w}" ${this.save.weather === w ? 'selected' : ''}>${w}</option>`).join('')}
      </select>
      <label>Time of Day</label>
      <input id="set-time" type="range" min="0" max="1" step="0.01" value="${this.save.timeOfDay}" />
      <label>Jump Remap</label>
      <select id="set-jump">
        <option value="0">A / Cross</option>
        <option value="1">B / Circle</option>
        <option value="2">X / Square</option>
        <option value="3">Y / Triangle</option>
      </select>
    `;
    (grid.querySelector('#set-jump') as HTMLSelectElement).value = String(c.gamepad.jump);
  }

  readSettings(): void {
    const grid = this.root.querySelector('#settings-grid')!;
    this.save.graphics.preset = (grid.querySelector('#set-preset') as HTMLSelectElement).value as GraphicsPreset;
    this.save.controls.lookSensitivity = Number((grid.querySelector('#set-look') as HTMLInputElement).value);
    this.save.controls.aimSensitivity = Number((grid.querySelector('#set-aim') as HTMLInputElement).value);
    this.save.controls.deadzone = Number((grid.querySelector('#set-dead') as HTMLInputElement).value);
    this.save.controls.invertY = (grid.querySelector('#set-inv') as HTMLInputElement).checked;
    this.save.controls.vibration = (grid.querySelector('#set-vib') as HTMLInputElement).checked;
    this.cameraSettings.sensitivity = this.save.controls.lookSensitivity;
    this.cameraSettings.aimSensitivity = this.save.controls.aimSensitivity;
    this.cameraSettings.deadzone = this.save.controls.deadzone;
    this.cameraSettings.invertY = this.save.controls.invertY;
    this.cameraSettings.vibration = this.save.controls.vibration;
    this.save.audio.master = Number((grid.querySelector('#set-master') as HTMLInputElement).value);
    this.save.audio.sfx = Number((grid.querySelector('#set-sfx') as HTMLInputElement).value);
    this.save.audio.music = Number((grid.querySelector('#set-music') as HTMLInputElement).value);
    this.save.weather = (grid.querySelector('#set-weather') as HTMLSelectElement).value as WeatherKind;
    this.save.timeOfDay = Number((grid.querySelector('#set-time') as HTMLInputElement).value);
    this.save.controls.gamepad.jump = Number((grid.querySelector('#set-jump') as HTMLSelectElement).value);
  }

  private buildWheel(): void {
    const wheel = this.root.querySelector('#weapon-wheel')!;
    const positions = [
      [115, 8],
      [220, 80],
      [180, 210],
      [50, 210],
      [10, 80],
    ];
    WEAPON_ORDER.forEach((id, i) => {
      const el = document.createElement('div');
      el.className = 'wheel-item';
      el.dataset.w = id;
      el.style.left = `${positions[i][0]}px`;
      el.style.top = `${positions[i][1]}px`;
      el.textContent = WEAPONS[id].name;
      wheel.appendChild(el);
    });
  }
}

export function modeLabel(mode: GameMode): string {
  return mode === 'coop' ? 'Local Co-op' : 'Campaign';
}
