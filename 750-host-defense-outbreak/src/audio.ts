import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import { UnitType } from './types';

class BioAudioEngine {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;
  private lastHumAt = 0;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'host_defense_outbreak_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.loaded) {
      this.loaded = true;
      this.audio
        .load({ bgm: 'assets/audio/bgm_immune.mp3' })
        .then((res) => {
          if (res.loaded.includes('bgm') && !this.bgmStarted) {
            this.bgmStarted = true;
            this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
          }
        })
        .catch(() => {
          // Graceful fallback if BGM cannot load
        });
    } else if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 500 });
    }
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    if (!muted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  private getCtxAndOut(): { ctx: AudioContext; out: GainNode } | null {
    if (this.audio.isMuted()) return null;
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || ctx.state !== 'running') return null;
    return { ctx, out };
  }

  public playUiClick(): void {
    const pair = this.getCtxAndOut();
    if (!pair) return;
    const { ctx, out } = pair;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(620, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.055);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  public playGestureHum(speedRatio: number): void {
    const pair = this.getCtxAndOut();
    if (!pair) return;
    const { ctx, out } = pair;
    const now = ctx.currentTime;
    if (now - this.lastHumAt < 0.075) return;
    this.lastHumAt = now;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const baseFreq = 280 + Math.min(1, speedRatio) * 320;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.15, now + 0.07);
    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  public playUnitSummon(unit: UnitType): void {
    const pair = this.getCtxAndOut();
    if (!pair) return;
    const { ctx, out } = pair;
    const now = ctx.currentTime;

    const notes: Record<UnitType, number[]> = {
      macrophage: [392, 523.25, 659.25],
      neutrophil: [523.25, 698.46, 987.77],
      antibody: [440, 554.37, 880],
      treg: [329.63, 493.88, 659.25],
    };

    const chord = notes[unit];
    chord.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = unit === 'neutrophil' ? 'sawtooth' : 'sine';
      const t0 = now + idx * 0.032;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(unit === 'neutrophil' ? 0.09 : 0.12, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
      osc.connect(gain).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.24);
    });
  }

  public playComplementPop(): void {
    const pair = this.getCtxAndOut();
    if (!pair) return;
    const { ctx, out } = pair;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.11);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playEngulf(): void {
    const pair = this.getCtxAndOut();
    if (!pair) return;
    const { ctx, out } = pair;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.16);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain).connect(out);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  public playNeutrophilBurst(): void {
    const pair = this.getCtxAndOut();
    if (!pair) return;
    const { ctx, out } = pair;
    const now = ctx.currentTime;

    // Crisp filtered noise burst + bright snap
    const bufLen = Math.floor(ctx.sampleRate * 0.16);
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.Q.setValueAtTime(1.8, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.24, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    noise.connect(filter).connect(nGain).connect(out);
    noise.start(now);

    const osc = ctx.createOscillator();
    const oGain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.12);
    oGain.gain.setValueAtTime(0.14, now);
    oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(oGain).connect(out);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playArmorPierce(): void {
    // Deep bass thrum + neon bioluminescent shimmer
    const pair = this.getCtxAndOut();
    if (!pair) return;
    const { ctx, out } = pair;
    const now = ctx.currentTime;

    // 1) Deep sub-bass thrum
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(118, now);
    sub.frequency.exponentialRampToValueAtTime(48, now + 0.42);
    subGain.gain.setValueAtTime(0.36, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    sub.connect(subGain).connect(out);
    sub.start(now);
    sub.stop(now + 0.5);

    // 2) Warm resonant mid-bass body
    const body = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(220, now);
    body.frequency.exponentialRampToValueAtTime(110, now + 0.3);
    bodyGain.gain.setValueAtTime(0.16, now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    body.connect(bodyGain).connect(out);
    body.start(now);
    body.stop(now + 0.35);

    // 3) Bioluminescent crystalline shimmer chord
    const shimmerFreqs = [880, 1108.73, 1318.51, 1760];
    shimmerFreqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.028;
      osc.frequency.setValueAtTime(f, t0);
      osc.frequency.exponentialRampToValueAtTime(f * 1.03, t0 + 0.32);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.095, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.38);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.4);
    });
  }

  public playNecrosisAlarm(): void {
    const pair = this.getCtxAndOut();
    if (!pair) return;
    const { ctx, out } = pair;
    const now = ctx.currentTime;

    for (let i = 0; i < 2; i++) {
      const t0 = now + i * 0.16;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(210, t0);
      osc.frequency.linearRampToValueAtTime(145, t0 + 0.13);
      gain.gain.setValueAtTime(0.15, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);
      osc.connect(gain).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.15);
    }
  }

  public playStabilize(): void {
    const pair = this.getCtxAndOut();
    if (!pair) return;
    const { ctx, out } = pair;
    const now = ctx.currentTime;
    const freqs = [440, 587.33, 880];
    freqs.forEach((f, i) => {
      const t0 = now + i * 0.05;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t0);
      g.gain.setValueAtTime(0.13, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.24);
    });
  }

  public playWaveClear(): void {
    const pair = this.getCtxAndOut();
    if (!pair) return;
    const { ctx, out } = pair;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => {
      const t0 = now + i * 0.085;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t0);
      g.gain.setValueAtTime(0.001, t0);
      g.gain.linearRampToValueAtTime(0.16, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.36);
      osc.connect(g).connect(out);
      osc.start(t0);
      osc.stop(t0 + 0.38);
    });
  }
}

export const bioAudio = new BioAudioEngine();
