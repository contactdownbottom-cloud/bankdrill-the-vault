import type { AudioSettings } from './types';

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private sfx!: GainNode;
  private music!: GainNode;
  private noiseBuffer: AudioBuffer | null = null;
  private musicTimer = 0;
  private combat = 0;
  settings: AudioSettings;
  started = false;

  constructor(settings: AudioSettings) {
    this.settings = settings;
  }

  async unlock(): Promise<void> {
    if (this.started) {
      if (this.ctx?.state === 'suspended') await this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new Ctx();
    this.master = this.ctx.createGain();
    this.sfx = this.ctx.createGain();
    this.music = this.ctx.createGain();
    this.sfx.connect(this.master);
    this.music.connect(this.master);
    this.master.connect(this.ctx.destination);
    this.applyVolumes();
    this.noiseBuffer = this.makeNoise(2);
    this.started = true;
    this.startAmbience();
  }

  applyVolumes(): void {
    if (!this.started) return;
    this.master.gain.value = this.settings.master;
    this.sfx.gain.value = this.settings.sfx;
    this.music.gain.value = this.settings.music;
  }

  setCombat(level: number): void {
    this.combat = level;
  }

  update(dt: number): void {
    if (!this.started || !this.ctx) return;
    this.musicTimer -= dt;
    if (this.musicTimer <= 0) {
      this.pulseMusic();
      this.musicTimer = this.combat > 0.4 ? 0.42 : 0.78;
    }
  }

  gunshot(heavy = false): void {
    this.burst(heavy ? 0.18 : 0.11, heavy ? 180 : 320, heavy ? 0.55 : 0.38);
    this.tone(heavy ? 90 : 140, 0.08, 'square', 0.12);
  }

  reload(): void {
    this.tone(420, 0.05, 'square', 0.08);
    this.tone(280, 0.07, 'triangle', 0.07, 0.08);
  }

  footstep(sprint: boolean): void {
    this.burst(0.04, sprint ? 180 : 140, 0.08);
  }

  ui(): void {
    this.tone(660, 0.06, 'triangle', 0.08);
  }

  alarm(): void {
    this.tone(740, 0.18, 'sawtooth', 0.1);
    this.tone(520, 0.18, 'sawtooth', 0.1, 0.18);
  }

  dispatchAlarm(): void {
    this.tone(880, 0.22, 'sawtooth', 0.14);
    this.tone(440, 0.28, 'square', 0.1, 0.2);
    this.tone(880, 0.22, 'sawtooth', 0.14, 0.42);
    this.burst(0.35, 220, 0.18);
  }

  cinematicWhoosh(): void {
    this.burst(0.28, 90, 0.12);
    this.tone(140, 0.22, 'sine', 0.05);
  }

  timerWarn(urgent: boolean): void {
    this.tone(urgent ? 980 : 720, urgent ? 0.12 : 0.08, 'square', urgent ? 0.12 : 0.07);
  }

  pickup(): void {
    this.tone(520, 0.08, 'triangle', 0.09);
    this.tone(780, 0.1, 'triangle', 0.08, 0.07);
  }

  radio(): void {
    this.burst(0.08, 900, 0.08);
    this.tone(640, 0.1, 'square', 0.05, 0.04);
  }

  thunder(): void {
    this.burst(0.7, 80, 0.45);
  }

  engine(speed: number): void {
    if (!this.ctx || speed < 0.05) return;
    this.tone(60 + speed * 40, 0.08, 'sawtooth', 0.03);
  }

  hit(): void {
    this.tone(180, 0.07, 'square', 0.1);
  }

  private startAmbience(): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const g = this.ctx.createGain();
    g.gain.value = 0.035;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfx);
    src.start();
  }

  private pulseMusic(): void {
    if (!this.ctx) return;
    const base = this.combat > 0.4 ? 55 : 46;
    this.musicTone(base, 0.7, 0.05);
    this.musicTone(base * 1.5, 0.5, 0.03);
    if (this.combat > 0.4) this.musicTone(base * 2, 0.2, 0.025);
  }

  private musicTone(freq: number, dur: number, gain: number): void {
    if (!this.ctx) return;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.value = freq;
    g.gain.value = gain;
    g.gain.exponentialRampToValueAtTime(0.0001, this.ctx.currentTime + dur);
    o.connect(g);
    g.connect(this.music);
    o.start();
    o.stop(this.ctx.currentTime + dur);
  }

  private tone(freq: number, dur: number, type: OscillatorType, gain: number, delay = 0): void {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(this.sfx);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private burst(dur: number, cutoff: number, gain: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff * 8;
    const g = this.ctx.createGain();
    const t = this.ctx.currentTime;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfx);
    src.start();
    src.stop(t + dur + 0.02);
  }

  private makeNoise(seconds: number): AudioBuffer {
    const ctx = this.ctx!;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }
}
