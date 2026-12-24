import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm_reef: 'assets/audio/bgm_reef.mp3',
  fiber_drop: 'assets/audio/sfx_fiber_drop.wav',
  microbe_bounce: 'assets/audio/sfx_microbe_bounce.wav',
  mucus_surge: 'assets/audio/sfx_mucus_surge.wav',
  pathogen_alert: 'assets/audio/sfx_pathogen_alert.wav',
  hub_build: 'assets/audio/sfx_hub_build.wav',
  zap_pop: 'assets/audio/sfx_zap_pop.wav',
  ui_click: 'assets/audio/sfx_ui_click.wav',
  sugar_crash: 'assets/audio/sfx_sugar_crash.wav',
};

class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.62,
      muteStorageKey: 'microbe_metropolis_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.loadingPromise) {
      this.loadingPromise = this.audio.load(TRACKS).then(() => {
        this.loaded = true;
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.audio.playBgm('bgm_reef', { loop: true, fadeMs: 600 });
        }
      }).catch(() => {
        // Ignore audio load failures in headless/offline environments
      });
    } else if (this.loaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm_reef', { loop: true, fadeMs: 400 });
    }
  }

  public playSfx(
    key: 'fiber_drop' | 'microbe_bounce' | 'mucus_surge' | 'pathogen_alert' | 'hub_build' | 'zap_pop' | 'ui_click' | 'sugar_crash',
    opts?: { volume?: number; jitter?: number }
  ): void {
    if (!this.loaded) return;
    this.audio.playSfx(key, {
      volume: opts?.volume ?? 0.85,
      jitter: opts?.jitter ?? 0.08,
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

export const sound = new SoundController();
