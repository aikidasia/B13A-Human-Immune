import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export class ConsoleAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.62,
      muteStorageKey: 'cytokine_fulcrum_muted',
      defaultSfxMinGapMs: 90,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/bgm_console.mp3',
      treg: 'assets/audio/sfx_treg.wav',
      boost: 'assets/audio/sfx_boost.wav',
      flush: 'assets/audio/sfx_flush.wav',
      o2_alert: 'assets/audio/sfx_o2_alert.wav',
      wave_clear: 'assets/audio/sfx_wave_clear.wav',
      homeostasis: 'assets/audio/sfx_homeostasis.wav',
      game_over: 'assets/audio/sfx_game_over.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
    }
  }

  playTreg(): void {
    this.manager.playSfx('treg', { volume: 0.55, jitter: 0.08, minGapMs: 180 });
  }

  playBoost(): void {
    this.manager.playSfx('boost', { volume: 0.48, jitter: 0.08, minGapMs: 180 });
  }

  playFlush(): void {
    this.manager.playSfx('flush', { volume: 0.85, jitter: 0.04, minGapMs: 400 });
  }

  playO2Alert(critical: boolean): void {
    this.manager.playSfx('o2_alert', {
      volume: critical ? 0.65 : 0.4,
      rate: critical ? 1.18 : 0.96,
      minGapMs: critical ? 950 : 1800,
    });
  }

  playWaveClear(): void {
    this.manager.playSfx('wave_clear', { volume: 0.72, minGapMs: 500 });
  }

  playHomeostasisChime(): void {
    this.manager.playSfx('homeostasis', { volume: 0.52, jitter: 0.05, minGapMs: 800 });
  }

  playGameOver(): void {
    this.manager.playSfx('game_over', { volume: 0.75, minGapMs: 500 });
  }

  toggleMute(): boolean {
    this.manager.unlock();
    return this.manager.toggleMute();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  dispose(): void {
    this.manager.dispose();
  }
}
