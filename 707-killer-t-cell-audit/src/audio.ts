import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'scan'
  | 'spare'
  | 'apoptosis'
  | 'nk_call'
  | 'lockdown'
  | 'waste_pop'
  | 'streak'
  | 'click';

const TRACKS: Record<string, string> = {
  bgm_lab: 'assets/audio/bgm_lab.mp3',
  scan: 'assets/audio/sfx_scan.wav',
  spare: 'assets/audio/sfx_spare.wav',
  apoptosis: 'assets/audio/sfx_apoptosis.wav',
  nk_call: 'assets/audio/sfx_nk_call.wav',
  lockdown: 'assets/audio/sfx_lockdown.wav',
  waste_pop: 'assets/audio/sfx_waste_pop.wav',
  streak: 'assets/audio/sfx_streak.wav',
  click: 'assets/audio/sfx_click.wav',
};

export class AuditAudio {
  private readonly manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'killer_t_cell_audit_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.loaded) {
      this.loaded = true;
      void this.manager.load(TRACKS).then(() => {
        if (!this.bgmStarted) {
          this.bgmStarted = true;
          this.manager.playBgm('bgm_lab', { loop: true, volume: 0.34, fadeMs: 600 });
        }
      });
    } else if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm_lab', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  public playSfx(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number }): void {
    this.manager.playSfx(key, opts);
  }

  public toggleMute(): boolean {
    this.manager.unlock();
    this.manager.toggleMute();
    return this.manager.isMuted();
  }

  public isMuted(): boolean {
    return this.manager.isMuted();
  }
}
