import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

const TRACKS: Record<string, string> = {
  bgm: 'assets/audio/bgm_lab.mp3',
  tick: 'assets/audio/sfx_tick.wav',
  plop: 'assets/audio/sfx_plop.wav',
  bubble: 'assets/audio/sfx_bubble.wav',
  airway_open: 'assets/audio/sfx_airway_open.wav',
  airway_block: 'assets/audio/sfx_airway_block.wav',
  complete: 'assets/audio/sfx_complete.wav',
  unlock: 'assets/audio/sfx_unlock.wav',
  click: 'assets/audio/sfx_click.wav',
  remove: 'assets/audio/sfx_remove.wav',
};

export class LabAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'tbi_muted',
      defaultSfxMinGapMs: 35,
    });
  }

  async unlockAndStart(): Promise<void> {
    this.manager.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.manager.load(TRACKS);
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  playTick(value01: number): void {
    const rate = 0.8 + value01 * 0.55;
    this.manager.playSfx('tick', { volume: 0.32, rate, minGapMs: 55 });
  }

  playPlop(): void {
    this.manager.playSfx('plop', { volume: 0.72, jitter: 0.08, minGapMs: 40 });
    setTimeout(() => {
      this.manager.playSfx('bubble', { volume: 0.45, jitter: 0.12, minGapMs: 60 });
    }, 90);
  }

  playRemove(): void {
    this.manager.playSfx('remove', { volume: 0.55, jitter: 0.08 });
  }

  playAirway(blocked: boolean): void {
    this.manager.playSfx(blocked ? 'airway_block' : 'airway_open', { volume: 0.7 });
  }

  playComplete(): void {
    this.manager.playSfx('complete', { volume: 0.8 });
  }

  playUnlock(): void {
    this.manager.playSfx('unlock', { volume: 0.75 });
  }

  playClick(): void {
    this.manager.playSfx('click', { volume: 0.45, jitter: 0.05 });
  }

  toggleMute(): boolean {
    return this.manager.toggleMute();
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }
}
