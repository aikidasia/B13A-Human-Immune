import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'ui_click'
  | 'shield_up'
  | 'threshold_lock'
  | 'clinic_deploy'
  | 'quarantine'
  | 'antiviral'
  | 'research'
  | 'outbreak_alert'
  | 'amnesia_hit'
  | 'victory'
  | 'collapse';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bastion_bgm.mp3',
  ui_click: 'assets/audio/ui_click.wav',
  shield_up: 'assets/audio/shield_up.wav',
  threshold_lock: 'assets/audio/threshold_lock.wav',
  clinic_deploy: 'assets/audio/clinic_deploy.wav',
  quarantine: 'assets/audio/quarantine.wav',
  antiviral: 'assets/audio/antiviral.wav',
  research: 'assets/audio/research.wav',
  outbreak_alert: 'assets/audio/outbreak_alert.wav',
  amnesia_hit: 'assets/audio/amnesia_hit.wav',
  victory: 'assets/audio/victory.wav',
  collapse: 'assets/audio/collapse.wav',
};

export class BastionAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.62,
      muteStorageKey: 'immune_memory_bastion_muted',
      defaultSfxMinGapMs: 65,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load(TRACKS);
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  play(key: SfxKey, volume = 0.7): void {
    this.mgr.playSfx(key, { volume, jitter: 0.04 });
  }

  toggleMute(): boolean {
    const muted = this.mgr.toggleMute();
    return muted;
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  dispose(): void {
    this.mgr.dispose();
  }
}
