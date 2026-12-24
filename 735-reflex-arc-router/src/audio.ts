import { createAudio } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_neural.mp3',
  place: 'assets/audio/sfx_place.wav',
  rotate: 'assets/audio/sfx_rotate.wav',
  erase: 'assets/audio/sfx_erase.wav',
  pulse: 'assets/audio/sfx_pulse.wav',
  reflex: 'assets/audio/sfx_reflex.wav',
  cortex: 'assets/audio/sfx_cortex.wav',
  bottleneck: 'assets/audio/sfx_bottleneck.wav',
  damage: 'assets/audio/sfx_damage.wav',
  victory: 'assets/audio/sfx_victory.wav',
  ui: 'assets/audio/sfx_ui.wav',
};

export class GameAudio {
  private manager = createAudio({
    bgmVolume: 0.34,
    sfxVolume: 0.72,
    muteStorageKey: 'reflex_arc_router_muted',
    defaultSfxMinGapMs: 45,
  });

  private loaded = false;
  private bgmStarted = false;

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load(TRACKS);
    } catch {
      // Audio decode may fail on restricted environments; stay resilient
    }
  }

  unlockAndStartBgm(): void {
    try {
      this.manager.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
      }
    } catch {
      // Ignore autoplay errors prior to gesture
    }
  }

  play(key: keyof typeof TRACKS, opts?: { volume?: number; rate?: number; jitter?: number; minGapMs?: number }): void {
    try {
      this.manager.playSfx(key, opts);
    } catch {
      // Ignore audio errors
    }
  }

  toggleMute(): boolean {
    try {
      return this.manager.toggleMute();
    } catch {
      return false;
    }
  }

  isMuted(): boolean {
    try {
      return this.manager.isMuted();
    } catch {
      return false;
    }
  }
}

export const gameAudio = new GameAudio();
