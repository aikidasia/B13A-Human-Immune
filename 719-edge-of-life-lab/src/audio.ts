import { createAudio, AudioManager } from '@pillowfort/web-kit/audio';

export class LabAudio {
  private manager: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.manager = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.75,
      muteStorageKey: 'edge_of_life_lab_muted',
      defaultSfxMinGapMs: 40,
    });
  }

  async initAndUnlock(): Promise<void> {
    this.manager.unlock();
    if (!this.loaded) {
      this.loaded = true;
      await this.manager.load({
        bgm: 'assets/audio/lab_theme.mp3',
        pipette: 'assets/audio/pipette.wav',
        scan: 'assets/audio/scan.wav',
        sort_good: 'assets/audio/sort_good.wav',
        mutate: 'assets/audio/mutate.wav',
        decontaminate: 'assets/audio/decontaminate.wav',
        cheer: 'assets/audio/cheer.wav',
        upgrade: 'assets/audio/upgrade.wav',
        click: 'assets/audio/click.wav',
      });
    }
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 600 });
    }
  }

  playSfx(
    key: 'pipette' | 'scan' | 'sort_good' | 'mutate' | 'decontaminate' | 'cheer' | 'upgrade' | 'click',
    jitter = 0.04,
  ): void {
    this.manager.unlock();
    this.manager.playSfx(key, { jitter });
  }

  toggleMute(): boolean {
    const next = this.manager.toggleMute();
    if (!next && !this.bgmStarted && this.loaded) {
      this.bgmStarted = true;
      this.manager.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 300 });
    }
    return next;
  }

  isMuted(): boolean {
    return this.manager.isMuted();
  }

  dispose(): void {
    this.manager.dispose();
  }
}
