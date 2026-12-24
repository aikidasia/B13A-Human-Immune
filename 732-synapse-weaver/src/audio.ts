import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

const PENTATONIC_HZ = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];

export class SoundEngine {
  private audio: AudioManager;
  private bgmLoaded = false;
  private bgmStarted = false;
  private harmonicIndex = 0;

  constructor(initialMuted = false) {
    this.audio = createAudio({
      bgmVolume: 0.42,
      sfxVolume: 0.65,
      muted: initialMuted,
      muteStorageKey: 'synapse_weaver_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async initAndUnlock(): Promise<void> {
    this.audio.unlock();
    if (!this.bgmLoaded) {
      this.bgmLoaded = true;
      try {
        await this.audio.load({ bgm: 'assets/audio/ambient_bgm.mp3' });
      } catch {
        // Fallback silently if audio decode fails in headless environments
      }
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.42, fadeMs: 900 });
    }
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    if (!muted) {
      this.playClick();
    }
    return muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.22,
    freqEnd?: number,
    delay = 0,
  ): void {
    const ctx = this.audio.context;
    const out = this.audio.sfxGain;
    if (!ctx || !out || this.audio.isMuted()) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(out);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick(): void {
    this.playTone(520, 0.06, 'triangle', 0.14, 680);
  }

  playRotate(): void {
    this.playTone(420, 0.075, 'sine', 0.16, 560);
    this.playTone(840, 0.05, 'triangle', 0.06, 980, 0.015);
  }

  playWeave(isEchoRestore = false): void {
    if (isEchoRestore) {
      this.playTone(392, 0.16, 'sine', 0.2, 587.33);
      this.playTone(587.33, 0.22, 'triangle', 0.14, 783.99, 0.05);
    } else {
      this.playTone(329.63, 0.12, 'sine', 0.18, 493.88);
      this.playTone(659.25, 0.09, 'triangle', 0.08, 783.99, 0.03);
    }
  }

  playPrune(): void {
    this.playTone(360, 0.1, 'triangle', 0.14, 210);
  }

  playPulseFire(): void {
    this.playTone(293.66, 0.22, 'sine', 0.22, 587.33);
    this.playTone(440.0, 0.28, 'triangle', 0.14, 880.0, 0.04);
  }

  playSparkCollect(): void {
    const f1 = PENTATONIC_HZ[this.harmonicIndex % PENTATONIC_HZ.length];
    const f2 = PENTATONIC_HZ[(this.harmonicIndex + 2) % PENTATONIC_HZ.length];
    this.harmonicIndex = (this.harmonicIndex + 1) % PENTATONIC_HZ.length;
    this.playTone(f1 * 1.5, 0.16, 'sine', 0.2, f2 * 1.5);
    this.playTone(f2 * 2, 0.2, 'triangle', 0.1, f2 * 2.2, 0.04);
  }

  playAnchorHit(spacedBonus: boolean): void {
    if (spacedBonus) {
      this.playTone(523.25, 0.24, 'sine', 0.24);
      this.playTone(659.25, 0.28, 'sine', 0.2, undefined, 0.06);
      this.playTone(783.99, 0.34, 'triangle', 0.18, undefined, 0.12);
    } else {
      this.playTone(440, 0.2, 'sine', 0.2);
      this.playTone(554.37, 0.24, 'triangle', 0.14, undefined, 0.05);
    }
  }

  playAnchorConsolidated(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.42, i % 2 === 0 ? 'sine' : 'triangle', 0.2, undefined, i * 0.075);
    });
  }

  playDreamEchoBreak(): void {
    this.playTone(349.23, 0.35, 'sine', 0.16, 174.61);
    this.playTone(261.63, 0.4, 'triangle', 0.1, 130.81, 0.05);
  }

  playLevelComplete(): void {
    const chord = [392.0, 493.88, 587.33, 783.99, 987.77];
    chord.forEach((n, i) => {
      this.playTone(n, 0.55, 'sine', 0.18, undefined, i * 0.08);
    });
  }

  playGameOver(): void {
    this.playTone(261.63, 0.45, 'sine', 0.2, 196.0);
    this.playTone(196.0, 0.65, 'triangle', 0.18, 130.81, 0.22);
  }

  playError(): void {
    this.playTone(180, 0.12, 'sawtooth', 0.09, 140);
  }

  dispose(): void {
    this.audio.dispose();
  }
}
