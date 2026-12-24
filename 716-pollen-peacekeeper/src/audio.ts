import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const AUDIO_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_calm_flow.mp3',
  sort_tolerance: 'assets/audio/sfx_sort_tolerance.wav',
  sort_quarantine: 'assets/audio/sfx_sort_quarantine.wav',
  gate_switch: 'assets/audio/sfx_gate_switch.wav',
  histamine_boom: 'assets/audio/sfx_histamine_boom.wav',
  desensitize: 'assets/audio/sfx_desensitize.wav',
  heartbeat: 'assets/audio/sfx_heartbeat.wav',
  wave_clear: 'assets/audio/sfx_wave_clear.wav',
};

export class GameAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'pollen_peacekeeper_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load(AUDIO_TRACKS);
  }

  unlockAndPlayBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted && this.loaded) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  playToleranceChime(streak: number): void {
    const rate = Math.min(1.38, 0.98 + streak * 0.045);
    this.manager.playSfx('sort_tolerance', { volume: 0.72, rate, jitter: 0.03 });
  }

  playQuarantinePop(streak: number): void {
    const rate = Math.min(1.28, 0.96 + streak * 0.035);
    this.manager.playSfx('sort_quarantine', { volume: 0.68, rate, jitter: 0.04 });
  }

  playGateSwitch(isTop: boolean): void {
    this.manager.playSfx('gate_switch', {
      volume: 0.45,
      rate: isTop ? 1.12 : 0.9,
      minGapMs: 35,
    });
  }

  playHistamineBoom(): void {
    this.manager.playSfx('histamine_boom', { volume: 0.85, rate: 0.95, jitter: 0.06 });
  }

  playDesensitizeWave(): void {
    this.manager.playSfx('desensitize', { volume: 0.88, rate: 1.0 });
  }

  playHeartbeat(): void {
    this.manager.playSfx('heartbeat', { volume: 0.28, rate: 1.0, minGapMs: 700 });
  }

  playWaveClear(): void {
    this.manager.playSfx('wave_clear', { volume: 0.82, rate: 1.0 });
  }

  toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}

export const gameAudio = new GameAudio();
