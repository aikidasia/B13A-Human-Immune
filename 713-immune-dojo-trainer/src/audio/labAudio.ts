import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'click'
  | 'trade_chime'
  | 'gate_hum'
  | 'deliver'
  | 'gold_pulse'
  | 'pop'
  | 'error'
  | 'invasion_alarm';

class LabAudioController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.72,
      muteStorageKey: 'immune_dojo_muted',
      defaultSfxMinGapMs: 45,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/lab_bgm.mp3',
      click: 'assets/audio/click.wav',
      trade_chime: 'assets/audio/trade_chime.wav',
      gate_hum: 'assets/audio/gate_hum.wav',
      deliver: 'assets/audio/deliver.wav',
      gold_pulse: 'assets/audio/gold_pulse.wav',
      pop: 'assets/audio/pop.wav',
      error: 'assets/audio/error.wav',
      invasion_alarm: 'assets/audio/invasion_alarm.wav',
    });
  }

  unlockAndStartBgm(): void {
    this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.34, fadeMs: 400 });
    }
  }

  playSfx(key: SfxKey, opts?: { volume?: number; jitter?: number }): void {
    this.audio.unlock();
    this.audio.playSfx(key, {
      volume: opts?.volume ?? 0.85,
      jitter: opts?.jitter ?? 0.04,
    });
  }

  toggleMute(): boolean {
    this.audio.unlock();
    this.audio.toggleMute();
    return this.audio.isMuted();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}

export const labAudio = new LabAudioController();
