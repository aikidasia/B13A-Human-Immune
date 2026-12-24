import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

class GameAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'sarcomere_ratchet_mute',
      defaultSfxMinGapMs: 45,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load({
      bgm: 'assets/audio/bgm_pulse.mp3',
      calcium: 'assets/audio/sfx_calcium.wav',
      ratchet: 'assets/audio/sfx_ratchet.wav',
      atp: 'assets/audio/sfx_atp.wav',
      lactate_warn: 'assets/audio/sfx_lactate_warn.wav',
      lactate_clear: 'assets/audio/sfx_lactate_clear.wav',
      atp_drop: 'assets/audio/sfx_atp_drop.wav',
      win: 'assets/audio/sfx_round_win.wav',
      fail: 'assets/audio/sfx_round_fail.wav',
      ui: 'assets/audio/sfx_ui.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  toggleMute(): boolean {
    this.mgr.unlock();
    return this.mgr.toggleMute();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  playCalcium(): void {
    this.mgr.playSfx('calcium', { volume: 0.75, jitter: 0.06 });
  }

  playPerfectRatchet(): void {
    this.mgr.playSfx('ratchet', { volume: 0.85, jitter: 0.04 });
  }

  playAtp(): void {
    this.mgr.playSfx('atp', { volume: 0.78, jitter: 0.08 });
  }

  playLactateWarn(): void {
    this.mgr.playSfx('lactate_warn', { volume: 0.72, minGapMs: 400 });
  }

  playLactateClear(): void {
    this.mgr.playSfx('lactate_clear', { volume: 0.82 });
  }

  playAtpDrop(): void {
    this.mgr.playSfx('atp_drop', { volume: 0.8, minGapMs: 500 });
  }

  playWin(): void {
    this.mgr.playSfx('win', { volume: 0.9 });
  }

  playFail(): void {
    this.mgr.playSfx('fail', { volume: 0.85 });
  }

  playUi(): void {
    this.mgr.playSfx('ui', { volume: 0.55, jitter: 0.04 });
  }
}

export const gameAudio = new GameAudio();
