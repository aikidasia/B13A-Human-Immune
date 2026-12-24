import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS = {
  bgm: 'assets/audio/lab_bgm.mp3',
  rotate: 'assets/audio/sfx_rotate.wav',
  valve: 'assets/audio/sfx_valve.wav',
  pulseHit: 'assets/audio/sfx_pulse_hit.wav',
  organComplete: 'assets/audio/sfx_organ_complete.wav',
  hazard: 'assets/audio/sfx_hazard.wav',
  tumorWarn: 'assets/audio/sfx_tumor_warn.wav',
  upgrade: 'assets/audio/sfx_upgrade.wav',
  gameover: 'assets/audio/sfx_gameover.wav',
} as const;

export class LabAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.65,
      muteStorageKey: 'stem_fate_router_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.mgr.load(TRACKS);
    } catch {
      // Audio failure must never block gameplay
    }
  }

  unlockAndStartBgm(): void {
    try {
      this.mgr.unlock();
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
      }
    } catch {
      // Ignore autoplay edge cases
    }
  }

  toggleMute(): boolean {
    const muted = this.mgr.toggleMute();
    if (!muted && !this.bgmStarted) {
      this.unlockAndStartBgm();
    }
    return muted;
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  playRotate(): void {
    this.mgr.playSfx('rotate', { volume: 0.55, jitter: 0.08 });
  }

  playValve(): void {
    this.mgr.playSfx('valve', { volume: 0.65, jitter: 0.06 });
  }

  playPulseHit(): void {
    this.mgr.playSfx('pulseHit', { volume: 0.6, jitter: 0.05 });
  }

  playOrganComplete(): void {
    this.mgr.playSfx('organComplete', { volume: 0.78 });
  }

  playHazard(): void {
    this.mgr.playSfx('hazard', { volume: 0.62 });
  }

  playTumorWarn(): void {
    this.mgr.playSfx('tumorWarn', { volume: 0.65 });
  }

  playUpgrade(): void {
    this.mgr.playSfx('upgrade', { volume: 0.72 });
  }

  playGameOver(): void {
    this.mgr.playSfx('gameover', { volume: 0.75 });
  }

  dispose(): void {
    this.mgr.dispose();
  }
}
