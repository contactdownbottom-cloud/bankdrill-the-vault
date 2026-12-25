import type { ControlSettings } from './types';

export type PadFamily = 'xbox' | 'playstation' | 'generic';

export interface PlayerInput {
  moveX: number;
  moveY: number;
  lookX: number;
  lookY: number;
  sprint: boolean;
  jump: boolean;
  crouch: boolean;
  interact: boolean;
  reload: boolean;
  aim: boolean;
  fire: boolean;
  wheel: boolean;
  switchWeapon: boolean;
  melee: boolean;
  pause: boolean;
  vehicle: boolean;
  shoulder: boolean;
  cameraMode: boolean;
  cinematicDrive: boolean;
  inventory: boolean;
  ability: boolean;
  weaponSlot: number;
  scroll: number;
}

export interface ButtonGlyphs {
  jump: string;
  crouch: string;
  interact: string;
  reload: string;
  aim: string;
  fire: string;
  wheel: string;
  switchWeapon: string;
  melee: string;
  pause: string;
  sprint: string;
  vehicle: string;
  ability: string;
  cameraMode: string;
  shoulder: string;
  cinematicDrive: string;
  inventory: string;
}

const XBOX_GLYPHS: ButtonGlyphs = {
  jump: 'A',
  crouch: 'B',
  interact: 'X',
  reload: 'X',
  aim: 'LT',
  fire: 'RT',
  wheel: 'LB',
  switchWeapon: 'Y',
  melee: 'D-Down',
  pause: 'Menu',
  sprint: 'LS',
  vehicle: 'X',
  ability: 'RB',
  cameraMode: 'RS',
  shoulder: 'D-Left',
  cinematicDrive: 'RS',
  inventory: 'D-Right',
};

const PS_GLYPHS: ButtonGlyphs = {
  jump: 'Cross',
  crouch: 'Circle',
  interact: 'Square',
  reload: 'Square',
  aim: 'L2',
  fire: 'R2',
  wheel: 'L1',
  switchWeapon: 'Triangle',
  melee: 'D-Down',
  pause: 'Options',
  sprint: 'L3',
  vehicle: 'Square',
  ability: 'R1',
  cameraMode: 'R3',
  shoulder: 'D-Left',
  cinematicDrive: 'R3',
  inventory: 'D-Right',
};

const KB_GLYPHS: ButtonGlyphs = {
  jump: 'Space',
  crouch: 'C',
  interact: 'E',
  reload: 'R',
  aim: 'RMB',
  fire: 'LMB',
  wheel: 'Q',
  switchWeapon: '1-5',
  melee: 'B',
  pause: 'Esc',
  sprint: 'Shift',
  vehicle: 'F',
  ability: 'X',
  cameraMode: 'V',
  shoulder: 'Alt / Z',
  cinematicDrive: 'T',
  inventory: 'I',
};

function emptyInput(): PlayerInput {
  return {
    moveX: 0,
    moveY: 0,
    lookX: 0,
    lookY: 0,
    sprint: false,
    jump: false,
    crouch: false,
    interact: false,
    reload: false,
    aim: false,
    fire: false,
    wheel: false,
    switchWeapon: false,
    melee: false,
    pause: false,
    vehicle: false,
    shoulder: false,
    cameraMode: false,
    cinematicDrive: false,
    inventory: false,
    ability: false,
    weaponSlot: 0,
    scroll: 0,
  };
}

function applyDeadzone(v: number, dz: number): number {
  const a = Math.abs(v);
  if (a < dz) return 0;
  const sign = v < 0 ? -1 : 1;
  return sign * ((a - dz) / (1 - dz));
}

