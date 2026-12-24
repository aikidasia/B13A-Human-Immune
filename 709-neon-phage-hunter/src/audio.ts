import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'launch'
  | 'select'
  | 'lock'
  | 'inject'
  | 'burst'
  | 'bounce'
  | 'evolve'
  | 'antibiotic'
  | 'round_clear'
  | 'warning'
  | 'gameover';

class GameAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.65,
      muteStorageKey: 'neon_phage_hunter_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.mgr.load({
        bgm: 'assets/audio/bgm_micro_lab.mp3',
        launch: 'assets/audio/sfx_launch.wav',
        select: 'assets/audio/sfx_select.wav',
        lock: 'assets/audio/sfx_lock.wav',
        inject: 'assets/audio/sfx_inject.wav',
        burst: 'assets/audio/sfx_burst.wav',
        bounce: 'assets/audio/sfx_bounce.wav',
        evolve: 'assets/audio/sfx_evolve.wav',
        antibiotic: 'assets/audio/sfx_antibiotic.wav',
        round_clear: 'assets/audio/sfx_round_clear.wav',
        warning: 'assets/audio/sfx_warning.wav',
        gameover: 'assets/audio/sfx_gameover.wav',
      });
    } catch {
      // Non-fatal in headless environments without audio codecs
    }
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.mgr.playSfx(key, {
      volume: opts?.volume ?? 0.72,
      rate: opts?.rate ?? 1.0,
      jitter: opts?.jitter ?? 0.04,
    });
  }

  toggleMute(): boolean {
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }
}

export const gameAudio = new GameAudio();
