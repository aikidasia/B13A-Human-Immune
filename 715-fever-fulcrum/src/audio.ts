import { createAudio, type AudioManager } from '@pillowfort/web-kit/audio';

export type SfxKey =
  | 'dial_click'
  | 'immune_dash'
  | 'bacteria_pop'
  | 'siphon_tick'
  | 'sweat_pop'
  | 'fever_break'
  | 'alarm'
  | 'wave_clear'
  | 'crash'
  | 'damage';

export class SoundController {
  private audio: AudioManager;
  private loaded = false;
  private bgmStarted = false;

  constructor() {
    this.audio = createAudio({
      bgmVolume: 0.34,
      sfxVolume: 0.52,
      muteStorageKey: 'fever_fulcrum_muted',
      defaultSfxMinGapMs: 55,
    });
  }

  async init(): Promise<void> {
    if (this.loaded) return;
    this.loaded = true;
    await this.audio.load({
      bgm: 'assets/audio/bgm_fever.mp3',
      dial_click: 'assets/audio/sfx_dial_click.wav',
      immune_dash: 'assets/audio/sfx_immune_dash.wav',
      bacteria_pop: 'assets/audio/sfx_bacteria_pop.wav',
      siphon_tick: 'assets/audio/sfx_siphon_tick.wav',
      sweat_pop: 'assets/audio/sfx_sweat_pop.wav',
      fever_break: 'assets/audio/sfx_fever_break.wav',
      alarm: 'assets/audio/sfx_alarm.wav',
      wave_clear: 'assets/audio/sfx_wave_clear.wav',
      crash: 'assets/audio/sfx_crash.wav',
      damage: 'assets/audio/sfx_damage.wav',
    });
  }

  unlockAndStartBgm(): void {
    void this.audio.unlock();
    if (!this.bgmStarted) {
      this.bgmStarted = true;
      this.audio.playBgm('bgm', { loop: true, volume: 0.36, fadeMs: 650 });
    }
  }

  play(key: SfxKey, opts?: { volume?: number; rate?: number; jitter?: number; minGapMs?: number }): void {
    this.audio.playSfx(key, opts);
  }

  toggleMute(): boolean {
    return this.audio.toggleMute();
  }

  isMuted(): boolean {
    return this.audio.isMuted();
  }
}
