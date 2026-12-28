import {
  MISSIONS,
  WEAPON_ORDER,
  WEAPONS,
  type CharacterId,
  type FreeRoamCharacterId,
  type GameMode,
  type GraphicsPreset,
  type SaveData,
  type AnimState,
  type WeaponId,
  type WeatherKind,
} from '../core/types';
import {
  ACTION_PREVIEWS,
  CHARACTER_ASSETS,
  CIVILIAN_CAST,
  CIVILIAN_PORTRAITS,
  FREE_ROAM_CAST,
  INTRUDER_FULL,
  INTRUDER_PORTRAITS,
  characterPicture,
  civilianPortraitFor,
  playablePicture,
  weaponImage,
} from '../characters/assets';
import { INTRUDER_DEFS, type IntruderId } from '../missions/mission01/types';
import { CameraSettingsMenu } from './CameraSettingsMenu';
import { InventoryScreen } from './InventoryScreen';
import { renderMissionResult } from './ResultsScreen';
import { loadCameraSettings, type BankdrillCameraSettings } from '../game/BankdrillCameraSystem';
import { campaignProgress, characterRole, maxArmor, maxHealth, type MissionResult } from '../core/Progression';
import { escapeHtml } from './escapeHtml';
import { shellMarkup } from './shellMarkup';

function normalizeUiPreset(preset: GraphicsPreset): GraphicsPreset {
  if (preset === 'performance' || preset === 'medium') return 'performance';
  if (preset === 'high' || preset === 'ultra') return 'high';
  return 'balanced';
}

export type { HudState } from './hudView';
import { HudView, type HudState } from './hudView';

