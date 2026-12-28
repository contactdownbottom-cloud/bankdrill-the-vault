import { beforeEach, describe, expect, it } from 'vitest';
import {
  BankdrillCameraSystem,
  defaultCameraSettings,
  sanitizeCameraSettings,
} from '../game/BankdrillCameraSystem';

describe('BankdrillCameraSystem', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns defaults with first-person off', () => {
    const settings = defaultCameraSettings();
    expect(settings.firstPerson).toBe(false);
    expect(settings.distanceCm).toBe(350);
    expect(settings.fov).toBe(90);
    expect(settings.shoulder).toBe('right');
    expect(sanitizeCameraSettings(null).firstPerson).toBe(false);
  });

  it('sanitizes bounds, types, and defaults', () => {
    const sanitized = sanitizeCameraSettings({
      sensitivity: 99,
      distanceCm: 10,
      heightCm: 400,
      fov: 20,
      smoothing: 0,
      aimSensitivity: -1,
      aimFov: 200,
      shoulder: 'left',
      invertY: true,
      shakeIntensity: 9,
      firstPerson: true,
      collision: false,
      deadzone: 2,
      vibrationIntensity: 4,
    });
    expect(sanitized.sensitivity).toBe(2.2);
    expect(sanitized.distanceCm).toBe(220);
    expect(sanitized.heightCm).toBe(110);
    expect(sanitized.fov).toBe(70);
    expect(sanitized.smoothing).toBe(2);
    expect(sanitized.aimSensitivity).toBe(0.2);
    expect(sanitized.aimFov).toBe(80);
    expect(sanitized.shoulder).toBe('left');
    expect(sanitized.invertY).toBe(true);
    expect(sanitized.shakeIntensity).toBe(1.5);
    expect(sanitized.firstPerson).toBe(true);
    expect(sanitized.collision).toBe(false);
    expect(sanitized.deadzone).toBe(0.4);
    expect(sanitized.vibrationIntensity).toBe(1);
    expect(sanitizeCameraSettings({ shoulder: 'up' as 'left' }).shoulder).toBe('right');
  });

  it('cycles camera modes and skips first-person unless enabled', () => {
    const camera = new BankdrillCameraSystem(1.6);
    expect(camera.state.preferredMode).toBe('standard');
    expect(camera.cycleMode()).toBe('close');
    expect(camera.cycleMode()).toBe('shoulder');
    expect(camera.cycleMode()).toBe('exploration');
    expect(camera.cycleMode()).toBe('standard');

    camera.applySettings({ ...defaultCameraSettings(), firstPerson: true });
    camera.state.preferredMode = 'exploration';
    expect(camera.cycleMode()).toBe('firstPerson');
    expect(camera.cycleMode()).toBe('standard');
  });

  it('toggles shoulder side', () => {
    const camera = new BankdrillCameraSystem(1.6);
    expect(camera.settings.shoulder).toBe('right');
    expect(camera.state.shoulderSign).toBe(1);
    camera.swapShoulder();
    expect(camera.settings.shoulder).toBe('left');
    expect(camera.state.shoulderSign).toBe(-1);
    camera.swapShoulder();
    expect(camera.settings.shoulder).toBe('right');
    expect(camera.state.shoulderSign).toBe(1);
  });
});
