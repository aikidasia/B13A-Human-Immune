import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class LabAudio {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'placebo_lab_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_lab.mp3',
      click: 'assets/audio/sfx_click.wav',
      vial: 'assets/audio/sfx_vial.wav',
      chime: 'assets/audio/sfx_chime.wav',
      breakthrough: 'assets/audio/sfx_breakthrough.wav',
      alert: 'assets/audio/sfx_alert.wav',
      success: 'assets/audio/sfx_success.wav',
      error: 'assets/audio/sfx_error.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  toggleMute(): boolean {
    this.audio.unlock();
    const muted = this.audio.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 300 });
    }
    return muted;
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  playClick(): void {
    this.audio.playSfx('click', { volume: 0.55, jitter: 0.04 });
  }

  playVial(): void {
    this.audio.playSfx('vial', { volume: 0.75, jitter: 0.05 });
  }

  playChime(): void {
    this.audio.playSfx('chime', { volume: 0.8 });
  }

  playBreakthrough(): void {
    this.audio.playSfx('breakthrough', { volume: 0.82 });
  }

  playAlert(): void {
    this.audio.playSfx('alert', { volume: 0.75 });
  }

  playSuccess(): void {
    this.audio.playSfx('success', { volume: 0.85 });
  }

  playError(): void {
    this.audio.playSfx('error', { volume: 0.75 });
  }

  dispose(): void {
    this.audio.dispose();
  }
}
