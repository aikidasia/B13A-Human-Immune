import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'place'
  | 'ripple'
  | 'spike'
  | 'resist'
  | 'storm_warn'
  | 'harvest'
  | 'victory'
  | 'burnout';

export class AudioController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.65,
      muteStorageKey: 'receptor_reset_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.audio.load({
        bgm: 'assets/audio/ambient_bgm.mp3',
        place: 'assets/audio/place.wav',
        ripple: 'assets/audio/ripple.wav',
        spike: 'assets/audio/spike.wav',
        resist: 'assets/audio/resist.wav',
        storm_warn: 'assets/audio/storm_warn.wav',
        harvest: 'assets/audio/harvest.wav',
        victory: 'assets/audio/victory.wav',
        burnout: 'assets/audio/burnout.wav',
      });
    } catch {
      // Fail gracefully in headless/no-audio environments
    }
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public play(key: SfxKey, opts?: { volume?: number; jitter?: number }): void {
    this.audio.unlock();
    this.audio.playSfx(key, {
      volume: opts?.volume ?? 0.72,
      jitter: opts?.jitter ?? 0.05,
    });
  }

  public toggleMute(): boolean {
    const muted = this.audio.toggleMute();
    return muted;
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}
