import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export class SoundController {
  private audio: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.38,
      sfxVolume: 0.7,
      muteStorageKey: 'fever_cycle_oversight_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    try {
      const res = await this.audio.load({
        bgm: 'assets/audio/bgm_tropical_pulse.mp3',
      });
      this.bgmLoaded = res.loaded.includes('bgm');
    } catch {
      this.bgmLoaded = false;
    }
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (this.bgmLoaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
    }
  }

  toggleMute(): boolean {
    this.audio.unlock();
    return this.audio.toggleMute();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.22,
    delay = 0
  ): void {
    if (this.audio.isMuted()) return;
    const ctx = this.audio.context;
    const sfxGain = this.audio.sfxGain;
    if (!ctx || !sfxGain) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick(): void {
    this.tone(520, 620, 0.055, 'sine', 0.14);
  }

  playDeploy(): void {
    this.tone(360, 660, 0.14, 'triangle', 0.2);
    this.tone(540, 810, 0.12, 'sine', 0.12, 0.05);
  }

  playApprove(): void {
    this.tone(440, 554, 0.1, 'triangle', 0.18);
    this.tone(554, 659, 0.14, 'triangle', 0.18, 0.08);
  }

  playAuditCatch(): void {
    this.tone(587, 880, 0.1, 'sine', 0.2);
    this.tone(880, 1174, 0.18, 'triangle', 0.2, 0.09);
  }

  playAuditClean(): void {
    this.tone(494, 659, 0.11, 'sine', 0.16);
    this.tone(659, 784, 0.12, 'sine', 0.14, 0.08);
  }

  playOverride(): void {
    this.tone(330, 440, 0.09, 'sawtooth', 0.12);
    this.tone(440, 659, 0.16, 'triangle', 0.22, 0.06);
    this.tone(659, 880, 0.2, 'sine', 0.18, 0.14);
  }

  playFeverSpike(): void {
    this.tone(180, 92, 0.28, 'sawtooth', 0.22);
    this.tone(240, 140, 0.22, 'triangle', 0.16, 0.08);
  }

  playDenialAlert(): void {
    this.tone(290, 210, 0.18, 'sawtooth', 0.18);
    this.tone(210, 150, 0.24, 'sawtooth', 0.18, 0.14);
  }

  playLogjam(): void {
    this.tone(220, 185, 0.14, 'square', 0.12);
    this.tone(185, 145, 0.16, 'square', 0.12, 0.13);
  }

  playClearLogjam(): void {
    this.tone(392, 587, 0.12, 'triangle', 0.18);
    this.tone(587, 784, 0.15, 'sine', 0.18, 0.07);
  }

  playStabilized(): void {
    this.tone(523, 523, 0.12, 'triangle', 0.2);
    this.tone(659, 659, 0.14, 'triangle', 0.2, 0.1);
    this.tone(784, 1046, 0.26, 'sine', 0.22, 0.2);
  }

  playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, n, 0.26, 'triangle', 0.22, idx * 0.11);
    });
  }

  playDefeat(): void {
    const notes = [349.23, 311.13, 261.63, 196.0];
    notes.forEach((n, idx) => {
      this.tone(n, n * 0.96, 0.28, 'sawtooth', 0.14, idx * 0.14);
    });
  }
}
