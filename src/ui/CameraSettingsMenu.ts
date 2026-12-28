import {
  defaultCameraSettings,
  saveCameraSettings,
  sanitizeCameraSettings,
  type BankdrillCameraSettings,
  type ShoulderSide,
} from '../game/BankdrillCameraSystem';
import { escapeHtml } from './escapeHtml';

export interface CameraSettingsMenuHandlers {
  onChange: (settings: BankdrillCameraSettings, live: boolean) => void;
  onReset: (settings: BankdrillCameraSettings) => void;
}

export class CameraSettingsMenu {
  private settings: BankdrillCameraSettings;
  private handlers: CameraSettingsMenuHandlers;
  private host: HTMLElement | null = null;

  constructor(settings: BankdrillCameraSettings, handlers: CameraSettingsMenuHandlers) {
    this.settings = sanitizeCameraSettings(settings);
    this.handlers = handlers;
  }

  setSettings(settings: BankdrillCameraSettings): void {
    this.settings = sanitizeCameraSettings(settings);
    if (this.host) this.render(this.host);
  }

  mount(host: HTMLElement): void {
    this.host = host;
    this.render(host);
  }

  read(): BankdrillCameraSettings {
    if (!this.host) return this.settings;
    const g = (id: string) => this.host!.querySelector(id) as HTMLInputElement | HTMLSelectElement | null;
    const next = sanitizeCameraSettings({
      sensitivity: Number((g('#cam-sens') as HTMLInputElement | null)?.value ?? this.settings.sensitivity),
      distanceCm: Number((g('#cam-dist') as HTMLInputElement | null)?.value ?? this.settings.distanceCm),
      heightCm: Number((g('#cam-height') as HTMLInputElement | null)?.value ?? this.settings.heightCm),
      fov: Number((g('#cam-fov') as HTMLInputElement | null)?.value ?? this.settings.fov),
      smoothing: Number((g('#cam-smooth') as HTMLInputElement | null)?.value ?? this.settings.smoothing),
      aimSensitivity: Number((g('#cam-aim-sens') as HTMLInputElement | null)?.value ?? this.settings.aimSensitivity),
      aimFov: Number((g('#cam-aim-fov') as HTMLInputElement | null)?.value ?? this.settings.aimFov),
      shoulder: ((g('#cam-shoulder') as HTMLSelectElement | null)?.value as ShoulderSide) ?? this.settings.shoulder,
      invertY: Boolean((g('#cam-inv-y') as HTMLInputElement | null)?.checked),
      invertX: Boolean((g('#cam-inv-x') as HTMLInputElement | null)?.checked),
      shakeIntensity: Number((g('#cam-shake') as HTMLInputElement | null)?.value ?? this.settings.shakeIntensity * 100) / 100,
      firstPerson: Boolean((g('#cam-fp') as HTMLInputElement | null)?.checked),
      collision: this.settings.collision,
      deadzone: Number((g('#cam-dead') as HTMLInputElement | null)?.value ?? this.settings.deadzone),
      vibration: Boolean((g('#cam-vib') as HTMLInputElement | null)?.checked),
      vibrationIntensity: Number((g('#cam-vib-int') as HTMLInputElement | null)?.value ?? this.settings.vibrationIntensity * 100) / 100,
    });
    this.settings = next;
    return next;
  }

  persist(): BankdrillCameraSettings {
    const next = this.read();
    saveCameraSettings(next);
    return next;
  }

