import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export class GameAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'transfusion_vault_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.manager.load({
      bgm: 'assets/audio/bgm_trauma_pulse.mp3',
      gate: 'assets/audio/sfx_gate_click.wav',
      ok: 'assets/audio/sfx_transfuse_ok.wav',
      stabilized: 'assets/audio/sfx_patient_stabilized.wav',
      reject: 'assets/audio/sfx_reject_safe.wav',
      splat: 'assets/audio/sfx_antibody_splat.wav',
      alarm: 'assets/audio/sfx_alarm_pulse.wav',
      gameover: 'assets/audio/sfx_gameover.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  toggleMute(): boolean {
    this.manager.unlock();
    const muted = this.manager.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 400 });
    }
    return muted;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  playGateClick(): void {
    this.manager.playSfx('gate', { volume: 0.55, rate: 1.0, jitter: 0.05 });
  }

  playTransfuseOk(combo: number): void {
    const rate = Math.min(1.32, 0.98 + combo * 0.045);
    this.manager.playSfx('ok', { volume: 0.72, rate, jitter: 0.02 });
  }

  playPatientStabilized(): void {
    this.manager.playSfx('stabilized', { volume: 0.8, rate: 1.0 });
  }

  playSafeReject(): void {
    this.manager.playSfx('reject', { volume: 0.55, rate: 1.0, jitter: 0.04 });
  }

  playAntibodySplat(): void {
    this.manager.playSfx('splat', { volume: 0.82, rate: 1.0, jitter: 0.03 });
  }

  playAlarmPulse(): void {
    this.manager.playSfx('alarm', { volume: 0.42, rate: 1.0, minGapMs: 750 });
  }

  playGameOver(): void {
    this.manager.playSfx('gameover', { volume: 0.75, rate: 1.0 });
  }
}
