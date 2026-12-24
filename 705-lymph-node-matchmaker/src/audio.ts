import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'click'
  | 'lock'
  | 'activate'
  | 'clonal'
  | 'error'
  | 'divert'
  | 'zap'
  | 'wave';

class GameAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.32,
      sfxVolume: 0.72,
      muteStorageKey: 'lymph_node_matchmaker_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/bgm_lymph_node.mp3',
      click: 'assets/audio/sfx_click.wav',
      lock: 'assets/audio/sfx_lock.wav',
      activate: 'assets/audio/sfx_activate.wav',
      clonal: 'assets/audio/sfx_clonal.wav',
      error: 'assets/audio/sfx_error.wav',
      divert: 'assets/audio/sfx_divert.wav',
      zap: 'assets/audio/sfx_zap.wav',
      wave: 'assets/audio/sfx_wave.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.32, fadeMs: 600 });
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.manager.playSfx(key, opts);
  }

  toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}

export const gameAudio = new GameAudio();