  private render(host: HTMLElement): void {
    const s = this.settings;
    host.innerHTML = `
      <div class="camera-settings">
        <div class="brand">BANKDRILL Camera</div>
        <h3>Camera Settings</h3>
        <p class="muted">Distances are shown in Unreal-style centimeters. 1 Three.js meter = 100 cm. First-person stays off unless you enable it.</p>
        <div class="settings-grid camera-grid">
          <label>Camera Sensitivity</label>
          <div class="slider-row"><input id="cam-sens" type="range" min="0.3" max="2.2" step="0.05" value="${escapeHtml(s.sensitivity)}" /><span id="cam-sens-val">${escapeHtml(s.sensitivity.toFixed(2))}</span></div>
          <label>Camera Distance</label>
          <div class="slider-row"><input id="cam-dist" type="range" min="220" max="500" step="5" value="${escapeHtml(s.distanceCm)}" /><span id="cam-dist-val">${escapeHtml(s.distanceCm)} cm</span></div>
          <label>Camera Height</label>
          <div class="slider-row"><input id="cam-height" type="range" min="30" max="110" step="1" value="${escapeHtml(s.heightCm)}" /><span id="cam-height-val">${escapeHtml(s.heightCm)} cm</span></div>
          <label>Camera Field of View</label>
          <div class="slider-row"><input id="cam-fov" type="range" min="70" max="110" step="1" value="${escapeHtml(s.fov)}" /><span id="cam-fov-val">${escapeHtml(s.fov)}°</span></div>
          <label>Camera Smoothing</label>
          <div class="slider-row"><input id="cam-smooth" type="range" min="2" max="16" step="0.5" value="${escapeHtml(s.smoothing)}" /><span id="cam-smooth-val">${escapeHtml(s.smoothing)}</span></div>
          <label>Aim Sensitivity</label>
          <div class="slider-row"><input id="cam-aim-sens" type="range" min="0.2" max="1.6" step="0.05" value="${escapeHtml(s.aimSensitivity)}" /><span id="cam-aim-sens-val">${escapeHtml(s.aimSensitivity.toFixed(2))}</span></div>
          <label>Aim Zoom / Aim FOV</label>
          <div class="slider-row"><input id="cam-aim-fov" type="range" min="55" max="80" step="1" value="${escapeHtml(s.aimFov)}" /><span id="cam-aim-fov-val">${escapeHtml(s.aimFov)}°</span></div>
          <label>Shoulder Preference</label>
          <select id="cam-shoulder">
            <option value="right" ${s.shoulder === 'right' ? 'selected' : ''}>Right</option>
            <option value="left" ${s.shoulder === 'left' ? 'selected' : ''}>Left</option>
          </select>
          <label>Invert Y</label>
          <input id="cam-inv-y" type="checkbox" ${s.invertY ? 'checked' : ''} />
          <label>Invert X</label>
          <input id="cam-inv-x" type="checkbox" ${s.invertX ? 'checked' : ''} />
          <label>Camera Shake Intensity</label>
          <div class="slider-row"><input id="cam-shake" type="range" min="0" max="150" step="5" value="${escapeHtml(Math.round(s.shakeIntensity * 100))}" /><span id="cam-shake-val">${escapeHtml(Math.round(s.shakeIntensity * 100))}%</span></div>
          <label>First-Person Option</label>
          <input id="cam-fp" type="checkbox" ${s.firstPerson ? 'checked' : ''} />
          <label>Stick Dead Zone</label>
          <div class="slider-row"><input id="cam-dead" type="range" min="0.05" max="0.4" step="0.01" value="${escapeHtml(s.deadzone)}" /><span id="cam-dead-val">${escapeHtml(s.deadzone.toFixed(2))}</span></div>
          <label>Controller Vibration</label>
          <input id="cam-vib" type="checkbox" ${s.vibration ? 'checked' : ''} />
          <label>Vibration Intensity</label>
          <div class="slider-row"><input id="cam-vib-int" type="range" min="0" max="100" step="5" value="${escapeHtml(Math.round(s.vibrationIntensity * 100))}" /><span id="cam-vib-int-val">${escapeHtml(Math.round(s.vibrationIntensity * 100))}%</span></div>
        </div>
        <p class="muted camera-binds">Cycle modes: V / R3. Shoulder: Alt, Z, or D-Pad Left. Aim: RMB / LT / L2. Cinematic drive: T or R3 while driving. Melee: B / D-Pad Down.</p>
        <button class="menu-btn" type="button" id="cam-reset">Reset to BANKDRILL Defaults</button>
      </div>
    `;
    const emit = (live: boolean) => {
      const next = this.read();
      this.refreshLabels(next);
      this.handlers.onChange(next, live);
    };
    host.querySelectorAll('input,select').forEach((el) => {
      el.addEventListener('input', () => emit(true));
      el.addEventListener('change', () => emit(false));
    });
    host.querySelector('#cam-reset')?.addEventListener('click', () => {
      this.settings = defaultCameraSettings();
      saveCameraSettings(this.settings);
      this.render(host);
      this.handlers.onReset(this.settings);
    });
  }

  private refreshLabels(s: BankdrillCameraSettings): void {
    if (!this.host) return;
    const set = (id: string, text: string) => {
      const el = this.host!.querySelector(id);
      if (el) el.textContent = text;
    };
    set('#cam-sens-val', s.sensitivity.toFixed(2));
    set('#cam-dist-val', `${s.distanceCm} cm`);
    set('#cam-height-val', `${s.heightCm} cm`);
    set('#cam-fov-val', `${s.fov}°`);
    set('#cam-smooth-val', String(s.smoothing));
    set('#cam-aim-sens-val', s.aimSensitivity.toFixed(2));
    set('#cam-aim-fov-val', `${s.aimFov}°`);
    set('#cam-shake-val', `${Math.round(s.shakeIntensity * 100)}%`);
    set('#cam-dead-val', s.deadzone.toFixed(2));
    set('#cam-vib-int-val', `${Math.round(s.vibrationIntensity * 100)}%`);
  }
}
