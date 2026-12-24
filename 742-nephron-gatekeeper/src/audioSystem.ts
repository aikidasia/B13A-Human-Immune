import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import type { GateLevel } from './types';

export class NephronAudio {
  private audio: AudioManager;
  private bgmLoaded = false;
  private bgmPlaying = false;
  private humOsc: OscillatorNode | null = null;
  private humGain: GainNode | null = null;
  private humFilter: BiquadFilterNode | null = null;
  private lastReabsorbTime = 0;
  private lastWarnTime = 0;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.72,
      muteStorageKey: 'nephron_gatekeeper_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  public async preload(): Promise<void> {
    try {
      const res = await this.audio.load({
        bgm: 'assets/audio/bgm_nephron.mp3',
      });
      this.bgmLoaded = res.loaded.includes('bgm');
    } catch {
      this.bgmLoaded = false;
    }
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (this.bgmLoaded && !this.bgmPlaying) {
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 900 });
      this.bgmPlaying = true;
    }
    this.ensurePressureHum();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    if (!muted && this.bgmLoaded && !this.bgmPlaying) {
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
      this.bgmPlaying = true;
    }
    return muted;
  }

  private ensurePressureHum(): void {
    const ctx = this.audio.context;
    const sfxGain = this.audio.sfxGain;
    if (!ctx || !sfxGain || this.humOsc) return;

    try {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.value = 68;
      filter.type = 'lowpass';
      filter.frequency.value = 180;
      gain.gain.value = 0.0;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(sfxGain);
      osc.start();

      this.humOsc = osc;
      this.humFilter = filter;
      this.humGain = gain;
    } catch {
      // Ignore if AudioContext not yet active
    }
  }

  public updatePressureHum(active: boolean, filtrationPressure: number, tubularPressure: number): void {
    const ctx = this.audio.context;
    if (!ctx || !this.humOsc || !this.humGain || !this.humFilter) return;
    const now = ctx.currentTime;
    if (!active || this.audio.isMuted()) {
      this.humGain.gain.setTargetAtTime(0, now, 0.12);
      return;
    }
    const baseFreq = 58 + filtrationPressure * 52 + (tubularPressure / 100) * 35;
    const targetVol = 0.025 + filtrationPressure * 0.035 + (tubularPressure / 100) * 0.03;
    this.humOsc.frequency.setTargetAtTime(baseFreq, now, 0.08);
    this.humFilter.frequency.setTargetAtTime(160 + tubularPressure * 3.5, now, 0.08);
    this.humGain.gain.setTargetAtTime(targetVol, now, 0.1);
  }

  public playGateToggle(level: GateLevel): void {
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    const freqs = [330, 440, 587.33];
    const f = freqs[level];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f * 0.85, now);
    osc.frequency.exponentialRampToValueAtTime(f, now + 0.055);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playReabsorbTick(pitchOffset = 0): void {
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    if (now - this.lastReabsorbTime < 0.09) return;
    this.lastReabsorbTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const base = 680 + pitchOffset * 120 + (Math.random() - 0.5) * 40;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.25, now + 0.06);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playFlushWhoosh(): void {
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    // Filtered noise whoosh
    const bufferSize = Math.floor(ctx.sampleRate * 0.75);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.6;
    filter.frequency.setValueAtTime(280, now);
    filter.frequency.exponentialRampToValueAtTime(1600, now + 0.35);
    filter.frequency.exponentialRampToValueAtTime(420, now + 0.72);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.74);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(out);
    noise.start(now);

    // Bright resonant sweep
    const osc = ctx.createOscillator();
    const og = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(880, now + 0.38);
    og.gain.setValueAtTime(0.001, now);
    og.gain.linearRampToValueAtTime(0.11, now + 0.08);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc.connect(og);
    og.connect(out);
    osc.start(now);
    osc.stop(now + 0.46);
  }

  public playBypassAlarm(): void {
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const start = now + i * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520 - i * 45, start);
      osc.frequency.linearRampToValueAtTime(340 - i * 35, start + 0.11);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1200;

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.16, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.12);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 0.13);
    }
  }

  public playStateChange(): void {
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    const notes = [392, 493.88, 587.33];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.07;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.09, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.32);
      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 0.34);
    });
  }

  public playWarningPing(): void {
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    if (now - this.lastWarnTime < 1.1) return;
    this.lastWarnTime = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.setValueAtTime(480, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playGameOver(): void {
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;

    const now = ctx.currentTime;
    const notes = [392, 349.23, 293.66, 220];
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.14;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.36);
      osc.connect(gain);
      gain.connect(out);
      osc.start(start);
      osc.stop(start + 0.38);
    });
  }

  public dispose(): void {
    try {
      this.humOsc?.stop();
    } catch {
      // ignore
    }
    this.humOsc = null;
    this.humGain = null;
    this.humFilter = null;
    this.audio.dispose();
  }
}