export class InputManager {
  settings: ControlSettings;
  keys = new Set<string>();
  mouseDX = 0;
  mouseDY = 0;
  mouseButtons = new Set<number>();
  wheelDelta = 0;
  pointerLocked = false;
  usingGamepad = [false, false];
  padFamily: PadFamily = 'generic';
  lastPadId = '';
  private prevButtons: boolean[][] = [[], []];
  private justPressed = new Set<string>();
  private wheelHeldAt = [0, 0];
  private wheelTapShoulder = [false, false];
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement, settings: ControlSettings) {
    this.canvas = canvas;
    this.settings = settings;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
    window.addEventListener('wheel', this.onWheel, { passive: true });
    document.addEventListener('pointerlockchange', this.onPointerLock);
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    window.removeEventListener('wheel', this.onWheel);
    document.removeEventListener('pointerlockchange', this.onPointerLock);
  }

  requestLock(): void {
    if (document.pointerLockElement !== this.canvas) {
      void this.canvas.requestPointerLock();
    }
  }

  exitLock(): void {
    if (document.pointerLockElement) document.exitPointerLock();
  }

  glyphs(playerIndex: number): ButtonGlyphs {
    if (this.usingGamepad[playerIndex]) {
      return this.padFamily === 'playstation' ? PS_GLYPHS : XBOX_GLYPHS;
    }
    return KB_GLYPHS;
  }

  consumeJust(action: string): boolean {
    if (this.justPressed.has(action)) {
      this.justPressed.delete(action);
      return true;
    }
    return false;
  }

  endFrame(): void {
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.wheelDelta = 0;
    this.justPressed.clear();
  }

  sample(playerIndex: number, coop: boolean): PlayerInput {
    const out = emptyInput();
    const pads = navigator.getGamepads?.() ?? [];
    const pad = this.findPad(pads, playerIndex, coop);
    if (pad) {
      this.usingGamepad[playerIndex] = true;
      this.detectFamily(pad);
      this.readPad(pad, playerIndex, out);
    } else {
      this.usingGamepad[playerIndex] = false;
    }

    const keyboardPlayer = !coop || playerIndex === 0;
    if (keyboardPlayer && (!pad || playerIndex === 0)) {
      this.readKeyboardMouse(out, Boolean(pad) && playerIndex === 0);
    }
    return out;
  }

  rumble(playerIndex: number, strong: number, weak: number, ms: number): void {
    if (!this.settings.vibration) return;
    const pads = navigator.getGamepads?.() ?? [];
    const pad = this.findPad(pads, playerIndex, true);
    const actuator = pad?.vibrationActuator;
    if (!actuator) return;
    const intensity = this.settings.vibrationIntensity ?? 1;
    void actuator.playEffect('dual-rumble', {
      duration: ms,
      strongMagnitude: Math.min(1, strong * intensity),
      weakMagnitude: Math.min(1, weak * intensity),
    });
  }

  private findPad(pads: (Gamepad | null)[], playerIndex: number, coop: boolean): Gamepad | null {
    const connected = pads.filter((p): p is Gamepad => Boolean(p));
    if (!coop) return connected[0] ?? null;
    return connected[playerIndex] ?? null;
  }

  private detectFamily(pad: Gamepad): void {
    this.lastPadId = pad.id;
    const id = pad.id.toLowerCase();
    if (id.includes('dualsense') || id.includes('dualshock') || id.includes('054c') || id.includes('playstation')) {
      this.padFamily = 'playstation';
    } else if (id.includes('xbox') || id.includes('xinput') || id.includes('045e')) {
      this.padFamily = 'xbox';
    } else {
      this.padFamily = 'generic';
    }
  }

  private readPad(pad: Gamepad, playerIndex: number, out: PlayerInput): void {
    const dz = this.settings.deadzone;
    const ax = pad.axes;
    out.moveX = applyDeadzone(ax[0] ?? 0, dz);
    out.moveY = applyDeadzone(ax[1] ?? 0, dz);
    const lookScale = 2.4 * this.settings.lookSensitivity;
    out.lookX = applyDeadzone(ax[2] ?? 0, dz) * lookScale * (this.settings.invertX ? -1 : 1);
    out.lookY = applyDeadzone(ax[3] ?? 0, dz) * lookScale * (this.settings.invertY ? -1 : 1);

    const map = this.settings.gamepad;
    const pressed = (idx: number) => Boolean(pad.buttons[idx]?.pressed) || (pad.buttons[idx]?.value ?? 0) > 0.45;
    const just = (idx: number) => pressed(idx) && !this.prevButtons[playerIndex][idx];

    out.jump = just(map.jump);
    out.crouch = just(map.crouch);
    out.interact = just(map.interact);
    out.reload = just(map.interact);
    out.switchWeapon = just(map.switchWeapon);
    out.wheel = pressed(map.wheel);
    out.melee = just(map.melee);
    out.sprint = pressed(map.sprint);
    out.pause = just(map.pause);
    out.aim = (pad.buttons[map.aim]?.value ?? 0) > 0.2 || pressed(map.aim);
    out.fire = (pad.buttons[map.fire]?.value ?? 0) > 0.2 || pressed(map.fire);
    out.ability = just(map.ability);
    out.shoulder = just(map.shoulder) || just(8);
    out.cameraMode = just(map.cameraMode ?? 11);
    out.cinematicDrive = just(map.cameraMode ?? 11);
    out.inventory = just(map.inventory ?? 15);
    out.vehicle = just(map.interact);

    const wheelDown = pressed(map.wheel);
    const wheelWas = Boolean(this.prevButtons[playerIndex][map.wheel]);
    if (wheelDown && !wheelWas) this.wheelHeldAt[playerIndex] = performance.now();
    if (!wheelDown && wheelWas) {
      const held = performance.now() - this.wheelHeldAt[playerIndex];
      if (held < 180 && Math.abs(out.moveX) + Math.abs(out.moveY) < 0.35) this.wheelTapShoulder[playerIndex] = true;
    }
    if (this.wheelTapShoulder[playerIndex]) {
      out.shoulder = true;
      this.wheelTapShoulder[playerIndex] = false;
    }

    this.prevButtons[playerIndex] = pad.buttons.map((b) => b.pressed || b.value > 0.45);
  }

  private readKeyboardMouse(out: PlayerInput, additive: boolean): void {
    const k = this.settings.keyboard;
    const down = (code: string) => this.keys.has(code);
    const axisX = (down(k.right) ? 1 : 0) - (down(k.left) ? 1 : 0);
    const axisY = (down(k.back) ? 1 : 0) - (down(k.forward) ? 1 : 0);
    if (!additive || Math.abs(axisX) + Math.abs(axisY) > 0) {
      out.moveX = axisX;
      out.moveY = axisY;
    }
    const sens = this.settings.lookSensitivity * 0.0022;
    out.lookX += this.mouseDX * sens * 18 * (this.settings.invertX ? -1 : 1);
    out.lookY += this.mouseDY * sens * 18 * (this.settings.invertY ? -1 : 1);
    out.sprint = out.sprint || down(k.sprint);
    out.jump = out.jump || this.justPressed.has('jump');
    out.crouch = out.crouch || this.justPressed.has('crouch');
    out.interact = out.interact || this.justPressed.has('interact');
    out.reload = out.reload || this.justPressed.has('reload');
    out.aim = out.aim || this.mouseButtons.has(2);
    out.fire = out.fire || this.mouseButtons.has(0);
    out.wheel = out.wheel || down(k.wheel) || down(k.wheelAlt);
    out.melee = out.melee || this.justPressed.has('melee');
    out.pause = out.pause || this.justPressed.has('pause');
    out.vehicle = out.vehicle || this.justPressed.has('vehicle');
    out.shoulder = out.shoulder || this.justPressed.has('shoulder') || this.justPressed.has('shoulderAlt') || this.justPressed.has('shoulderAltRight');
    out.cameraMode = out.cameraMode || this.justPressed.has('cameraMode');
    out.cinematicDrive = out.cinematicDrive || this.justPressed.has('cinematicDrive');
    out.inventory = out.inventory || this.justPressed.has('inventory');
    out.ability = out.ability || this.justPressed.has('ability');
    if (this.justPressed.has('weapon1')) out.weaponSlot = 1;
    if (this.justPressed.has('weapon2')) out.weaponSlot = 2;
    if (this.justPressed.has('weapon3')) out.weaponSlot = 3;
    if (this.justPressed.has('weapon4')) out.weaponSlot = 4;
    if (this.justPressed.has('weapon5')) out.weaponSlot = 5;
    out.scroll = this.wheelDelta;
    if (this.justPressed.has('switchWeaponKey')) out.switchWeapon = true;
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    this.keys.add(e.code);
    const k = this.settings.keyboard;
    const mark = (action: string, code: string) => {
      if (e.code === code) this.justPressed.add(action);
    };
    mark('jump', k.jump);
    mark('crouch', k.crouch);
    mark('interact', k.interact);
    mark('reload', k.reload);
    mark('melee', k.melee);
    mark('pause', k.pause);
    mark('vehicle', k.vehicle);
    mark('shoulder', k.shoulder);
    mark('shoulderAlt', k.shoulderAlt ?? 'AltLeft');
    mark('shoulderAltRight', 'AltRight');
    mark('cameraMode', k.cameraMode ?? 'KeyV');
    mark('cinematicDrive', k.cinematicDrive ?? 'KeyT');
    mark('inventory', k.inventory ?? 'KeyI');
    mark('ability', k.ability);
    mark('weapon1', k.weapon1);
    mark('weapon2', k.weapon2);
    mark('weapon3', k.weapon3);
    mark('weapon4', k.weapon4);
    mark('weapon5', k.weapon5);
    if (e.code === 'Tab') e.preventDefault();
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onMouseDown = (e: MouseEvent): void => {
    this.mouseButtons.add(e.button);
    this.usingGamepad[0] = false;
  };

  private onMouseUp = (e: MouseEvent): void => {
    this.mouseButtons.delete(e.button);
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (!this.pointerLocked) return;
    this.mouseDX += e.movementX;
    this.mouseDY += e.movementY;
  };

  private onWheel = (e: WheelEvent): void => {
    this.wheelDelta += Math.sign(e.deltaY);
  };

  private onPointerLock = (): void => {
    this.pointerLocked = document.pointerLockElement === this.canvas;
  };
}
