import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_bio_pulse.mp3',
  engulf: 'assets/audio/sfx_engulf.wav',
  flare: 'assets/audio/sfx_flare.wav',
  divide: 'assets/audio/sfx_divide.wav',
  fever: 'assets/audio/sfx_fever.wav',
  heal: 'assets/audio/sfx_heal.wav',
  drain: 'assets/audio/sfx_drain.wav',
  wave_clear: 'assets/audio/sfx_wave_clear.wav',
  click: 'assets/audio/sfx_click.wav',
};

export class SoundController {
  private readonly audio: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'macrophage_patrol_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public unlockAndLoad(): void {
    this.audio.unlock();
    if (!this.loadingPromise) {
      this.loadingPromise = this.audio.load(TRACKS).then(() => {
        this.loaded = true;
        if (!this.bgmStarted) {
          this.startBgm();
        }
      });
    } else if (this.loaded && !this.bgmStarted) {
      this.startBgm();
    }
  }

  public startBgm(): void {
    if (!this.loaded) return;
    this.bgmStarted = true;
    this.audio.playBgm('bgm', { loop: true, volume: 0.38, fadeMs: 600 });
  }

  public playEngulf(combo = 1): void {
    const rate = Math.min(1.38, 0.96 + (combo - 1) * 0.05);
    this.audio.playSfx('engulf', { volume: 0.72, rate, jitter: 0.05, minGapMs: 45 });
  }

  public playFlare(): void {
    this.audio.playSfx('flare', { volume: 0.85, rate: 1.0, minGapMs: 250 });
  }

  public playDivide(): void {
    this.audio.playSfx('divide', { volume: 0.45, rate: 1.0, jitter: 0.1, minGapMs: 140 });
  }

  public playFever(): void {
    this.audio.playSfx('fever', { volume: 0.78, rate: 1.0, minGapMs: 600 });
  }

  public playHeal(): void {
    this.audio.playSfx('heal', { volume: 0.72, rate: 1.0, jitter: 0.06, minGapMs: 90 });
  }

  public playDrain(): void {
    this.audio.playSfx('drain', { volume: 0.38, rate: 1.0, jitter: 0.08, minGapMs: 360 });
  }

  public playWaveClear(): void {
    this.audio.playSfx('wave_clear', { volume: 0.82, rate: 1.0, minGapMs: 400 });
  }

  public playClick(): void {
    this.audio.playSfx('click', { volume: 0.55, rate: 1.0, minGapMs: 60 });
  }

  public toggleMute(): boolean {
    return this.audio.toggleMute();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}
