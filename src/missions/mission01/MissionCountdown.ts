export class MissionCountdown {
  remaining = 300;
  running = false;
  warnedMinute = false;
  warnedHalf = false;
  private lastBeep = 0;

  start(seconds = 300): void {
    this.remaining = seconds;
    this.running = true;
    this.warnedMinute = false;
    this.warnedHalf = false;
    this.lastBeep = 0;
  }

  stop(): void {
    this.running = false;
  }

  update(dt: number): { warn?: 'minute' | 'half' | 'tick' } {
    if (!this.running) return {};
    this.remaining = Math.max(0, this.remaining - dt);
    if (this.remaining <= 60 && !this.warnedMinute) {
      this.warnedMinute = true;
      return { warn: 'minute' };
    }
    if (this.remaining <= 30 && !this.warnedHalf) {
      this.warnedHalf = true;
      return { warn: 'half' };
    }
    if (this.remaining <= 60) {
      this.lastBeep += dt;
      const interval = this.remaining <= 30 ? 0.5 : 1;
      if (this.lastBeep >= interval) {
        this.lastBeep = 0;
        return { warn: 'tick' };
      }
    }
    return {};
  }

  get expired(): boolean {
    return this.remaining <= 0;
  }

  label(): string {
    const m = Math.floor(this.remaining / 60);
    const s = Math.floor(this.remaining % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  urgency(): 'normal' | 'warn' | 'critical' {
    if (this.remaining <= 30) return 'critical';
    if (this.remaining <= 60) return 'warn';
    return 'normal';
  }
}
