import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'beam'
  | 'lockdown'
  | 'alarm'
  | 'jam'
  | 'purge'
  | 'lysis'
  | 'secured'
  | 'click';

export class GameAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.75,
      muteStorageKey: 'interferon_lockdown_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.mgr.load({
        bgm: 'assets/audio/bgm_factory.mp3',
        beam: 'assets/audio/sfx_beam.wav',
        lockdown: 'assets/audio/sfx_lockdown.wav',
        alarm: 'assets/audio/sfx_alarm.wav',
        jam: 'assets/audio/sfx_jam.wav',
        purge: 'assets/audio/sfx_purge.wav',
        lysis: 'assets/audio/sfx_lysis.wav',
        secured: 'assets/audio/sfx_secured.wav',
        click: 'assets/audio/sfx_click.wav',
      });
    } catch {
      // Non-fatal if browser blocks audio decode before gesture
    }
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 450 });
    }
  }

  public play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.mgr.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    const next = this.mgr.toggleMute();
    return next;
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }

  public dispose(): void {
    this.mgr.dispose();
  }
}
