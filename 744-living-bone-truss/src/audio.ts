import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class BoneAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'living_bone_truss_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async initAndUnlock(): Promise<void> {
    await this.mgr.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.mgr.load({ bgm: 'assets/audio/bgm_biotech.mp3' });
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  toggleMute(): boolean {
    return this.mgr.toggleMute();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  private getBus(): { ctx: AudioContext; out: GainNode } | null {
    if (this.mgr.isMuted() || !this.mgr.context || !this.mgr.sfxGain) return null;
    if (this.mgr.context.state === 'suspended') {
      void this.mgr.context.resume();
    }
    return { ctx: this.mgr.context, out: this.mgr.sfxGain };
  }

  playBuild(aligned: boolean, level: number): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;

    // Crisp ivory mineral click
    const baseFreq = aligned ? 520 + level * 90 : 390 + level * 60;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 0.85, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.05);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.2);

    // Extra harmonic fifth shimmer when aligned with a glowing force vector
    if (aligned) {
      const shimmer = ctx.createOscillator();
      const sGain = ctx.createGain();
      shimmer.type = 'sine';
      shimmer.frequency.setValueAtTime(baseFreq * 1.5, now + 0.03);
      shimmer.frequency.exponentialRampToValueAtTime(baseFreq * 2.0, now + 0.22);
      sGain.gain.setValueAtTime(0.001, now + 0.03);
      sGain.gain.linearRampToValueAtTime(0.14, now + 0.06);
      sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      shimmer.connect(sGain);
      sGain.connect(out);
      shimmer.start(now + 0.03);
      shimmer.stop(now + 0.3);
    }
  }

  playDissolve(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;

    // Enzymatic fizz (short filtered noise burst)
    const bufferSize = Math.floor(ctx.sampleRate * 0.16);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1900, now);
    filter.frequency.exponentialRampToValueAtTime(620, now + 0.15);
    filter.Q.value = 2.2;

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.22, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    noise.connect(filter);
    filter.connect(nGain);
    nGain.connect(out);
    noise.start(now);

    // Calcium reclaim chime
    const chime = ctx.createOscillator();
    const cGain = ctx.createGain();
    chime.type = 'sine';
    chime.frequency.setValueAtTime(660, now + 0.04);
    chime.frequency.exponentialRampToValueAtTime(495, now + 0.18);
    cGain.gain.setValueAtTime(0.001, now + 0.04);
    cGain.gain.linearRampToValueAtTime(0.12, now + 0.06);
    cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    chime.connect(cGain);
    cGain.connect(out);
    chime.start(now + 0.04);
    chime.stop(now + 0.21);
  }

  playWorkout(kind: 'primary' | 'secondary' | 'vitd'): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;

    // Deep biomechanical pulse
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === 'vitd' ? 'sine' : 'triangle';

    if (kind === 'primary') {
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.22);
    } else if (kind === 'secondary') {
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.3);
    } else {
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.32);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.26, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.36);
  }

  playIntercept(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;

    const notes = [587.33, 880, 1174.66];
    notes.forEach((freq, idx) => {
      const t = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.22);
    });
  }

  playWarning(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;

    [0, 0.14].forEach((offset) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(420, t);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1100;
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  }

  playCycleComplete(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;

    const chord = [293.66, 440, 587.33, 739.99];
    chord.forEach((freq, i) => {
      const t = now + i * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  playError(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + 0.12);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playClick(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(720, now);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + 0.055);
  }
}
