import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const SFX_PATHS = {
  bgm: 'assets/audio/lab_bgm.mp3',
  dialTick: 'assets/audio/dial_tick.wav',
  stabilize: 'assets/audio/stabilize.wav',
  focusLock: 'assets/audio/focus_lock.wav',
  flashWarn: 'assets/audio/flash_warn.wav',
  flashSpike: 'assets/audio/flash_spike.wav',
  caseComplete: 'assets/audio/case_complete.wav',
  uiClick: 'assets/audio/ui_click.wav',
} as const;

export class LabAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'retinal_illusion_lab_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public async unlockAndStart(): Promise<void> {
    this.manager.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.manager.load(SFX_PATHS);
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public playDialTick(pitchNorm = 0.5): void {
    const rate = 0.85 + pitchNorm * 0.35;
    this.manager.playSfx('dialTick', { volume: 0.32, rate, minGapMs: 55 });
  }

  public playStabilize(): void {
    this.manager.playSfx('stabilize', { volume: 0.68, minGapMs: 120 });
  }

  public playFocusLock(): void {
    this.manager.playSfx('focusLock', { volume: 0.55, minGapMs: 180 });
  }

  public playFlashWarn(): void {
    this.manager.playSfx('flashWarn', { volume: 0.58, minGapMs: 300 });
  }

  public playFlashSpike(): void {
    this.manager.playSfx('flashSpike', { volume: 0.65, minGapMs: 300 });
  }

  public playCaseComplete(): void {
    this.manager.playSfx('caseComplete', { volume: 0.72, minGapMs: 250 });
  }

  public playUiClick(): void {
    this.manager.playSfx('uiClick', { volume: 0.45, minGapMs: 60 });
  }

  public toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}
