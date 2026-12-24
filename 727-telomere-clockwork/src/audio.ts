import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxName =
  | 'repair'
  | 'autophagy'
  | 'senolytic'
  | 'burst'
  | 'rogueAlert'
  | 'probeZap'
  | 'decade'
  | 'click';

export class AudioSystem {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'telomere_clockwork_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load({
        bgm: 'assets/audio/bgm_clockwork.mp3',
        repair: 'assets/audio/sfx_repair.wav',
        autophagy: 'assets/audio/sfx_autophagy.wav',
        senolytic: 'assets/audio/sfx_senolytic.wav',
        burst: 'assets/audio/sfx_burst.wav',
        rogueAlert: 'assets/audio/sfx_rogue_alert.wav',
        probeZap: 'assets/audio/sfx_probe_zap.wav',
        decade: 'assets/audio/sfx_decade.wav',
        click: 'assets/audio/sfx_click.wav',
      });
    } catch {
      // Audio decode may fail in headless environments without audio device; stay silent safely.
    }
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public play(name: SfxName, opts?: { volume?: number; jitter?: number }): void {
    this.manager.playSfx(name, {
      volume: opts?.volume ?? 0.85,
      jitter: opts?.jitter ?? 0.06,
    });
  }

  public toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }

  public dispose(): void {
    this.manager.dispose();
  }
}
