import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import type { BondTier, FolliclePhase, PacketKind } from './types';

export class WorkshopAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.75,
      muteStorageKey: 'follicle_foundry_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load({
        bgm: 'assets/audio/workshop_bgm.mp3',
      });
    } catch {
      // Proceed gracefully with procedural SFX if BGM fails in headless mode
    }
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  toggleMute(): boolean {
    const next = this.manager.toggleMute();
    if (!next && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return next;
  }

  private getCtxAndBus(): { ctx: AudioContext; bus: GainNode } | null {
    if (this.manager.isMuted()) return null;
    const ctx = this.manager.context;
    const bus = this.manager.sfxGain;
    if (!ctx || !bus || ctx.state === 'suspended') return null;
    return { ctx, bus };
  }

  /** Crisp mechanical pneumatic click when toggling a sorter gate */
  playGateSwitch(toFeed: boolean): void {
    const audio = this.getCtxAndBus();
    if (!audio) return;
    const { ctx, bus } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(toFeed ? 320 : 240, now);
    osc.frequency.exponentialRampToValueAtTime(toFeed ? 540 : 170, now + 0.065);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  /** Soft harmonic intake chime for keratin or sulfur entering chamber */
  playPacketIntake(kind: PacketKind): void {
    const audio = this.getCtxAndBus();
    if (!audio) return;
    const { ctx, bus } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'keratin' ? 'sine' : 'triangle';
    const baseFreq = kind === 'keratin' ? 440 : 587.33;
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.18, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  /** Subtle pneumatic whoosh when venting excess protein */
  playPacketVent(): void {
    const audio = this.getCtxAndBus();
    if (!audio) return;
    const { ctx, bus } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.09);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.07, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  /**
   * Deep Thrum + Matrix Snap:
   * Warm bass resonance filling the workshop when sulfur cross-link bonds lock in,
   * paired with a crisp geometric crystalline snap!
   */
  playBondLock(tier: BondTier): void {
    const audio = this.getCtxAndBus();
    if (!audio) return;
    const { ctx, bus } = audio;
    const now = ctx.currentTime;

    // 1. Deep Thrum (warm sub-bass + octave harmonic resonance)
    const rootFreq = tier === 1 ? 65.41 : tier === 2 ? 73.42 : 82.41; // C2 / D2 / E2
    const subOsc = ctx.createOscillator();
    const harmOsc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const thrumGain = ctx.createGain();

    subOsc.type = 'sine';
    subOsc.frequency.setValueAtTime(rootFreq, now);
    subOsc.frequency.exponentialRampToValueAtTime(rootFreq * 0.96, now + 0.52);

    harmOsc.type = 'triangle';
    harmOsc.frequency.setValueAtTime(rootFreq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340 + tier * 90, now);
    filter.Q.setValueAtTime(2.4, now);

    thrumGain.gain.setValueAtTime(0.001, now);
    thrumGain.gain.linearRampToValueAtTime(0.28 + tier * 0.04, now + 0.045);
    thrumGain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);

    subOsc.connect(filter);
    harmOsc.connect(filter);
    filter.connect(thrumGain);
    thrumGain.connect(bus);

    subOsc.start(now);
    harmOsc.start(now);
    subOsc.stop(now + 0.6);
    harmOsc.stop(now + 0.6);

    // 2. Matrix Snap (crisp crystalline pop)
    const snapOsc = ctx.createOscillator();
    const snapGain = ctx.createGain();
    snapOsc.type = 'sine';
    const snapFreq = 880 + tier * 220;
    snapOsc.frequency.setValueAtTime(snapFreq, now);
    snapOsc.frequency.exponentialRampToValueAtTime(snapFreq * 1.45, now + 0.055);

    snapGain.gain.setValueAtTime(0.001, now);
    snapGain.gain.linearRampToValueAtTime(0.14, now + 0.005);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    snapOsc.connect(snapGain);
    snapGain.connect(bus);
    snapOsc.start(now);
    snapOsc.stop(now + 0.1);
  }

  /** Tuning click for cross-section die or bond strength selector */
  playTuneClick(pitchStep: number): void {
    const audio = this.getCtxAndBus();
    if (!audio) return;
    const { ctx, bus } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const freq = 360 + pitchStep * 95;
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.08, now + 0.05);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.07);
  }

  /** Pressure spike warning chirp */
  playPressureWarn(): void {
    const audio = this.getCtxAndBus();
    if (!audio) return;
    const { ctx, bus } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);

    osc.frequency.setValueAtTime(190, now);
    osc.frequency.linearRampToValueAtTime(150, now + 0.14);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.13, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  /** Pressure blowout heavy clog thud + alarm */
  playBlowout(): void {
    const audio = this.getCtxAndBus();
    if (!audio) return;
    const { ctx, bus } = audio;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.38);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.28, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.44);
  }

  /** Pneumatic vent flush hiss */
  playFlush(): void {
    const audio = this.getCtxAndBus();
    if (!audio) return;
    const { ctx, bus } = audio;
    const now = ctx.currentTime;

    const bufferSize = Math.floor(ctx.sampleRate * 0.25);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(600, now + 0.22);
    filter.Q.setValueAtTime(1.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    noise.start(now);
  }

  /** Warm phase transition sweep */
  playPhaseChange(phase: FolliclePhase): void {
    const audio = this.getCtxAndBus();
    if (!audio) return;
    const { ctx, bus } = audio;
    const now = ctx.currentTime;

    const freqs =
      phase === 'growth'
        ? [261.63, 329.63]
        : phase === 'transition'
          ? [329.63, 440]
          : [329.63, 246.94];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.06;
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.12, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.22);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(t0);
      osc.stop(t0 + 0.24);
    });
  }

  /** Satisfying triadic chime + deep thrum on order completion */
  playOrderComplete(): void {
    const audio = this.getCtxAndBus();
    if (!audio) return;
    const { ctx, bus } = audio;
    const now = ctx.currentTime;

    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.16, t0 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.32);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(t0);
      osc.stop(t0 + 0.34);
    });

    this.playBondLock(3);
  }

  /** Low descending chord on permanent follicle dormancy */
  playDormancy(): void {
    const audio = this.getCtxAndBus();
    if (!audio) return;
    const { ctx, bus } = audio;
    const now = ctx.currentTime;

    const notes = [220, 185, 130.81];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + i * 0.14;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.linearRampToValueAtTime(0.18, t0 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.55);
      osc.connect(gain);
      gain.connect(bus);
      osc.start(t0);
      osc.stop(t0 + 0.58);
    });
  }

  dispose(): void {
    this.manager.dispose();
  }
}
