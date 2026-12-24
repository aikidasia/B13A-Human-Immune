import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import { ToolType } from './types';

export class HepaticAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'hepatic_blueprint_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  public async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load({
      bgm: 'assets/audio/bgm_hepatic_pulse.mp3',
      place_vessel: 'assets/audio/sfx_place_vessel.wav',
      place_nutrient: 'assets/audio/sfx_place_nutrient.wav',
      place_cell: 'assets/audio/sfx_place_cell.wav',
      warning: 'assets/audio/sfx_warning.wav',
      scar_clear: 'assets/audio/sfx_scar_clear.wav',
      necrosis: 'assets/audio/sfx_necrosis.wav',
      cycle: 'assets/audio/sfx_cycle.wav',
      win: 'assets/audio/sfx_win.wav',
      lose: 'assets/audio/sfx_lose.wav',
    });
  }

  public unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public playPlace(tool: ToolType): void {
    const key =
      tool === 'vessel' ? 'place_vessel' : tool === 'nutrient' ? 'place_nutrient' : 'place_cell';
    this.mgr.playSfx(key, { jitter: 0.06, volume: 0.78 });
  }

  public playWarning(): void {
    this.mgr.playSfx('warning', { volume: 0.65, minGapMs: 450 });
  }

  public playScarClear(): void {
    this.mgr.playSfx('scar_clear', { volume: 0.9, minGapMs: 120 });
  }

  public playNecrosis(): void {
    this.mgr.playSfx('necrosis', { volume: 0.85, minGapMs: 150 });
  }

  public playCycle(): void {
    this.mgr.playSfx('cycle', { volume: 0.42, minGapMs: 250 });
  }

  public playWin(): void {
    this.mgr.playSfx('win', { volume: 0.9 });
  }

  public playLose(): void {
    this.mgr.playSfx('lose', { volume: 0.85 });
  }

  public toggleMute(): boolean {
    this.mgr.toggleMute();
    return this.mgr.isMuted();
  }

  public isMuted(): boolean {
    return this.mgr.isMuted();
  }
}
