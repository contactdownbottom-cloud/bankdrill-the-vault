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
  coop: boolean;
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
  onSelectCharacter: (id: CharacterId) => void;
  onStartMission: (id: number) => void;
  onResume: () => void;
  onQuitToTitle: () => void;
  onSaveSettings: () => void;
  onArmoryChange: () => void;
  onSettingsBack: () => void;
  onCycleElevator?: (floor: number) => void;
};

export class UI {
  root: HTMLElement;
  save: SaveData;
  handlers: UiHandler;
  private hud!: HTMLElement;
  private screens: Record<string, HTMLElement> = {};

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
          </div>
        </div>
      </div>
      <div class="screen hidden" id="screen-character">
        <div class="panel">
          <div class="brand">Select Operative</div>
          <h2>Playable Guards</h2>
          <div class="row">
            <div class="card" data-char="guardOne">
              <h3>Guard One</h3>
              <p class="muted">Athletic operative. Precision Focus and Tactical Dash. Optional balaclava. Pistol and SMG specialist.</p>
            </div>
            <div class="card" data-char="guardTwo">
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
          <button class="menu-btn" data-act="settings-back">Save & Back</button>
        </div>
      </div>
      <div class="screen hidden" id="screen-pause">
        <div class="panel">
          <h2>Paused</h2>
          <div class="menu-col">
            <button class="menu-btn" data-act="resume">Resume</button>
            <button class="menu-btn" data-act="settings">Settings</button>
            <button class="menu-btn" data-act="quit">Return to Title</button>
          </div>
        </div>
      </div>
      <div class="screen hidden" id="screen-complete">
        <div class="panel">
          <h2>Mission Complete</h2>
          <p class="muted" id="complete-text"></p>
          <button class="menu-btn" data-act="quit">Continue</button>
        </div>
      </div>
      <div class="screen hidden" id="screen-failed">
        <div class="panel">
          <h2>Mission Failed</h2>
          <p class="muted" id="failed-text"></p>
          <button class="menu-btn" data-act="quit">Return to Title</button>
        </div>
      </div>
      <div class="hud hidden" id="hud">
        <div class="hud-tl">
          <div class="stat-label">Operative</div>
          <div class="stat-value" id="hud-name">Guard One</div>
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
        </div>
        <div class="hud-tc">
          <div class="objective">
            <div class="stat-label" id="hud-mission">Mission</div>
            <div id="hud-objective">Defend the vault</div>
            <div class="muted" id="hud-timer">00:00</div>
          </div>
        </div>
        <div class="hud-bl">
          <div class="stat-label" id="hud-weapon">Gold AK-47</div>
          <div class="stat-value" id="hud-ammo">30 / 180</div>
          <div class="muted" id="hud-controls"></div>
        </div>
        <div class="hud-bc"><div class="prompt hidden" id="hud-prompt"></div></div>
        <div class="crosshair" id="crosshair"></div>
        <div class="hitmarker" id="hitmarker"></div>
        <div class="wheel hidden" id="weapon-wheel"></div>
        <div class="hud-tr hidden" id="hud-p2" style="top:auto;bottom:0;right:0">
          <div class="stat-label">Player 2</div>
          <div class="bar hp"><span id="hud-p2-hp"></span></div>
          <div class="stat-value" id="hud-p2-ammo">15 / 90</div>
        </div>
        <div class="coop-split hidden" id="coop-split"></div>
        <div class="toast hidden" id="toast"></div>
      </div>
    `;

    this.hud = this.root.querySelector('#hud')!;
    for (const id of ['title', 'character', 'armory', 'briefing', 'settings', 'pause', 'complete', 'failed']) {
      this.screens[id] = this.root.querySelector(`#screen-${id}`)!;
    }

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
    this.buildMissions();
    this.buildSettings();
    this.buildArmory();
    this.buildWheel();
  }

  show(screen: string | null): void {
    Object.values(this.screens).forEach((s) => s.classList.add('hidden'));
    this.hud.classList.add('hidden');
    if (screen === 'playing') {
      this.hud.classList.remove('hidden');
      return;
    }
    if (screen && this.screens[screen]) this.screens[screen].classList.remove('hidden');
  }

  toast(text: string): void {
    const el = this.root.querySelector('#toast')!;
    el.textContent = text;
    el.classList.remove('hidden');
    window.setTimeout(() => el.classList.add('hidden'), 2200);
  }

  setComplete(text: string): void {
    (this.root.querySelector('#complete-text') as HTMLElement).textContent = text;
  }

  setFailed(text: string): void {
    (this.root.querySelector('#failed-text') as HTMLElement).textContent = text;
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
      `${state.glyphs.aim} Aim  ${state.glyphs.fire} Fire  ${state.glyphs.interact} Interact  ${state.glyphs.jump} Jump  ${state.glyphs.crouch} Crouch  ${state.glyphs.wheel} Wheel`;
    const p2 = this.root.querySelector('#hud-p2') as HTMLElement;
    const split = this.root.querySelector('#coop-split') as HTMLElement;
    p2.classList.toggle('hidden', !state.coop);
    split.classList.toggle('hidden', !state.coop);
    if (state.coop && state.p2) {
      (this.root.querySelector('#hud-p2-hp') as HTMLElement).style.width = `${state.p2.health}%`;
      (this.root.querySelector('#hud-p2-ammo') as HTMLElement).textContent = `${state.p2.weapon}  ${state.p2.mag}/${state.p2.reserve}`;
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
  }

  private handle(act: string): void {
    if (act === 'continue') this.handlers.onContinue();
    if (act === 'new') this.handlers.onNewCampaign();
    if (act === 'coop') this.handlers.onCoop();
    if (act === 'roam') this.handlers.onFreeRoam();
    if (act === 'settings') this.handlers.onSettings();
    if (act === 'to-armory') this.show('armory');
    if (act === 'to-briefing') this.show('briefing');
    if (act === 'armory-back') this.show('character');
    if (act === 'brief-back') this.show('character');
    if (act === 'char-back') this.handlers.onQuitToTitle();
    if (act === 'resume') this.handlers.onResume();
    if (act === 'quit') this.handlers.onQuitToTitle();
    if (act === 'settings-back') {
      this.handlers.onSaveSettings();
      this.handlers.onSettingsBack();
    }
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
