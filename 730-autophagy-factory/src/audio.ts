import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'bubble_pop'
  | 'acid_fizz'
  | 'shield'
  | 'pulse_zap'
  | 'healthy_pass'
  | 'error'
  | 'upgrade'
  | 'fasting'
  | 'clump_hit'
  | 'click';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_factory.mp3',
  bubble_pop: 'assets/audio/sfx_bubble_pop.wav',
  acid_fizz: 'assets/audio/sfx_acid_fizz.wav',
  shield: 'assets/audio/sfx_shield.wav',
  pulse_zap: 'assets/audio/sfx_pulse_zap.wav',
  healthy_pass: 'assets/audio/sfx_healthy_pass.wav',
  error: 'assets/audio/sfx_error.wav',
  upgrade: 'assets/audio/sfx_upgrade.wav',
  fasting: 'assets/audio/sfx_fasting.wav',
  clump_hit: 'assets/audio/sfx_clump_hit.wav',
  click: 'assets/audio/sfx_click.wav',
};

export class FactoryAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.38,
      sfxVolume: 0.72,
      muteStorageKey: 'autophagy_factory_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.mgr.load(TRACKS);
    } catch {
      // Non-fatal in headless environments without audio device
    }
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 450 });
    }
  }

  public play(key: SfxKey, opts?: { volume?: number; jitter?: number }): void {
    this.mgr.unlock();
    this.mgr.playSfx(key, {
      volume: opts?.volume ?? 0.85,
      jitter: opts?.jitter ?? 0.06,
    });
  }

  public toggleMute(): boolean {
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
