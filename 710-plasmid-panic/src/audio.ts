import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import type { AntibioticId, EnvState } from './types';

export class SoundController {
  private audio: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;
  private lastPlasmidMs = 0;
  private lastLyseMs = 0;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.65,
      muteStorageKey: 'plasmid_panic_muted',
    });
  }

  public async preload(): Promise<void> {
    try {
      const res = await this.audio.load({ bgm: 'assets/audio/bgm_lab.mp3' });
      this.bgmLoaded = res.loaded.includes('bgm');
    } catch {
      this.bgmLoaded = false;
    }
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted && this.bgmLoaded) {
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
      this.bgmStarted = true;
    }
  }

  public toggleMute(): boolean {
    this.audio.toggleMute();
    return this.audio.isMuted();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }

  private withSfx(fn: (ctx: AudioContext, dest: GainNode, now: number) => void): void {
    if (this.audio.isMuted()) return;
    const ctx = this.audio.context;
    const dest = this.audio.sfxGain;
    if (!ctx || !dest || ctx.state !== 'running') return;
    fn(ctx, dest, ctx.currentTime);
  }

  public playUiClick(): void {
    this.withSfx((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.055);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.connect(gain).connect(dest);
      osc.start(now);
      osc.stop(now + 0.065);
    });
  }

  public playAntibioticStart(id: AntibioticId): void {
    const baseFreq = id === 'amber' ? 440 : id === 'magenta' ? 523.25 : 622.25;
    this.withSfx((ctx, dest, now) => {
      // Soft filtered hiss
      const bufferSize = Math.floor(ctx.sampleRate * 0.22);
      const buf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2200, now);
      filter.frequency.exponentialRampToValueAtTime(900, now + 0.22);
      filter.Q.value = 1.6;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.18, now);
      nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      noise.connect(filter).connect(nGain).connect(dest);
      noise.start(now);

      // Tonal confirmation
      const osc = ctx.createOscillator();
      const oGain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.14);
      oGain.gain.setValueAtTime(0.14, now);
      oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.connect(oGain).connect(dest);
      osc.start(now);
      osc.stop(now + 0.19);
    });
  }

  public playAntibioticComplete(): void {
    this.withSfx((ctx, dest, now) => {
      const notes = [523.25, 659.25, 783.99];
      notes.forEach((freq, i) => {
        const t = now + i * 0.065;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, t);
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
        osc.connect(gain).connect(dest);
        osc.start(t);
        osc.stop(t + 0.25);
      });
    });
  }

  public playEvolutionTrap(): void {
    this.withSfx((ctx, dest, now) => {
      for (let i = 0; i < 2; i++) {
        const t = now + i * 0.14;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(340 - i * 60, t);
        osc.frequency.exponentialRampToValueAtTime(160, t + 0.13);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 950;
        gain.gain.setValueAtTime(0.18, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
        osc.connect(filter).connect(gain).connect(dest);
        osc.start(t);
        osc.stop(t + 0.15);
      }
    });
  }

  public playPlasmidPing(id: AntibioticId): void {
    const nowMs = performance.now();
    if (nowMs - this.lastPlasmidMs < 130) return;
    this.lastPlasmidMs = nowMs;

    const base = id === 'amber' ? 680 : id === 'magenta' ? 840 : 980;
    this.withSfx((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base, now);
      osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.09);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(gain).connect(dest);
      osc.start(now);
      osc.stop(now + 0.12);
    });
  }

  public playPhageDeploy(): void {
    this.withSfx((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(1560, now + 0.14);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.connect(gain).connect(dest);
      osc.start(now);
      osc.stop(now + 0.17);
    });
  }

  public playPhageLyse(): void {
    const nowMs = performance.now();
    if (nowMs - this.lastLyseMs < 85) return;
    this.lastLyseMs = nowMs;

    this.withSfx((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(180, now + 0.075);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.connect(gain).connect(dest);
      osc.start(now);
      osc.stop(now + 0.085);
    });
  }

  public playBufferActivate(): void {
    this.withSfx((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(280, now);
      osc.frequency.exponentialRampToValueAtTime(540, now + 0.16);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      osc.connect(gain).connect(dest);
      osc.start(now);
      osc.stop(now + 0.21);
    });
  }

  public playBufferShockwave(): void {
    this.withSfx((ctx, dest, now) => {
      // Deep sub-bass thump
      const sub = ctx.createOscillator();
      const sGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(140, now);
      sub.frequency.exponentialRampToValueAtTime(38, now + 0.32);
      sGain.gain.setValueAtTime(0.32, now);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      sub.connect(sGain).connect(dest);
      sub.start(now);
      sub.stop(now + 0.35);

      // Crystalline shield chime
      const chime = ctx.createOscillator();
      const cGain = ctx.createGain();
      chime.type = 'triangle';
      chime.frequency.setValueAtTime(880, now);
      chime.frequency.exponentialRampToValueAtTime(1320, now + 0.24);
      cGain.gain.setValueAtTime(0.14, now);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      chime.connect(cGain).connect(dest);
      chime.start(now);
      chime.stop(now + 0.28);
    });
  }

  public playEmergencyFlush(): void {
    this.withSfx((ctx, dest, now) => {
      const bufferSize = Math.floor(ctx.sampleRate * 0.45);
      const buf = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.sin((i / bufferSize) * Math.PI);
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(500, now);
      filter.frequency.exponentialRampToValueAtTime(2400, now + 0.22);
      filter.frequency.exponentialRampToValueAtTime(420, now + 0.45);
      filter.Q.value = 1.2;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      noise.connect(filter).connect(gain).connect(dest);
      noise.start(now);
    });
  }

  public playFlareAlert(): void {
    this.withSfx((ctx, dest, now) => {
      [0, 0.14].forEach((offset) => {
        const t = now + offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(740, t);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 1400;
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
        osc.connect(filter).connect(gain).connect(dest);
        osc.start(t);
        osc.stop(t + 0.11);
      });
    });
  }

  public playEnvShift(env: EnvState): void {
    if (env === 'normal') return;
    this.withSfx((ctx, dest, now) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      if (env === 'nutrient_surge') {
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(560, now + 0.28);
      } else {
        osc.frequency.setValueAtTime(640, now);
        osc.frequency.exponentialRampToValueAtTime(360, now + 0.28);
      }
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.connect(gain).connect(dest);
      osc.start(now);
      osc.stop(now + 0.31);
    });
  }

  public playRoundClear(): void {
    this.withSfx((ctx, dest, now) => {
      const notes = [440, 554.37, 659.25, 880];
      notes.forEach((f, idx) => {
        const t = now + idx * 0.08;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        gain.gain.setValueAtTime(0.16, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
        osc.connect(gain).connect(dest);
        osc.start(t);
        osc.stop(t + 0.32);
      });
    });
  }

  public playGameOver(): void {
    this.withSfx((ctx, dest, now) => {
      const notes = [330, 293.66, 246.94, 196];
      notes.forEach((f, idx) => {
        const t = now + idx * 0.14;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(f, t);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 720;
        gain.gain.setValueAtTime(0.14, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
        osc.connect(filter).connect(gain).connect(dest);
        osc.start(t);
        osc.stop(t + 0.26);
      });
    });
  }
}
