import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'click'
  | 'deploy_ig'
  | 'vaccine'
  | 'precision'
  | 'suppress'
  | 'glial'
  | 'debris'
  | 'alert'
  | 'win'
  | 'lose';

export class AudioController {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.38,
      sfxVolume: 0.72,
      muteStorageKey: 'axon_intercept_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/bgm_neural.mp3',
      click: 'assets/audio/sfx_click.wav',
      deploy_ig: 'assets/audio/sfx_deploy_ig.wav',
      vaccine: 'assets/audio/sfx_vaccine.wav',
      precision: 'assets/audio/sfx_precision.wav',
      suppress: 'assets/audio/sfx_suppress.wav',
      glial: 'assets/audio/sfx_glial.wav',
      debris: 'assets/audio/sfx_debris.wav',
      alert: 'assets/audio/sfx_alert.wav',
      win: 'assets/audio/sfx_win.wav',
      lose: 'assets/audio/sfx_lose.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 650 });
    }
  }

  play(key: SfxKey, rate = 1): void {
    this.manager.playSfx(key, { rate, jitter: 0.04 });
  }

  toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}
