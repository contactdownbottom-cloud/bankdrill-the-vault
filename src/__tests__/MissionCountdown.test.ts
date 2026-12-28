import { describe, expect, it } from 'vitest';
import { MissionCountdown } from '../missions/mission01/MissionCountdown';

describe('MissionCountdown', () => {
  it('starts at five minutes and formats the label', () => {
    const clock = new MissionCountdown();
    clock.start();
    expect(clock.remaining).toBe(300);
    expect(clock.running).toBe(true);
    expect(clock.label()).toBe('05:00');
    expect(clock.urgency()).toBe('normal');
    expect(clock.expired).toBe(false);
  });

  it('emits minute, half, and tick warnings', () => {
    const clock = new MissionCountdown();
    clock.start(61);
    expect(clock.update(1.1)).toEqual({ warn: 'minute' });
    expect(clock.urgency()).toBe('warn');
    clock.remaining = 30.2;
    expect(clock.update(0.3)).toEqual({ warn: 'half' });
    expect(clock.urgency()).toBe('critical');
    expect(clock.update(0.5)).toEqual({ warn: 'tick' });
  });

  it('expires at zero and ignores updates while stopped', () => {
    const clock = new MissionCountdown();
    clock.start(1);
    clock.update(1.5);
    expect(clock.remaining).toBe(0);
    expect(clock.expired).toBe(true);
    expect(clock.label()).toBe('00:00');
    clock.stop();
    clock.update(5);
    expect(clock.remaining).toBe(0);
  });
});
