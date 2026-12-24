import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';
import { DriveType } from '../types';

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.65,
      muteStorageKey: 'gene_drive_ripple_muted',
      defaultSfxMinGapMs: 65,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    await this.audio.load({
      bgm: 'assets/audio/bgm_bio_network.mp3',
      select: 'assets/audio/sfx_select.wav',
      deploy_crispr: 'assets/audio/sfx_deploy_crispr.wav',
      deploy_daisy: 'assets/audio/sfx_deploy_daisy.wav',
      wave: 'assets/audio/sfx_wave.wav',
      quarantine_on: 'assets/audio/sfx_quarantine_on.wav',
      quarantine_off: 'assets/audio/sfx_quarantine_off.wav',
      resistance_alert: 'assets/audio/sfx_resistance_alert.wav',
      victory: 'assets/audio/sfx_victory.wav',
      defeat: 'assets/audio/sfx_defeat.wav',
    });
    this.loaded = true;
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, fadeMs: 900 });
    }
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }

  toggleMute(): boolean {
    this.audio.unlock();
    return this.audio.toggleMute();
  }

  playSelect(): void {
    this.audio.playSfx('select', { volume: 0.45, jitter: 0.06 });
  }

  playDeploy(type: DriveType): void {
    this.audio.playSfx(type === 'crispr' ? 'deploy_crispr' : 'deploy_daisy', {
      volume: 0.72,
      jitter: 0.04,
    });
  }

  playWave(): void {
    this.audio.playSfx('wave', { volume: 0.24, jitter: 0.08, minGapMs: 360 });
  }

  playQuarantine(enabled: boolean): void {
    this.audio.playSfx(enabled ? 'quarantine_on' : 'quarantine_off', {
      volume: 0.65,
    });
  }

  playResistanceAlert(): void {
    this.audio.playSfx('resistance_alert', { volume: 0.78, minGapMs: 900 });
  }

  playVictory(): void {
    this.audio.playSfx('victory', { volume: 0.85 });
  }

  playDefeat(): void {
    this.audio.playSfx('defeat', { volume: 0.8 });
  }
}
