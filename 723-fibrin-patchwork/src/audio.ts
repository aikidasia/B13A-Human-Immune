import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'platelet'
  | 'weave'
  | 'truss'
  | 'snap'
  | 'pulse_warn'
  | 'plasmin'
  | 'bonus'
  | 'shoo'
  | 'adrenaline';

const AUDIO_TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_vascular.mp3',
  platelet: 'assets/audio/sfx_platelet.wav',
  weave: 'assets/audio/sfx_weave.wav',
  truss: 'assets/audio/sfx_truss.wav',
  snap: 'assets/audio/sfx_snap.wav',
  pulse_warn: 'assets/audio/sfx_pulse_warn.wav',
  plasmin: 'assets/audio/sfx_plasmin.wav',
  bonus: 'assets/audio/sfx_bonus.wav',
  shoo: 'assets/audio/sfx_shoo.wav',
  adrenaline: 'assets/audio/sfx_adrenaline.wav',
};

export class VascularAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.72,
      muteStorageKey: 'fibrin_patchwork_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    try {
      await this.manager.load(AUDIO_TRACKS);
    } catch {
      // Non-fatal if audio decode fails in headless environments
    }
  }

  unlockAndStartBgm(): void {
    this.manager.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
    }
  }

  playSfx(key: SfxKey, volume = 0.8, jitter = 0.06): void {
    this.manager.playSfx(key, { volume, jitter });
  }

  toggleMute(): boolean {
    this.manager.unlock();
    return this.manager.toggleMute();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  dispose(): void {
    this.manager.dispose();
  }
}
