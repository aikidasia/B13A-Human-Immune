import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class LabAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.38,
      sfxVolume: 0.75,
      muteStorageKey: 'checkpoint_unmasked_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load({
        bgm: 'assets/audio/bgm_lab.mp3',
        click: 'assets/audio/sfx_click.wav',
        alert: 'assets/audio/sfx_alert.wav',
        purge: 'assets/audio/sfx_purge.wav',
        mask: 'assets/audio/sfx_mask.wav',
        scramble: 'assets/audio/sfx_scramble.wav',
        victory: 'assets/audio/sfx_victory.wav',
        defeat: 'assets/audio/sfx_defeat.wav',
        ui: 'assets/audio/sfx_ui.wav',
      });
    } catch {
      // Non-fatal if audio decoding is blocked before gesture
    }
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
    }
  }

  playClick(pitch = 1.0): void {
    this.manager.playSfx('click', { volume: 0.85, rate: pitch, jitter: 0.04, minGapMs: 30 });
  }

  playAlert(): void {
    this.manager.playSfx('alert', { volume: 0.65, minGapMs: 250 });
  }

  playPurge(): void {
    this.manager.playSfx('purge', { volume: 0.78, jitter: 0.08, minGapMs: 45 });
  }

  playMask(): void {
    this.manager.playSfx('mask', { volume: 0.5, jitter: 0.06, minGapMs: 120 });
  }

  playScramble(): void {
    this.manager.playSfx('scramble', { volume: 0.75, minGapMs: 400 });
  }

  playVictory(): void {
    this.manager.playSfx('victory', { volume: 0.85, minGapMs: 200 });
  }

  playDefeat(): void {
    this.manager.playSfx('defeat', { volume: 0.85, minGapMs: 200 });
  }

  playUi(): void {
    this.manager.playSfx('ui', { volume: 0.6, minGapMs: 40 });
  }

  toggleMute(): boolean {
    this.manager.unlock();
    this.manager.toggleMute();
    return this.manager.isMuted();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}
