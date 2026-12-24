import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';
import { gameEvents } from './events';

class FortressAudio {
  private manager: AudioManager;
  private loaded = false;
  private loadingPromise: Promise<void> | null = null;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.36,
      sfxVolume: 0.65,
      muteStorageKey: 'acid_mantle_fortress_muted',
      defaultSfxMinGapMs: 55,
    });

    gameEvents.on('sfx:play', (key) => {
      this.playSfx(key);
    });
  }

  public unlockAndStartBgm(): void {
    this.manager.unlock();
    void this.ensureLoaded().then(() => {
      if (!this.bgmStarted) {
        this.bgmStarted = true;
        this.manager.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 600 });
      }
    });
  }

  public async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    if (!this.loadingPromise) {
      this.loadingPromise = this.manager
        .load({
          bgm: 'assets/audio/bgm_dermal_pulse.mp3',
          deploy: 'assets/audio/sfx_deploy.wav',
          lipid: 'assets/audio/sfx_lipid.wav',
          ph: 'assets/audio/sfx_ph.wav',
          shield: 'assets/audio/sfx_shield.wav',
          breach: 'assets/audio/sfx_breach.wav',
          defeat: 'assets/audio/sfx_defeat.wav',
          weather: 'assets/audio/sfx_weather.wav',
          round_win: 'assets/audio/sfx_round_win.wav',
          click: 'assets/audio/sfx_click.wav',
        })
        .then(() => {
          this.loaded = true;
        });
    }
    return this.loadingPromise;
  }

  public playSfx(key: string): void {
    if (!this.loaded) return;
    this.manager.playSfx(key, { jitter: 0.06 });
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

export const fortressAudio = new FortressAudio();
