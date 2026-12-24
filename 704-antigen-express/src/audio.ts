import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'pickup'
  | 'dash'
  | 'surge'
  | 'decoy_hit'
  | 'delivery'
  | 'mismatch'
  | 'reset'
  | 'upgrade'
  | 'click'
  | 'clear';

const AUDIO_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_lymph_rush.mp3',
  pickup: 'assets/audio/sfx_pickup.wav',
  dash: 'assets/audio/sfx_dash.wav',
  surge: 'assets/audio/sfx_surge.wav',
  decoy_hit: 'assets/audio/sfx_decoy_hit.wav',
  delivery: 'assets/audio/sfx_delivery.wav',
  mismatch: 'assets/audio/sfx_mismatch.wav',
  reset: 'assets/audio/sfx_reset.wav',
  upgrade: 'assets/audio/sfx_upgrade.wav',
  click: 'assets/audio/sfx_click.wav',
  clear: 'assets/audio/sfx_clear.wav',
};

export class GameAudio {
  private mgr: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.65,
      muteStorageKey: 'antigen_express_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.loadingPromise) {
      this.loadingPromise = this.mgr.load(AUDIO_TRACKS).then(() => {
        this.loaded = true;
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.mgr.playBgm('bgm', { loop: true, volume: 0.42, fadeMs: 600 });
        }
      });
    } else if (this.loaded && !this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.42, fadeMs: 400 });
    }
  }

  public playSfx(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    if (!this.loaded) return;
    this.mgr.playSfx(key, {
      volume: opts?.volume ?? 0.72,
      rate: opts?.rate ?? 1,
      jitter: opts?.jitter ?? 0.05,
    });
  }

  public toggleMute(): boolean {
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }

  public dispose(): void {
    this.mgr.dispose();
  }
}