type UiHandler = {
  onNewCampaign: () => void;
  onContinue: () => void;
  onCoop: () => void;
  onFreeRoam: () => void;
  onSelectFreeRoam: (id: FreeRoamCharacterId) => void;
  onStartFreeRoam: () => void;
  onSettings: () => void;
  onCameraSettings?: () => void;
  onCameraSettingsBack?: () => void;
  onCameraSettingsChange?: (settings: BankdrillCameraSettings) => void;
  onSelectCharacter: (id: CharacterId) => void;
  onStartMission: (id: number) => void;
  onResume: () => void;
  onQuitToTitle: () => void;
  onSaveSettings: () => void;
  onQualityPreset?: (preset: GraphicsPreset) => void;
  onArmoryChange: () => void;
  onArmoryPreview?: (open: boolean) => void;
  onPreviewAction?: (action: AnimState) => void;
  onSettingsBack: () => void;
  onCycleElevator?: (floor: number) => void;
  onSkipCinematic?: () => void;
  onSkipAllCinematic?: () => void;
  onMission01Confirm?: (character: CharacterId, coop: boolean) => void;
  onRetryMission?: () => void;
  onLaunchMission02?: () => void;
  onNextMission?: () => void;
  onOpenInventory?: () => void;
  onOpenProgress?: () => void;
  onInventoryBack?: () => void;
  onProgressBack?: () => void;
  onBuyUpgrade?: () => void;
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
  private inventoryScreen: InventoryScreen | null = null;
  private selectedMission = 1;
  inventoryFromPause = false;

  constructor(root: HTMLElement, save: SaveData, handlers: UiHandler) {
    this.root = root;
    this.save = save;
    this.handlers = handlers;
    this.mount();
  }

  private mount(): void {
    this.root.innerHTML = shellMarkup();

    this.hud = this.root.querySelector('#hud')!;
    for (const id of ['title', 'character', 'armory', 'inventory', 'progress', 'briefing', 'settings', 'camera-settings', 'pause', 'complete', 'failed', 'campaign-complete', 'm1-select', 'roam-select']) {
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
    this.buildCineIntruders();
    this.buildCineCivilians();
    this.buildRoamSelect();
    this.buildTitleProgress();
    this.buildProgress();
    this.mountInventory();
    this.root.querySelectorAll('[data-char]').forEach((c) => {
      c.classList.toggle('selected', (c as HTMLElement).dataset.char === this.save.selectedCharacter);
    });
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
    if (screen === 'campaignComplete') {
      this.screens['campaign-complete']?.classList.remove('hidden');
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
    this.root.querySelector('#cine-intruders')?.classList.toggle('hidden', step !== 2);
    this.root.querySelector('#cine-civilians')?.classList.toggle('hidden', step !== 3);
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
    this.root.querySelector('#btn-next-mission')?.classList.add('hidden');
  }

  setFailed(text: string): void {
    (this.root.querySelector('#failed-text') as HTMLElement).textContent = text;
    this.root.querySelector('#btn-retry-m1')?.classList.remove('hidden');
  }

  setMissionResult(result: MissionResult): void {
    if (result.success) {
      (this.root.querySelector('#debrief-body') as HTMLElement).innerHTML = renderMissionResult(result);
      (this.root.querySelector('#complete-text') as HTMLElement).textContent =
        `${result.title} secured. Rank ${result.rank}. Currency +$${result.currencyAwarded}.`;
      this.root.querySelector('#btn-mission-02')?.classList.toggle('hidden', result.missionId !== 1);
      const nextBtn = this.root.querySelector('#btn-next-mission') as HTMLElement | null;
      if (nextBtn) {
        nextBtn.classList.toggle('hidden', !result.unlockedNext);
        nextBtn.textContent = result.unlockedNext ? `Launch Mission ${String(result.unlockedNext).padStart(2, '0')}` : 'Next Mission';
      }
    } else {
      (this.root.querySelector('#failed-text') as HTMLElement).textContent = result.reason ?? 'The defense team failed.';
      this.root.querySelector('#btn-retry-m1')?.classList.remove('hidden');
    }
  }

  setCampaignComplete(): void {
    const progress = campaignProgress(this.save);
    (this.root.querySelector('#campaign-complete-body') as HTMLElement).innerHTML = `
      <div class="debrief-grid">
        <div><div class="stat-label">Missions Cleared</div><div class="stat-value">${escapeHtml(progress.completed)} / ${escapeHtml(progress.total)}</div></div>
        <div><div class="stat-label">Career Score</div><div class="stat-value">${escapeHtml(progress.bestScore)}</div></div>
        <div><div class="stat-label">Currency</div><div class="stat-value">$${escapeHtml(this.save.currency)}</div></div>
        <div><div class="stat-label">Operative</div><div class="stat-value">${escapeHtml(CHARACTER_ASSETS[this.save.selectedCharacter].name)}</div></div>
      </div>
    `;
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
          <div><div class="stat-label">Mission Score</div><div class="stat-value" id="debrief-score">${escapeHtml(debrief.score)}</div></div>
          <div><div class="stat-label">Mission Rank</div><div class="stat-value" id="debrief-rank">${escapeHtml(debrief.rank)}</div></div>
          <div><div class="stat-label">Player Currency</div><div class="stat-value" id="debrief-cash">$${escapeHtml(debrief.currencyTotal)}</div></div>
          <div><div class="stat-label">Rescued Civilians</div><div class="stat-value" id="debrief-civs">${escapeHtml(debrief.civiliansRescued)} / ${escapeHtml(debrief.civilianTotal)}</div></div>
          <div><div class="stat-label">Recovered Treasure</div><div class="stat-value" id="debrief-treasure">${escapeHtml(debrief.treasureRecovered)} / ${escapeHtml(debrief.treasureTotal)}</div></div>
        </div>
        <div class="debrief-cast">
          <div>
            <div class="stat-label">Intruders Neutralized</div>
            <div class="debrief-portraits">
              ${INTRUDER_DEFS.map((d) => `<figure><img src="${escapeHtml(INTRUDER_FULL[d.id])}" alt="${escapeHtml(d.name)}" /><figcaption>${escapeHtml(d.name)}<span>${escapeHtml(d.role)}</span></figcaption></figure>`).join('')}
            </div>
          </div>
          <div>
            <div class="stat-label">Civilian Rescue</div>
            <img class="debrief-lineup" src="${escapeHtml(CIVILIAN_PORTRAITS.lineup)}" alt="Male Banker and Female VIP Client" />
            <div class="debrief-portraits civilians">
              ${CIVILIAN_CAST.map((c) => `<figure><img src="${escapeHtml(c.full)}" alt="${escapeHtml(c.name)}" /><figcaption>${escapeHtml(c.name)}</figcaption></figure>`).join('')}
            </div>
          </div>
        </div>
        <ul class="debrief-lines">
          ${debrief.lines.map((line) => `<li><span>${escapeHtml(line.label)}</span><strong>${escapeHtml(line.value)}</strong></li>`).join('')}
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
    intruders: { id: IntruderId; name: string; role: string; health: number; maxHealth: number; status: string }[];
    civiliansRescued: number;
    civilianTotal: number;
    civilians: { id: string; name: string; rescued: boolean; evacuated: boolean }[];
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
        const down = i.status === 'stopped' || i.health <= 0;
        return `<div class="intruder-row ${down ? 'neutralized' : ''}">
          <img src="${escapeHtml(INTRUDER_PORTRAITS[i.id])}" alt="${escapeHtml(i.name)}" />
          <div>
            <div class="intruder-meta"><strong>${escapeHtml(i.name)}</strong><span>${escapeHtml(i.role)}</span><em>${down ? 'Neutralized' : escapeHtml(i.status)}</em></div>
            <div class="bar hp"><span style="width:${escapeHtml(pct)}%"></span></div>
          </div>
        </div>`;
      })
      .join('');
    (this.root.querySelector('#hud-m1-civ-tracker') as HTMLElement).innerHTML = hud.civilians
      .map((c) => {
        const state = c.evacuated ? 'Evacuated' : c.rescued ? 'Escorting' : 'Waiting';
        return `<div class="civ-row ${c.evacuated ? 'safe' : ''}"><img src="${escapeHtml(civilianPortraitFor(c.id))}" alt="${escapeHtml(c.name)}" /><span>${escapeHtml(c.name)}</span><em>${escapeHtml(state)}</em></div>`;
      })
      .join('');
  }

  private hudView: HudView | null = null;

  updateHud(state: HudState): void {
    this.hudView ??= new HudView(this.root, this.hud);
    this.hudView.updateHud(state);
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
    this.buildTitleProgress();
    this.buildProgress();
    this.mountInventory();
    this.root.querySelectorAll('[data-char]').forEach((c) => {
      c.classList.toggle('selected', (c as HTMLElement).dataset.char === this.save.selectedCharacter);
    });
  }

  mountInventory(): void {
    this.inventoryScreen = new InventoryScreen(this.root, this.save, {
      onChange: () => this.handlers.onArmoryChange(),
      onSelectCharacter: (id) => this.handlers.onSelectCharacter(id),
    });
    this.inventoryScreen.render();
  }

  private buildTitleProgress(): void {
    const el = this.root.querySelector('#title-progress');
    if (!el) return;
    const progress = campaignProgress(this.save);
    el.innerHTML = `
      <div><span>Campaign</span><strong>${escapeHtml(progress.completed)} / ${escapeHtml(progress.total)}</strong></div>
      <div><span>Unlocked</span><strong>Mission ${escapeHtml(String(progress.unlocked).padStart(2, '0'))}</strong></div>
      <div><span>Currency</span><strong>$${escapeHtml(this.save.currency)}</strong></div>
      <div><span>Operative</span><strong>${escapeHtml(CHARACTER_ASSETS[this.save.selectedCharacter].name)}</strong></div>
    `;
  }

  private buildProgress(): void {
    const el = this.root.querySelector('#progress-body');
    if (!el) return;
    const progress = campaignProgress(this.save);
    el.innerHTML = `
      <div class="debrief-grid">
        <div><div class="stat-label">Completion</div><div class="stat-value">${escapeHtml(progress.percent)}%</div></div>
        <div><div class="stat-label">Missions Cleared</div><div class="stat-value">${escapeHtml(progress.completed)} / ${escapeHtml(progress.total)}</div></div>
        <div><div class="stat-label">Career Score</div><div class="stat-value">${escapeHtml(progress.bestScore)}</div></div>
        <div><div class="stat-label">Currency</div><div class="stat-value">$${escapeHtml(this.save.currency)}</div></div>
        <div><div class="stat-label">Max Health</div><div class="stat-value">${escapeHtml(maxHealth(this.save))}</div></div>
        <div><div class="stat-label">Max Armor</div><div class="stat-value">${escapeHtml(maxArmor(this.save))}</div></div>
      </div>
      <div class="progress-bar"><span style="width:${escapeHtml(progress.percent)}%"></span></div>
      <div class="mission-grid progress-grid">
        ${MISSIONS.map((m, i) => {
          const done = this.save.campaignCompleted.includes(m.id);
          const locked = m.id > this.save.campaignUnlocked;
          return `<div class="mission-card ${locked ? 'locked' : ''} ${done ? 'done' : ''}">
            <div class="stat-label">Mission ${escapeHtml(String(m.id).padStart(2, '0'))}</div>
            <h3>${escapeHtml(m.title)}</h3>
            <p class="muted">${escapeHtml(m.location)}</p>
            <div class="char-stats">${locked ? 'LOCKED' : done ? `CLEARED · Rank ${escapeHtml(progress.ranks[i])} · Best ${escapeHtml(this.save.scores[m.key] ?? 0)}` : 'AVAILABLE'}</div>
          </div>`;
        }).join('')}
      </div>
      <p class="muted">Achievements: ${this.save.achievements.length ? this.save.achievements.map((id) => escapeHtml(id)).join(', ') : 'None yet'}</p>
    `;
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
    if (act === 'roam-start') this.handlers.onStartFreeRoam();
    if (act === 'roam-back') this.handlers.onQuitToTitle();
    if (act === 'settings') this.handlers.onSettings();
    if (act === 'quality-performance') this.handlers.onQualityPreset?.('performance');
    if (act === 'quality-balanced') this.handlers.onQualityPreset?.('balanced');
    if (act === 'quality-high') this.handlers.onQualityPreset?.('high');
    if (act === 'camera-settings') this.handlers.onCameraSettings?.();
    if (act === 'camera-settings-back') {
      this.cameraMenu?.persist();
      this.handlers.onCameraSettingsBack?.();
    }
    if (act === 'to-armory') {
      this.buildArmory();
      this.show('armory');
      const stances = this.root.querySelector('#armory-stances');
      if (stances && !stances.classList.contains('hidden')) this.handlers.onArmoryPreview?.(true);
    }
    if (act === 'toggle-stances') {
      const stances = this.root.querySelector('#armory-stances');
      stances?.classList.toggle('hidden');
      const open = !!stances && !stances.classList.contains('hidden');
      this.handlers.onArmoryPreview?.(open);
    }
    if (act === 'inventory') {
      this.mountInventory();
      this.handlers.onOpenInventory?.();
    }
    if (act === 'inventory-back') this.handlers.onInventoryBack?.();
    if (act === 'progress') {
      this.buildProgress();
      this.handlers.onOpenProgress?.();
    }
    if (act === 'progress-back') this.handlers.onProgressBack?.();
    if (act === 'to-briefing') {
      this.buildMissions();
      this.show('briefing');
    }
    if (act === 'launch-mission') this.handlers.onStartMission(this.selectedMission);
    if (act === 'armory-back') {
      this.root.querySelector('#armory-stances')?.classList.add('hidden');
      this.handlers.onArmoryPreview?.(false);
      this.show('character');
    }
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
    if (act === 'next-mission') this.handlers.onNextMission?.();
  }

  private buildMissions(): void {
    const list = this.root.querySelector('#mission-list')!;
    list.innerHTML = '';
    if (!MISSIONS.some((m) => m.id === this.selectedMission && m.id <= this.save.campaignUnlocked)) {
      this.selectedMission = Math.min(this.save.campaignUnlocked, 10);
    }
    for (const m of MISSIONS) {
      const locked = m.id > this.save.campaignUnlocked;
      const done = this.save.campaignCompleted.includes(m.id);
      const card = document.createElement('button');
      card.className = `mission-card ${locked ? 'locked' : ''} ${done ? 'done' : ''} ${m.id === this.selectedMission ? 'selected' : ''}`;
      card.disabled = locked;
      card.innerHTML = `
        <div class="stat-label">Mission ${escapeHtml(String(m.id).padStart(2, '0'))}</div>
        <h3>${escapeHtml(m.title)}</h3>
        <p class="muted">${escapeHtml(m.location)}</p>
        <div class="char-stats">${locked ? 'LOCKED' : done ? `CLEARED · Rank ${escapeHtml(this.save.missionRanks[m.key] ?? 'C')}` : 'READY'}</div>
      `;
      card.addEventListener('click', () => {
        if (locked) return;
        this.selectedMission = m.id;
        this.buildMissions();
        this.renderBriefing(m.id);
      });
      list.appendChild(card);
    }
    this.renderBriefing(this.selectedMission);
  }

  private renderBriefing(id: number): void {
    const m = MISSIONS.find((mission) => mission.id === id) ?? MISSIONS[0];
    (this.root.querySelector('#briefing-kicker') as HTMLElement).textContent = `Mission ${String(m.id).padStart(2, '0')} · ${m.location}`;
    (this.root.querySelector('#briefing-title') as HTMLElement).textContent = m.title;
    (this.root.querySelector('#briefing-text') as HTMLElement).textContent = m.briefing;
    (this.root.querySelector('#briefing-objectives') as HTMLElement).innerHTML = m.objectives.map((o) => `<li>${escapeHtml(o)}</li>`).join('');
    (this.root.querySelector('#briefing-stats') as HTMLElement).innerHTML = `
      <div><div class="stat-label">Time Limit</div><div class="stat-value">${escapeHtml(Math.floor(m.timeLimit / 60))}:${escapeHtml(String(m.timeLimit % 60).padStart(2, '0'))}</div></div>
      <div><div class="stat-label">Best Score</div><div class="stat-value">${escapeHtml(this.save.scores[m.key] ?? 0)}</div></div>
      <div><div class="stat-label">Best Rank</div><div class="stat-value">${escapeHtml(this.save.missionRanks[m.key] ?? '—')}</div></div>
      <div><div class="stat-label">Operative</div><div class="stat-value">${escapeHtml(CHARACTER_ASSETS[this.save.selectedCharacter].name)}</div></div>
    `;
    const launch = this.root.querySelector('[data-act="launch-mission"]') as HTMLButtonElement | null;
    if (launch) launch.disabled = m.id > this.save.campaignUnlocked;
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
          <h3>${escapeHtml(CHARACTER_ASSETS[id].name)}</h3>
          <p class="muted">${escapeHtml(characterRole(id))} Official render. Optional balaclava remains available in the loadout.</p>
        </div>
      `;
    }
    grid.innerHTML = `
      <label>Primary</label>
      <select id="arm-primary">${WEAPON_ORDER.map((w) => `<option value="${escapeHtml(w)}" ${load.primary === w ? 'selected' : ''}>${escapeHtml(WEAPONS[w].name)}</option>`).join('')}</select>
      <label>Secondary</label>
      <select id="arm-secondary">${WEAPON_ORDER.map((w) => `<option value="${escapeHtml(w)}" ${load.secondary === w ? 'selected' : ''}>${escapeHtml(WEAPONS[w].name)}</option>`).join('')}</select>
      <label>Balaclava</label>
      <input id="arm-mask" type="checkbox" ${load.maskOn ? 'checked' : ''} />
    `;
    const weapons = this.root.querySelector('#armory-weapons');
    if (weapons) {
      weapons.innerHTML = WEAPON_ORDER.map((w) => {
        const art = weaponImage(w, 'weapon-card-art');
        const selected = load.primary === w || load.secondary === w;
        return `<button class="weapon-card ${selected ? 'selected' : ''}" data-weapon="${escapeHtml(w)}" type="button">
          <div class="weapon-card-frame">${art || `<span class="weapon-fallback">${escapeHtml(WEAPONS[w].name)}</span>`}</div>
          <strong>${escapeHtml(WEAPONS[w].name)}</strong>
          <span>${load.primary === w ? 'Primary' : load.secondary === w ? 'Secondary' : 'Armory'}</span>
        </button>`;
      }).join('');
    }
    const stances = this.root.querySelector('#armory-stances');
    const stancesOpen = stances ? !stances.classList.contains('hidden') : false;
    const canvas = this.root.querySelector('#armory-action-canvas');
    const panel = this.root.querySelector('#screen-armory .panel');
    if (canvas && panel && canvas.parentElement !== panel) panel.insertBefore(canvas, stances);
    if (stances) {
      const asset = CHARACTER_ASSETS[id];
      stances.innerHTML = `
        <div class="stat-label">${escapeHtml(asset.name)} · Combat Stances & Action Sheet</div>
        <div class="action-preview">
          <div class="stat-label">Playable action preview</div>
          <div class="action-chip-row">
            ${ACTION_PREVIEWS.map((action) => `<button class="menu-btn action-chip" data-action-preview="${escapeHtml(action.id)}" type="button">${escapeHtml(action.label)}</button>`).join('')}
          </div>
          <p class="muted" id="action-preview-copy">Select an action to pose the 3D operative and highlight the matching Armory sheet. These same actions play in third-person gameplay.</p>
        </div>
        <figure data-sheet="apose"><img src="${escapeHtml(asset.apose)}" alt="${escapeHtml(asset.name)} approved A-pose" /><figcaption>Approved A-pose</figcaption></figure>
        <figure data-sheet="combat"><img src="${escapeHtml(asset.combat)}" alt="${escapeHtml(asset.name)} combat stances" /><figcaption>Combat stances</figcaption></figure>
        <figure data-sheet="actions"><img src="${escapeHtml(asset.actions)}" alt="${escapeHtml(asset.name)} action sheet" /><figcaption>Action sheet</figcaption></figure>
        <figure class="sheet-wide" data-sheet="actionsAlt"><img src="${escapeHtml(asset.actionsAlt)}" alt="${escapeHtml(asset.name)} extra tactical actions" /><figcaption>Extra tactical actions</figcaption></figure>
        <figure data-sheet="locomotion"><img src="${escapeHtml(asset.locomotion)}" alt="${escapeHtml(asset.name)} locomotion" /><figcaption>Locomotion</figcaption></figure>
      `;
      const preview = stances.querySelector('.action-preview');
      if (preview && canvas) preview.appendChild(canvas);
      stances.classList.toggle('hidden', !stancesOpen);
    }
    const apply = () => {
      load.primary = (grid.querySelector('#arm-primary') as HTMLSelectElement).value as WeaponId;
      load.secondary = (grid.querySelector('#arm-secondary') as HTMLSelectElement).value as WeaponId;
      load.maskOn = (grid.querySelector('#arm-mask') as HTMLInputElement).checked;
      this.handlers.onArmoryChange();
      this.buildArmory();
    };
    grid.querySelectorAll('select,input').forEach((el) => el.addEventListener('change', apply));
    weapons?.querySelectorAll('[data-weapon]').forEach((el) => {
      el.addEventListener('click', () => {
        const weapon = (el as HTMLElement).dataset.weapon as WeaponId;
        if (load.primary !== weapon) load.secondary = load.primary;
        load.primary = weapon;
        this.handlers.onArmoryChange();
        this.buildArmory();
      });
    });
    stances?.querySelectorAll('[data-action-preview]').forEach((el) => {
      el.addEventListener('click', () => {
        const action = ACTION_PREVIEWS.find((item) => item.id === (el as HTMLElement).dataset.actionPreview);
        const copy = this.root.querySelector('#action-preview-copy');
        if (copy && action) copy.textContent = `${CHARACTER_ASSETS[id].name}: ${action.label}. ${action.hint} Shown on the ${action.sheet === 'actionsAlt' ? 'extra tactical action' : action.sheet} sheet.`;
        if (action) this.handlers.onPreviewAction?.(action.id);
        stances.querySelectorAll('[data-action-preview]').forEach((chip) => chip.classList.remove('active'));
        el.classList.add('active');
        stances.querySelectorAll('[data-sheet]').forEach((figure) => figure.classList.remove('sheet-active'));
        const sheet = stances.querySelector(`[data-sheet="${action?.sheet ?? 'actionsAlt'}"]`);
        sheet?.classList.add('sheet-active');
        this.root.querySelector('#armory-action-canvas')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
    });
  }

  showRoamSelect(): void {
    this.buildRoamSelect();
    this.show('roam-select');
  }

  private buildRoamSelect(): void {
    const grid = this.root.querySelector('#roam-grid');
    if (!grid) return;
    const selected = this.save.freeRoamCharacter;
    grid.innerHTML = FREE_ROAM_CAST.map((entry) => `
      <button class="card roam-card ${entry.id === selected ? 'selected' : ''}" data-roam-char="${escapeHtml(entry.id)}" type="button">
        <div class="card-art">${playablePicture(entry.id, 'full', 'card-hero')}</div>
        <h3>${escapeHtml(entry.name)}</h3>
        <p class="muted">${escapeHtml(entry.role)}</p>
      </button>
    `).join('');
    grid.querySelectorAll('[data-roam-char]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = ((el as HTMLElement).dataset.roamChar as FreeRoamCharacterId) || 'guardOne';
        this.handlers.onSelectFreeRoam(id);
        this.buildRoamSelect();
      });
    });
  }

  private buildSettings(): void {
    const grid = this.root.querySelector('#settings-grid')!;
    const g = this.save.graphics;
    const c = this.save.controls;
    const a = this.save.audio;
    grid.innerHTML = `
      <label>Graphics</label>
      <select id="set-preset">
        ${(['performance', 'balanced', 'high'] as GraphicsPreset[]).map((p) => `<option value="${escapeHtml(p)}" ${normalizeUiPreset(g.preset) === p ? 'selected' : ''}>${escapeHtml(p)}</option>`).join('')}
      </select>
      <label>Look Sensitivity</label>
      <input id="set-look" type="range" min="0.3" max="2.2" step="0.05" value="${escapeHtml(c.lookSensitivity)}" />
      <label>Aim Sensitivity</label>
      <input id="set-aim" type="range" min="0.2" max="1.6" step="0.05" value="${escapeHtml(c.aimSensitivity)}" />
      <label>Deadzone</label>
      <input id="set-dead" type="range" min="0.05" max="0.4" step="0.01" value="${escapeHtml(c.deadzone)}" />
      <label>Invert Y</label>
      <input id="set-inv" type="checkbox" ${c.invertY ? 'checked' : ''} />
      <label>Vibration</label>
      <input id="set-vib" type="checkbox" ${c.vibration ? 'checked' : ''} />
      <label>Master Volume</label>
      <input id="set-master" type="range" min="0" max="1" step="0.01" value="${escapeHtml(a.master)}" />
      <label>SFX Volume</label>
      <input id="set-sfx" type="range" min="0" max="1" step="0.01" value="${escapeHtml(a.sfx)}" />
      <label>Music Volume</label>
      <input id="set-music" type="range" min="0" max="1" step="0.01" value="${escapeHtml(a.music)}" />
      <label>Weather</label>
      <select id="set-weather">
        ${(['clear', 'rain', 'storm', 'fog'] as WeatherKind[]).map((w) => `<option value="${escapeHtml(w)}" ${this.save.weather === w ? 'selected' : ''}>${escapeHtml(w)}</option>`).join('')}
      </select>
      <label>Time of Day</label>
      <input id="set-time" type="range" min="0" max="1" step="0.01" value="${escapeHtml(this.save.timeOfDay)}" />
      <label>Streaming Readout</label>
      <input id="set-perf" type="checkbox" ${g.showPerf ? 'checked' : ''} />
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
    this.save.graphics.showPerf = (grid.querySelector('#set-perf') as HTMLInputElement).checked;
    this.save.controls.gamepad.jump = Number((grid.querySelector('#set-jump') as HTMLSelectElement).value);
  }

  private buildCineIntruders(): void {
    const host = this.root.querySelector('#cine-intruders');
    if (!host) return;
    host.innerHTML = `
      <div class="brand">Tactical Briefing · Four Intruders</div>
      <div class="cine-intruder-grid">
        ${INTRUDER_DEFS.map((d) => `<article>
          <img src="${escapeHtml(INTRUDER_FULL[d.id])}" alt="${escapeHtml(d.name)}" />
          <h3>${escapeHtml(d.name)}</h3>
          <p>${escapeHtml(d.role)}</p>
        </article>`).join('')}
      </div>
    `;
  }

  private buildCineCivilians(): void {
    const host = this.root.querySelector('#cine-civilians');
    if (!host) return;
    host.innerHTML = `
      <div class="brand">Civilian Cast · Headquarters Staff</div>
      <img class="cine-lineup" src="${escapeHtml(CIVILIAN_PORTRAITS.lineup)}" alt="Male Banker and Female VIP Client A-pose lineup" />
      <div class="cine-civilian-grid">
        <article>
          <img src="${escapeHtml(CIVILIAN_PORTRAITS.manFull)}" alt="Male Banker" />
          <h3>Male Banker</h3>
          <p>Headquarters staff</p>
        </article>
        <article>
          <img src="${escapeHtml(CIVILIAN_PORTRAITS.womanFull)}" alt="Female VIP Client" />
          <h3>Female VIP Client</h3>
          <p>Priority rescue</p>
        </article>
      </div>
    `;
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
      const art = weaponImage(id, 'wheel-art');
      el.innerHTML = `${art}<span>${escapeHtml(WEAPONS[id].name)}</span>`;
      wheel.appendChild(el);
    });
  }
}

export function modeLabel(mode: GameMode): string {
  return mode === 'coop' ? 'Local Co-op' : 'Campaign';
}
