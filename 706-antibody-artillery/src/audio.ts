import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_micro_battle.mp3',
  launch: 'assets/audio/sfx_launch.wav',
  special: 'assets/audio/sfx_special.wav',
  coat: 'assets/audio/sfx_coat.wav',
  neutralize: 'assets/audio/sfx_neutralize.wav',
  glue: 'assets/audio/sfx_glue.wav',
  deflect: 'assets/audio/sfx_deflect.wav',
  waste: 'assets/audio/sfx_waste_hit.wav',
  bounce: 'assets/audio/sfx_bounce.wav',
  macrophage: 'assets/audio/sfx_macrophage.wav',
  shockwave: 'assets/audio/sfx_shockwave.wav',
  hostHit: 'assets/audio/sfx_host_hit.wav',
  waveClear: 'assets/audio/sfx_wave_clear.wav',
  uiClick: 'assets/audio/sfx_ui_click.wav',
};

export class GameAudio {
  private mgr: AudioManager;
  private loaded = false;
  private bgmWanted = false;

  constructor() {
    this.mgr = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'antibody_artillery_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  async preload(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.mgr.load(TRACKS);
  }

  unlockAndStartBgm(): void {
    this.mgr.unlock();
    this.bgmWanted = true;
    if (this.loaded) {
      this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 300 });
    } else {
      void this.preload().then(() => {
        if (this.bgmWanted) {
          this.mgr.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 300 });
        }
      });
    }
  }

  toggleMute(): boolean {
    this.mgr.unlock();
    return this.mgr.toggleMute();
  }

  isMuted(): boolean {
    return this.mgr.isMuted();
  }

  playLaunch(): void {
    this.mgr.playSfx('launch', { volume: 0.65, jitter: 0.08, minGapMs: 50 });
  }

  playSpecial(): void {
    this.mgr.playSfx('special', { volume: 0.85, minGapMs: 120 });
  }

  playCoat(): void {
    this.mgr.playSfx('coat', { volume: 0.65, jitter: 0.1, minGapMs: 35 });
  }

  playNeutralize(): void {
    this.mgr.playSfx('neutralize', { volume: 0.78, jitter: 0.06, minGapMs: 45 });
  }

  playGlue(): void {
    this.mgr.playSfx('glue', { volume: 0.72, jitter: 0.08, minGapMs: 50 });
  }

  playDeflect(): void {
    this.mgr.playSfx('deflect', { volume: 0.7, jitter: 0.08, minGapMs: 45 });
  }

  playWasteHit(): void {
    this.mgr.playSfx('waste', { volume: 0.55, jitter: 0.1, minGapMs: 50 });
  }

  playBounce(): void {
    this.mgr.playSfx('bounce', { volume: 0.45, jitter: 0.08, minGapMs: 40 });
  }

  playMacrophage(): void {
    this.mgr.playSfx('macrophage', { volume: 0.78, minGapMs: 80 });
  }

  playShockwave(): void {
    this.mgr.playSfx('shockwave', { volume: 0.92, minGapMs: 140 });
  }

  playHostHit(): void {
    this.mgr.playSfx('hostHit', { volume: 0.85, minGapMs: 120 });
  }

  playWaveClear(): void {
    this.mgr.playSfx('waveClear', { volume: 0.8, minGapMs: 200 });
  }

  playUiClick(): void {
    this.mgr.unlock();
    this.mgr.playSfx('uiClick', { volume: 0.65, minGapMs: 40 });
  }

  dispose(): void {
    this.mgr.dispose();
  }
}
