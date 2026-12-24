import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_helix.mp3',
  lock: 'assets/audio/sfx_lock.wav',
  pam: 'assets/audio/sfx_pam.wav',
  cut: 'assets/audio/sfx_cut.wav',
  repair: 'assets/audio/sfx_repair.wav',
  offtarget: 'assets/audio/sfx_offtarget.wav',
  blocker_hit: 'assets/audio/sfx_blocker_hit.wav',
  blocker_clear: 'assets/audio/sfx_blocker_clear.wav',
  applause: 'assets/audio/sfx_applause.wav',
  ui: 'assets/audio/sfx_ui.wav',
};

class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'crispr_gene_scalpel_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    if (!this.loadingPromise) {
      this.loadingPromise = this.audio
        .load(TRACKS)
        .then(() => {
          this.loaded = true;
        })
        .catch(() => {
          this.loaded = true;
        });
    }
    await this.loadingPromise;
  }

  public unlockAndStartBgm(): void {
    this.audio.unlock();
    void this.preload().then(() => {
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
      }
    });
  }

  public playLock(combo: number): void {
    const rate = Math.min(1.55, 0.94 + combo * 0.055);
    this.audio.playSfx('lock', { volume: 0.72, rate, minGapMs: 25 });
  }

  public playPamPing(): void {
    this.audio.playSfx('pam', { volume: 0.78, minGapMs: 300 });
  }

  public playCut(): void {
    this.audio.playSfx('cut', { volume: 0.85, minGapMs: 80 });
  }

  public playRepair(): void {
    this.audio.playSfx('repair', { volume: 0.8, minGapMs: 120 });
  }

  public playOffTarget(): void {
    this.audio.playSfx('offtarget', { volume: 0.8, minGapMs: 120 });
  }

  public playBlockerLatch(): void {
    this.audio.playSfx('blocker_hit', { volume: 0.72, minGapMs: 180 });
  }

  public playBlockerClear(): void {
    this.audio.playSfx('blocker_clear', { volume: 0.78, minGapMs: 80 });
  }

  public playApplause(): void {
    this.audio.playSfx('applause', { volume: 0.82, minGapMs: 400 });
  }

  public playUi(): void {
    this.audio.playSfx('ui', { volume: 0.55, minGapMs: 40 });
  }

  public toggleMute(): boolean {
    this.audio.unlock();
    return this.audio.toggleMute();
  }

  public isMuted(): boolean {
    return this.audio.isMuted();
  }
}

export const sound = new SoundController();
